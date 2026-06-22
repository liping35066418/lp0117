import React, { useState, useEffect } from 'react';
import axios from 'axios';
import SummaryCards from './components/SummaryCards.jsx';
import DeviceTable from './components/DeviceTable.jsx';
import ProjectTable from './components/ProjectTable.jsx';
import FilterBar from './components/FilterBar.jsx';
import TrendChart from './components/TrendChart.jsx';

function App() {
  const [activeTab, setActiveTab] = useState('devices');
  const [summary, setSummary] = useState(null);
  const [filters, setFilters] = useState({
    deviceId: '',
    project: '',
    warningLevel: 'all',
  });
  const [filterOptions, setFilterOptions] = useState({
    projects: [],
    deviceIds: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [trendData, setTrendData] = useState([]);

  useEffect(() => {
    fetchSummary();
    fetchFilterOptions();
    fetchTrendData();
  }, []);

  const fetchSummary = async () => {
    try {
      setLoading(true);
      const response = await axios.get('/api/view/summary');
      setSummary(response.data.summary);
      setError(null);
    } catch (err) {
      setError('获取概览数据失败，请检查后端服务是否启动');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchFilterOptions = async () => {
    try {
      const response = await axios.get('/api/view/filters');
      setFilterOptions(response.data);
    } catch (err) {
      console.error('获取筛选选项失败', err);
    }
  };

  const fetchTrendData = async () => {
    try {
      const response = await axios.get('/api/view/trend?days=14');
      setTrendData(response.data.data);
    } catch (err) {
      console.error('获取趋势数据失败', err);
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const handleRefresh = () => {
    fetchSummary();
    fetchTrendData();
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
            <SummaryCards summary={summary} />

            <div className="section">
              <div className="section-title">
                <span>资源使用趋势（近14天）</span>
              </div>
              <TrendChart data={trendData} />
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
                <DeviceTable filters={filters} />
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
