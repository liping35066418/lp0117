import React from 'react';

function SummaryCards({
  summary,
  thresholds,
  onThresholdChange,
  onResetThresholds,
  selectedDeviceId,
  onDeviceSelect,
  deviceIds,
}) {
  if (!summary) return null;

  const formatMoM = (value) => {
    if (value === null || value === undefined) return <span className="mom-neutral">--</span>;
    const isPositive = value > 0;
    const isNegative = value < 0;
    return (
      <span className={`mom-badge ${isPositive ? 'up' : isNegative ? 'down' : ''}`}>
        {isPositive ? '↑' : isNegative ? '↓' : ''}{Math.abs(value)}%
      </span>
    );
  };

  const storageWarning = summary.overallStorageUsagePercent > 80;
  const computeWarning = summary.avgComputeUtilization > 85;

  return (
    <div className="summary-section">
      {summary.isSingleDevice && (
        <div className="single-device-header">
          <span className="single-device-label">当前查看：</span>
          <span className="single-device-name">{summary.deviceId}</span>
          <span className="single-device-project">（{summary.project}）</span>
          <button className="btn-reset-selection" onClick={() => onDeviceSelect(summary.deviceId)}>
            返回全集群
          </button>
        </div>
      )}

      <div className="summary-cards">
        <div className="card">
          <div className="card-title">{summary.isSingleDevice ? '设备编号' : '设备总数'}</div>
          <div className="card-value">
            {summary.isSingleDevice ? summary.deviceId : summary.totalDevices}
          </div>
          <div className="card-sub">
            {summary.isSingleDevice ? summary.project : `共 ${summary.totalProjects} 个项目`}
          </div>
        </div>

        <div className="card">
          <div className="card-title">平均算力利用率</div>
          <div className={`card-value ${computeWarning ? 'warning' : ''}`}>
            {summary.avgComputeUtilization}%
          </div>
          <div className="card-sub">环比 {formatMoM(summary.computeMoM)}</div>
        </div>

        <div className="card">
          <div className="card-title">存储总用量</div>
          <div className={`card-value ${storageWarning ? 'warning' : ''}`}>
            {summary.totalStorageUsedTB} TB
          </div>
          <div className="card-sub">
            占总容量 {summary.overallStorageUsagePercent}% · 环比 {formatMoM(summary.storageMoM)}
          </div>
        </div>

        <div className="card">
          <div className="card-title">3D素材存储</div>
          <div className="card-value">{summary.totalMaterial3DStorageTB} TB</div>
          <div className="card-sub">
            占存储总量 {((summary.totalMaterial3DStorageTB / summary.totalStorageUsedTB) * 100).toFixed(1)}%
          </div>
        </div>

        <div className="card">
          <div className="card-title">预警设备数</div>
          <div className={`card-value ${summary.warningDeviceCount > 0 ? 'warning' : 'success'}`}>
            {summary.warningDeviceCount}
          </div>
          <div className="card-sub">
            其中严重 {summary.criticalWarningCount} 台
          </div>
        </div>
      </div>

      <div className="threshold-controls">
        <div className="threshold-header">
          <span className="threshold-title">预警规则调节</span>
          <button className="btn-threshold-reset" onClick={onResetThresholds}>
            恢复默认
          </button>
        </div>

        <div className="threshold-items">
          <div className="threshold-item">
            <div className="threshold-label">
              <span>连续满载天数</span>
              <span className="threshold-value">{thresholds.consecutiveDays} 天</span>
            </div>
            <input
              type="range"
              min="1"
              max="14"
              value={thresholds.consecutiveDays}
              onChange={(e) => onThresholdChange('consecutiveDays', parseInt(e.target.value))}
              className="threshold-slider"
            />
            <div className="threshold-ticks">
              <span>1</span>
              <span>7</span>
              <span>14</span>
            </div>
          </div>

          <div className="threshold-item">
            <div className="threshold-label">
              <span>算力满载阈值</span>
              <span className="threshold-value">{thresholds.computeThreshold}%</span>
            </div>
            <input
              type="range"
              min="50"
              max="100"
              value={thresholds.computeThreshold}
              onChange={(e) => onThresholdChange('computeThreshold', parseInt(e.target.value))}
              className="threshold-slider compute-slider"
            />
            <div className="threshold-ticks">
              <span>50%</span>
              <span>75%</span>
              <span>100%</span>
            </div>
          </div>

          <div className="threshold-item">
            <div className="threshold-label">
              <span>存储吃紧阈值</span>
              <span className="threshold-value">{thresholds.storageThreshold}%</span>
            </div>
            <input
              type="range"
              min="50"
              max="100"
              value={thresholds.storageThreshold}
              onChange={(e) => onThresholdChange('storageThreshold', parseInt(e.target.value))}
              className="threshold-slider storage-slider"
            />
            <div className="threshold-ticks">
              <span>50%</span>
              <span>75%</span>
              <span>100%</span>
            </div>
          </div>
        </div>

        <div className="device-drilldown">
          <div className="threshold-label">
            <span>设备下钻</span>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <select
              className="device-select"
              value={selectedDeviceId || ''}
              onChange={(e) => onDeviceSelect(e.target.value || null)}
            >
              <option value="">-- 全集群汇总 --</option>
              {deviceIds.map(id => (
                <option key={id} value={id}>{id}</option>
              ))}
            </select>
            {selectedDeviceId && (
              <button
                className="btn-clear-device"
                onClick={() => onDeviceSelect(null)}
              >
                清除
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default SummaryCards;
