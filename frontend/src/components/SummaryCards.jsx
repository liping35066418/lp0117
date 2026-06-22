import React from 'react';

function SummaryCards({ summary }) {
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

  return (
    <div className="summary-cards">
      <div className="card">
        <div className="card-title">设备总数</div>
        <div className="card-value">{summary.totalDevices}</div>
        <div className="card-sub">共 {summary.totalProjects} 个项目</div>
      </div>

      <div className="card">
        <div className="card-title">平均算力利用率</div>
        <div className={`card-value ${summary.avgComputeUtilization > 85 ? 'warning' : ''}`}>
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
  );
}

export default SummaryCards;
