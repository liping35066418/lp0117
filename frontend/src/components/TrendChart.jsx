import React from 'react';
import dayjs from 'dayjs';

function TrendChart({ data }) {
  if (!data || data.length === 0) {
    return <div className="loading">暂无数据</div>;
  }

  const maxCompute = Math.max(...data.map(d => d.avgComputeUtilization), 100);
  const maxStorage = Math.max(...data.map(d => d.avgStorageUsagePercent), 100);

  return (
    <div>
      <div className="legend" style={{ marginBottom: 12 }}>
        <div className="legend-item">
          <div className="legend-color" style={{ background: '#3b82f6' }}></div>
          <span>算力利用率</span>
        </div>
        <div className="legend-item">
          <div className="legend-color" style={{ background: '#10b981' }}></div>
          <span>存储使用率</span>
        </div>
      </div>
      <div style={{ display: 'flex', height: 200, gap: 4, alignItems: 'flex-end' }}>
        {data.map((item) => (
          <div key={item.date} className="trend-bar" style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div style={{ display: 'flex', gap: 2, height: 180, alignItems: 'flex-end', width: '100%', justifyContent: 'center' }}>
              <div
                style={{
                  width: '40%',
                  background: '#3b82f6',
                  height: ((item.avgComputeUtilization / maxCompute) * 100) + '%',
                  borderRadius: '2px 2px 0 0',
                  minHeight: 2,
                }}
                title={'算力: ' + item.avgComputeUtilization + '%'}
              ></div>
              <div
                style={{
                  width: '40%',
                  background: '#10b981',
                  height: ((item.avgStorageUsagePercent / maxStorage) * 100) + '%',
                  borderRadius: '2px 2px 0 0',
                  minHeight: 2,
                }}
                title={'存储: ' + item.avgStorageUsagePercent + '%'}
              ></div>
            </div>
            <div className="trend-bar-label" style={{ marginTop: 4 }}>
              {dayjs(item.date).format('MM/DD')}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default TrendChart;
