import React from 'react';
import dayjs from 'dayjs';

function TrendChart({ data, computeThreshold = 90, storageThreshold = 85 }) {
  if (!data || data.length === 0) {
    return <div className="loading">暂无数据</div>;
  }

  const maxCompute = Math.max(...data.map(d => d.avgComputeUtilization), 100);
  const maxStorage = Math.max(...data.map(d => d.avgStorageUsagePercent), 100);
  const maxValue = Math.max(maxCompute, maxStorage, 100);

  const computeThresholdPercent = (computeThreshold / maxValue) * 100;
  const storageThresholdPercent = (storageThreshold / maxValue) * 100;

  return (
    <div className="trend-chart-wrapper">
      <div className="legend" style={{ marginBottom: 12 }}>
        <div className="legend-item">
          <div className="legend-color" style={{ background: '#3b82f6' }}></div>
          <span>算力利用率</span>
        </div>
        <div className="legend-item">
          <div className="legend-color" style={{ background: '#10b981' }}></div>
          <span>存储使用率</span>
        </div>
        <div className="legend-item">
          <div className="legend-line" style={{ borderColor: '#ef4444' }}></div>
          <span>算力阈值 ({computeThreshold}%)</span>
        </div>
        <div className="legend-item">
          <div className="legend-line" style={{ borderColor: '#f97316' }}></div>
          <span>存储阈值 ({storageThreshold}%)</span>
        </div>
      </div>

      <div className="trend-chart-container">
        <div
          className="trend-threshold-line compute-threshold"
          style={{ bottom: computeThresholdPercent + '%' }}
          title={`算力阈值: ${computeThreshold}%`}
        ></div>
        <div
          className="trend-threshold-line storage-threshold"
          style={{ bottom: storageThresholdPercent + '%' }}
          title={`存储阈值: ${storageThreshold}%`}
        ></div>

        <div className="trend-bars">
          {data.map((item) => {
            const computeOver = item.avgComputeUtilization >= computeThreshold;
            const storageOver = item.avgStorageUsagePercent >= storageThreshold;
            const isWarningDay = computeOver || storageOver;

            return (
              <div
                key={item.date}
                className={`trend-bar ${isWarningDay ? 'warning-day' : ''}`}
              >
                <div className="trend-bar-bars">
                  <div
                    className={`trend-bar-compute ${computeOver ? 'over-threshold' : ''}`}
                    style={{
                      height: ((item.avgComputeUtilization / maxValue) * 100) + '%',
                    }}
                    title={`算力: ${item.avgComputeUtilization}%`}
                  ></div>
                  <div
                    className={`trend-bar-storage ${storageOver ? 'over-threshold' : ''}`}
                    style={{
                      height: ((item.avgStorageUsagePercent / maxValue) * 100) + '%',
                    }}
                    title={`存储: ${item.avgStorageUsagePercent}%`}
                  ></div>
                </div>
                <div className="trend-bar-label">
                  {dayjs(item.date).format('MM/DD')}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default TrendChart;
