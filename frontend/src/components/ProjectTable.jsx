import React, { useState, useEffect } from 'react';
import axios from 'axios';

function ProjectTable({ filters }) {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState('project');
  const [sortOrder, setSortOrder] = useState('asc');

  useEffect(() => {
    fetchProjects();
  }, [filters, sortBy, sortOrder]);

  const fetchProjects = async () => {
    try {
      setLoading(true);
      const params = {
        sortBy,
        sortOrder,
      };
      if (filters.project) params.project = filters.project;

      const response = await axios.get('/api/view/projects', { params });
      setProjects(response.data.data);
    } catch (err) {
      console.error('获取项目列表失败', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSort = (field) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
  };

  const getProgressClass = (percent) => {
    if (percent >= 90) return 'high';
    if (percent >= 70) return 'medium';
    return 'low';
  };

  const formatMoM = (value) => {
    if (value === null || value === undefined) return '--';
    const isPositive = value > 0;
    const isNegative = value < 0;
    return (
      <span className={`mom-badge ${isPositive ? 'up' : isNegative ? 'down' : ''}`}>
        {isPositive ? '↑' : isNegative ? '↓' : ''}{Math.abs(value)}%
      </span>
    );
  };

  const renderSortIcon = (field) => {
    if (sortBy !== field) return ' ↕';
    return sortOrder === 'asc' ? ' ↑' : ' ↓';
  };

  return (
    <div>
      {loading ? (
        <div className="loading">加载中...</div>
      ) : (
        <table className="data-table">
          <thead>
          <tr>
            <th onClick={() => handleSort('project')}>
              项目名称{renderSortIcon('project')}
            </th>
            <th onClick={() => handleSort('deviceCount')}>
              设备数{renderSortIcon('deviceCount')}
            </th>
            <th onClick={() => handleSort('totalCores')}>
              总核心数{renderSortIcon('totalCores')}
            </th>
            <th onClick={() => handleSort('avgComputeUtilization')}>
              平均算力占用率{renderSortIcon('avgComputeUtilization')}
            </th>
            <th onClick={() => handleSort('storageUsagePercent')}>
              存储使用率{renderSortIcon('storageUsagePercent')}
            </th>
            <th onClick={() => handleSort('totalMaterial3DStorageTB')}>
              3D素材总容量(TB){renderSortIcon('totalMaterial3DStorageTB')}
            </th>
            <th>算力环比</th>
            <th>存储环比</th>
          </tr>
          </thead>
          <tbody>
          {projects.map(project => (
            <tr key={project.project}>
              <td><strong>{project.project}</strong></td>
              <td>{project.deviceCount} 台</td>
              <td>{project.totalCores}</td>
              <td>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div className="progress-bar" style={{ width: 80 }}>
                    <div
                      className={'progress-fill ' + getProgressClass(project.avgComputeUtilization)}
                      style={{ width: project.avgComputeUtilization + '%' }}
                    ></div>
                  </div>
                  <span>{project.avgComputeUtilization}%</span>
                </div>
              </td>
              <td>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div className="progress-bar" style={{ width: 80 }}>
                    <div
                      className={'progress-fill ' + getProgressClass(project.storageUsagePercent)}
                      style={{ width: project.storageUsagePercent + '%' }}
                    ></div>
                  </div>
                  <span>{project.storageUsagePercent}%</span>
                </div>
              </td>
              <td>{project.totalMaterial3DStorageTB}</td>
              <td>{formatMoM(project.computeUtilMoM)}</td>
              <td>{formatMoM(project.storageMoM)}</td>
            </tr>
          ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

export default ProjectTable;
