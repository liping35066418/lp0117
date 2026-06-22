import React from 'react';

function FilterBar({ filters, filterOptions, onFilterChange, onRefresh, activeTab }) {
  return (
    <div className="filters">
      {activeTab === 'devices' && (
        <div className="filter-group">
          <label>设备编号</label>
          <input
            type="text"
            placeholder="输入设备编号搜索"
            value={filters.deviceId}
            onChange={(e) => onFilterChange('deviceId', e.target.value)}
          />
        </div>
      )}

      <div className="filter-group">
        <label>所属项目</label>
        <select
          value={filters.project}
          onChange={(e) => onFilterChange('project', e.target.value)}
        >
          <option value="">全部项目</option>
          {filterOptions.projects.map(p => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>
      </div>

      {activeTab === 'devices' && (
        <div className="filter-group">
          <label>预警等级</label>
          <select
            value={filters.warningLevel}
            onChange={(e) => onFilterChange('warningLevel', e.target.value)}
          >
            <option value="all">全部等级</option>
            <option value="normal">正常</option>
            <option value="warning">预警</option>
            <option value="critical">严重</option>
          </select>
        </div>
      )}

      <div className="filter-group" style={{ justifyContent: 'flex-end' }}>
        <label>&nbsp;</label>
        <button
          onClick={onRefresh}
          style={{
            padding: '8px 16px',
            background: '#2563eb',
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            cursor: 'pointer',
            fontSize: '13px',
          }}
        >
          刷新数据
        </button>
      </div>
    </div>
  );
}

export default FilterBar;
