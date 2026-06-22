import React, { useState, useEffect, useMemo, useRef } from 'react';

function DeviceTable({ devices, filters, selectedDeviceId, onDeviceSelect }) {
  const [pagination, setPagination] = useState({
    page: 1,
    pageSize: 20,
    total: 0,
    totalPages: 0,
  });
  const [sortBy, setSortBy] = useState('deviceId');
  const [sortOrder, setSortOrder] = useState('asc');
  const selectedRowRef = useRef(null);

  const filteredDevices = useMemo(() => {
    let result = [...devices];

    if (filters.deviceId) {
      result = result.filter(d =>
        d.deviceId.toLowerCase().includes(filters.deviceId.toLowerCase())
      );
    }
    if (filters.project) {
      result = result.filter(d => d.project === filters.project);
    }
    if (filters.warningLevel && filters.warningLevel !== 'all') {
      if (filters.warningLevel === 'warning') {
        result = result.filter(d => d.hasWarning && d.warningLevel !== 'critical');
      } else if (filters.warningLevel === 'critical') {
        result = result.filter(d => d.warningLevel === 'critical');
      } else if (filters.warningLevel === 'normal') {
        result = result.filter(d => !d.hasWarning);
      }
    }

    result.sort((a, b) => {
      let aVal = a[sortBy];
      let bVal = b[sortBy];

      if (typeof aVal === 'string') {
        aVal = aVal.toLowerCase();
        bVal = bVal.toLowerCase();
      }

      if (sortOrder === 'asc') {
        return aVal > bVal ? 1 : -1;
      } else {
        return aVal < bVal ? 1 : -1;
      }
    });

    return result;
  }, [devices, filters, sortBy, sortOrder]);

  const paginatedDevices = useMemo(() => {
    const start = (pagination.page - 1) * pagination.pageSize;
    const end = start + pagination.pageSize;
    return filteredDevices.slice(start, end);
  }, [filteredDevices, pagination.page, pagination.pageSize]);

  useEffect(() => {
    setPagination(prev => ({
      ...prev,
      total: filteredDevices.length,
      totalPages: Math.ceil(filteredDevices.length / prev.pageSize),
    }));
  }, [filteredDevices.length, pagination.pageSize]);

  useEffect(() => {
    if (selectedDeviceId) {
      const index = filteredDevices.findIndex(d => d.deviceId === selectedDeviceId);
      if (index >= 0) {
        const targetPage = Math.floor(index / pagination.pageSize) + 1;
        if (targetPage !== pagination.page) {
          setPagination(prev => ({ ...prev, page: targetPage }));
        }
      }
    }
  }, [selectedDeviceId, filteredDevices, pagination.pageSize]);

  useEffect(() => {
    if (selectedDeviceId && selectedRowRef.current) {
      selectedRowRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [selectedDeviceId, pagination.page]);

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

  const getRowClass = (device) => {
    const classes = [];
    if (device.warningLevel === 'critical') classes.push('critical-row');
    else if (device.hasWarning) classes.push('warning-row');
    if (device.deviceId === selectedDeviceId) classes.push('selected-row');
    return classes.join(' ');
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

  const getWarningBadge = (device) => {
    if (device.warningLevel === 'critical') {
      return <span className="badge badge-critical">严重</span>;
    }
    if (device.hasWarning) {
      return <span className="badge badge-warning">预警</span>;
    }
    return <span className="badge badge-normal">正常</span>;
  };

  const renderSortIcon = (field) => {
    if (sortBy !== field) return ' ↕';
    return sortOrder === 'asc' ? ' ↑' : ' ↓';
  };

  const goToPage = (page) => {
    if (page < 1 || page > pagination.totalPages) return;
    setPagination(prev => ({ ...prev, page }));
  };

  const handleRowClick = (deviceId) => {
    onDeviceSelect(deviceId);
  };

  return (
    <div>
      {devices.length === 0 ? (
        <div className="loading">暂无数据</div>
      ) : (
        <>
          <table className="data-table">
            <thead>
            <tr>
              <th onClick={() => handleSort('deviceId')}>
                设备编号{renderSortIcon('deviceId')}
              </th>
              <th onClick={() => handleSort('project')}>
                所属项目{renderSortIcon('project')}
              </th>
              <th onClick={() => handleSort('avgComputeUtilization')}>
                算力占用率{renderSortIcon('avgComputeUtilization')}
              </th>
              <th onClick={() => handleSort('avgStorageUsagePercent')}>
                存储使用率{renderSortIcon('avgStorageUsagePercent')}
              </th>
              <th onClick={() => handleSort('avgMaterial3DStorageTB')}>
                3D素材容量(TB){renderSortIcon('avgMaterial3DStorageTB')}
              </th>
              <th>算力环比</th>
              <th>存储环比</th>
              <th>状态</th>
            </tr>
            </thead>
            <tbody>
            {paginatedDevices.map(device => (
              <tr
                key={device.deviceId}
                className={getRowClass(device)}
                onClick={() => handleRowClick(device.deviceId)}
                ref={device.deviceId === selectedDeviceId ? selectedRowRef : null}
              >
                <td>
                  <strong>{device.deviceId}</strong>
                  {device.hasWarning && (
                    <span className="warning-icon" style={{ marginLeft: 8 }}>⚠</span>
                  )}
                </td>
                <td>{device.project}</td>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div className="progress-bar" style={{ width: 80 }}>
                      <div
                        className={'progress-fill ' + getProgressClass(device.avgComputeUtilization)}
                        style={{ width: device.avgComputeUtilization + '%' }}
                      ></div>
                    </div>
                    <span>{device.avgComputeUtilization}%</span>
                  </div>
                </td>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div className="progress-bar" style={{ width: 80 }}>
                      <div
                        className={'progress-fill ' + getProgressClass(device.avgStorageUsagePercent)}
                        style={{ width: device.avgStorageUsagePercent + '%' }}
                      ></div>
                    </div>
                    <span>{device.avgStorageUsagePercent}%</span>
                  </div>
                </td>
                <td>{device.avgMaterial3DStorageTB}</td>
                <td>{formatMoM(device.computeUtilMoM)}</td>
                <td>{formatMoM(device.storageMoM)}</td>
                <td>{getWarningBadge(device)}</td>
              </tr>
            ))}
            </tbody>
          </table>

          <div className="pagination">
            <div className="pagination-info">
              共 {pagination.total} 条记录，第 {pagination.page} / {pagination.totalPages} 页
            </div>
            <div className="pagination-buttons">
              <button
                onClick={() => goToPage(pagination.page - 1)}
                disabled={pagination.page <= 1}
              >
                上一页
              </button>
              {Array.from({ length: Math.min(5, pagination.totalPages) }, (_, i) => {
                let pageNum;
                if (pagination.totalPages <= 5) {
                  pageNum = i + 1;
                } else if (pagination.page <= 3) {
                  pageNum = i + 1;
                } else if (pagination.page >= pagination.totalPages - 2) {
                  pageNum = pagination.totalPages - 4 + i;
                } else {
                  pageNum = pagination.page - 2 + i;
                }
                return (
                  <button
                    key={pageNum}
                    className={pagination.page === pageNum ? 'active' : ''}
                    onClick={() => goToPage(pageNum)}
                  >
                    {pageNum}
                  </button>
                );
              })}
              <button
                onClick={() => goToPage(pagination.page + 1)}
                disabled={pagination.page >= pagination.totalPages}
              >
                下一页
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default DeviceTable;
