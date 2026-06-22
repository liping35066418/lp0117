import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import SummaryCards from './components/SummaryCards.jsx';
import DeviceTable from './components/DeviceTable.jsx';
import ProjectTable from './components/ProjectTable.jsx';
import FilterBar from './components/FilterBar.jsx';
import TrendChart from './components/TrendChart.jsx';
import {
  computeWeeklyStats,
  computeMoM,
  checkWarnings,
  getThisWeekRange,
  getLastWeekRange,
  getTrendData,
  computeSummary,
} from './utils/calculator.js';

const DEFAULT_THRESHOLDS = {
  consecutiveDays: 3,
  computeThreshold: 90,
  storageThreshold: 85,
};

function App() {
  const [activeTab, setActiveTab] = useState('devices');
  const [allLogs, setAllLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState({
    deviceId: '',
    project: '',
    warningLevel: 'all',
  });
  const [filterOptions, setFilterOptions] = useState({
    projects: [],
    deviceIds: [],
  });

  const [thresholds, setThresholds] = useState(DEFAULT_THRESHOLDS);
  const [selectedDeviceId, setSelectedDeviceId] = useState(null);

  useEffect(() => {
    fetchAllData();
  }, []);

  const fetchAllData = async () => {
    try {
      setLoading(true);
      const response = await axios.get('/api/logs');
      const logs = response.data.data;
      setAllLogs(logs);

      const projects = [...new Set(logs.map(l => l.project))].sort();
      const deviceIds = [...new Set(logs.map(l => l.deviceId))].sort();
      setFilterOptions({ projects, deviceIds });

      setError(null);
    } catch (err) {
      setError('获取数据失败，请检查后端服务是否启动');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const warningDevices = useMemo(() => {
    if (allLogs.length === 0) return [];

    const thisWeek = getThisWeekRange();
    const lastWeek = getLastWeekRange();

    const thisWeekStats = computeWeeklyStats(allLogs, thisWeek.start, thisWeek.end);
    const lastWeekStats = computeWeeklyStats(allLogs, lastWeek.start, lastWeek.end);
    const momStats = computeMoM(thisWeekStats, lastWeekStats);

    return checkWarnings(
      momStats,
      allLogs,
      thresholds.consecutiveDays,
      thresholds.computeThreshold,
      thresholds.storageThreshold
    );
  }, [allLogs, thresholds]);

  const displaySummary = useMemo(() => {
    if (warningDevices.length === 0) return null;

    if (selectedDeviceId) {
      const device = warningDevices.find(d => d.deviceId === selectedDeviceId);
      if (!device) return null;
      return {
        ...device,
        totalDevices: 1,
        totalProjects: 1,
        totalStorageCapacityTB: device.totalStorageTB,
        totalStorageUsedTB: device.avgStorageUsedTB,
        totalMaterial3DStorageTB: device.avgMaterial3DStorageTB,
        overallStorageUsagePercent: device.avgStorageUsagePercent,
        warningDeviceCount: device.hasWarning ? 1 : 0,
        criticalWarningCount: device.warningLevel === 'critical' ? 1 : 0,
        computeMoM: device.computeUtilMoM,
        storageMoM: device.storageMoM,
        isSingleDevice: true,
        deviceId: device.deviceId,
        project: device.project,
      };
    }

    return computeSummary(warningDevices, true);
  }, [warningDevices, selectedDeviceId]);

  const displayTrendData = useMemo(() => {
    if (allLogs.length === 0) return [];
    return getTrendData(allLogs, 14, selectedDeviceId);
  }, [allLogs, selectedDeviceId]);

  const handleThresholdChange = (key, value) => {
    setThresholds(prev => ({ ...prev, [key]: value }));
  };

  const handleDeviceSelect = (deviceId) => {
    setSelectedDeviceId(deviceId === selectedDeviceId ? null : deviceId);
  };

  const handleResetThresholds = () => {
    setThresholds(DEFAULT_THRESHOLDS);
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const handleRefresh = () => {
    fetchAllData();
  };

  return (
    <div className="app">
      <div className="header">
        <h1>运维数据面板</h1>
        <div className="subtitle">集群与素材资源监控 · 实时聚合计算</div>
      </div>

      <div className="container">
        {error && <div className="error">{error}</div>}

        {loading ? (
          <div className="loading">加载中...</div>
        ) : (
          <>
            <SummaryCards
              summary={displaySummary}
              thresholds={thresholds}
              onThresholdChange={handleThresholdChange}
              onResetThresholds={handleResetThresholds}
              selectedDeviceId={selectedDeviceId}
              onDeviceSelect={handleDeviceSelect}
              deviceIds={filterOptions.deviceIds}
            />

            <div className="section">
              <div className="section-title">
                <span>
                  资源使用趋势（近14天）
                  {selectedDeviceId && (
                    <span className="selected-device-tag">
                      · {selectedDeviceId}
                      <button
                        className="clear-selection-btn"
                        onClick={() => setSelectedDeviceId(null)}
                      >
                        ×
                      </button>
                    </span>
                  )}
                </span>
              </div>
              <TrendChart
                data={displayTrendData}
                computeThreshold={thresholds.computeThreshold}
                storageThreshold={thresholds.storageThreshold}
              />
            </div>

            <div className="section">
              <div className="tabs">
                <div
                  className={`tab ${activeTab === 'devices' ? 'active' : ''}`}
                  onClick={() => setActiveTab('devices')}
                >
                  按设备查看
                </div>
                <div
                  className={`tab ${activeTab === 'projects' ? 'active' : ''}`}
                  onClick={() => setActiveTab('projects')}
                >
                  按项目查看
                </div>
              </div>

              <FilterBar
                filters={filters}
                filterOptions={filterOptions}
                onFilterChange={handleFilterChange}
                onRefresh={handleRefresh}
                activeTab={activeTab}
              />

              {activeTab === 'devices' ? (
                <DeviceTable
                  devices={warningDevices}
                  filters={filters}
                  selectedDeviceId={selectedDeviceId}
                  onDeviceSelect={handleDeviceSelect}
                />
              ) : (
                <ProjectTable filters={filters} />
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default App;
