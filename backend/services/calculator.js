const dayjs = require('dayjs');

function computeDailyStats(logs, date) {
  const dayLogs = logs.filter(l => l.date === date);
  
  const devices = {};
  dayLogs.forEach(log => {
    if (!devices[log.deviceId]) {
      devices[log.deviceId] = {
        deviceId: log.deviceId,
        project: log.project,
        totalCores: log.totalCores,
        totalMemoryGB: log.totalMemoryGB,
        totalStorageTB: log.totalStorageTB,
        cpuUsagePercent: log.cpuUsagePercent,
        memoryUsagePercent: log.memoryUsagePercent,
        storageUsedTB: log.storageUsedTB,
        material3DStorageTB: log.material3DStorageTB,
        storageUsagePercent: Number(((log.storageUsedTB / log.totalStorageTB) * 100).toFixed(2)),
        computeUtilization: log.gpuUtilization !== null ? 
          Number(((log.cpuUsagePercent + log.gpuUtilization) / 2).toFixed(2)) : 
          log.cpuUsagePercent,
      };
    }
  });

  return Object.values(devices);
}

function computeWeeklyStats(logs, startDate, endDate) {
  const weekLogs = logs.filter(l => dayjs(l.date).isAfter(dayjs(startDate).subtract(1, 'day')) && 
                                    dayjs(l.date).isBefore(dayjs(endDate).add(1, 'day')));
  
  const deviceMap = {};
  
  weekLogs.forEach(log => {
    if (!deviceMap[log.deviceId]) {
      deviceMap[log.deviceId] = {
        deviceId: log.deviceId,
        project: log.project,
        totalCores: log.totalCores,
        totalMemoryGB: log.totalMemoryGB,
        totalStorageTB: log.totalStorageTB,
        cpuUsageSum: 0,
        memoryUsageSum: 0,
        storageUsedSum: 0,
        material3DStorageSum: 0,
        computeUtilSum: 0,
        dayCount: 0,
      };
    }
    
    const dev = deviceMap[log.deviceId];
    dev.cpuUsageSum += log.cpuUsagePercent;
    dev.memoryUsageSum += log.memoryUsagePercent;
    dev.storageUsedSum += log.storageUsedTB;
    dev.material3DStorageSum += log.material3DStorageTB;
    dev.computeUtilSum += log.gpuUtilization !== null ? 
      (log.cpuUsagePercent + log.gpuUtilization) / 2 : log.cpuUsagePercent;
    dev.dayCount++;
  });

  return Object.values(deviceMap).map(d => ({
    deviceId: d.deviceId,
    project: d.project,
    totalCores: d.totalCores,
    totalMemoryGB: d.totalMemoryGB,
    totalStorageTB: d.totalStorageTB,
    avgCpuUsagePercent: Number((d.cpuUsageSum / d.dayCount).toFixed(2)),
    avgMemoryUsagePercent: Number((d.memoryUsageSum / d.dayCount).toFixed(2)),
    avgStorageUsedTB: Number((d.storageUsedSum / d.dayCount).toFixed(2)),
    avgMaterial3DStorageTB: Number((d.material3DStorageSum / d.dayCount).toFixed(2)),
    avgComputeUtilization: Number((d.computeUtilSum / d.dayCount).toFixed(2)),
    avgStorageUsagePercent: Number(((d.storageUsedSum / d.dayCount / d.totalStorageTB) * 100).toFixed(2)),
  }));
}

function computeMoM(currentWeek, previousWeek) {
  const prevMap = {};
  previousWeek.forEach(d => {
    prevMap[d.deviceId] = d;
  });

  return currentWeek.map(curr => {
    const prev = prevMap[curr.deviceId];
    if (!prev) {
      return {
        ...curr,
        computeUtilMoM: null,
        storageMoM: null,
        material3DMoM: null,
      };
    }
    
    const computeUtilMoM = prev.avgComputeUtilization === 0 ? null :
      Number((((curr.avgComputeUtilization - prev.avgComputeUtilization) / prev.avgComputeUtilization) * 100).toFixed(2));
    
    const storageMoM = prev.avgStorageUsagePercent === 0 ? null :
      Number((((curr.avgStorageUsagePercent - prev.avgStorageUsagePercent) / prev.avgStorageUsagePercent) * 100).toFixed(2));
    
    const material3DMoM = prev.avgMaterial3DStorageTB === 0 ? null :
      Number((((curr.avgMaterial3DStorageTB - prev.avgMaterial3DStorageTB) / prev.avgMaterial3DStorageTB) * 100).toFixed(2));

    return {
      ...curr,
      computeUtilMoM,
      storageMoM,
      material3DMoM,
    };
  });
}

function computeProjectStats(deviceStats) {
  const projectMap = {};
  
  deviceStats.forEach(d => {
    if (!projectMap[d.project]) {
      projectMap[d.project] = {
        project: d.project,
        deviceCount: 0,
        totalCores: 0,
        totalMemoryGB: 0,
        totalStorageTB: 0,
        computeUtilSum: 0,
        storageUsedSum: 0,
        material3DStorageSum: 0,
        computeUtilMoMSum: 0,
        storageMoMSum: 0,
        material3DMoMSum: 0,
        validMoMCount: 0,
      };
    }
    
    const p = projectMap[d.project];
    p.deviceCount++;
    p.totalCores += d.totalCores;
    p.totalMemoryGB += d.totalMemoryGB;
    p.totalStorageTB += d.totalStorageTB;
    p.computeUtilSum += d.avgComputeUtilization;
    p.storageUsedSum += d.avgStorageUsedTB;
    p.material3DStorageSum += d.avgMaterial3DStorageTB;
    
    if (d.computeUtilMoM !== null) {
      p.computeUtilMoMSum += d.computeUtilMoM;
      p.storageMoMSum += d.storageMoM;
      p.material3DMoMSum += d.material3DMoM;
      p.validMoMCount++;
    }
  });

  return Object.values(projectMap).map(p => ({
    project: p.project,
    deviceCount: p.deviceCount,
    totalCores: p.totalCores,
    totalMemoryGB: p.totalMemoryGB,
    totalStorageTB: p.totalStorageTB,
    avgComputeUtilization: Number((p.computeUtilSum / p.deviceCount).toFixed(2)),
    totalStorageUsedTB: Number(p.storageUsedSum.toFixed(2)),
    totalMaterial3DStorageTB: Number(p.material3DStorageSum.toFixed(2)),
    storageUsagePercent: Number(((p.storageUsedSum / p.totalStorageTB) * 100).toFixed(2)),
    computeUtilMoM: p.validMoMCount > 0 ? Number((p.computeUtilMoMSum / p.validMoMCount).toFixed(2)) : null,
    storageMoM: p.validMoMCount > 0 ? Number((p.storageMoMSum / p.validMoMCount).toFixed(2)) : null,
    material3DMoM: p.validMoMCount > 0 ? Number((p.material3DMoMSum / p.validMoMCount).toFixed(2)) : null,
  }));
}

function checkWarnings(deviceStats, logs, consecutiveDays = 3, computeThreshold = 90, storageThreshold = 85) {
  const today = dayjs();
  const recentDays = [];
  
  for (let i = consecutiveDays - 1; i >= 0; i--) {
    recentDays.push(today.subtract(i, 'day').format('YYYY-MM-DD'));
  }

  return deviceStats.map(device => {
    const deviceLogs = logs.filter(l => l.deviceId === device.deviceId && recentDays.includes(l.date));
    
    const computeOverloadedDays = deviceLogs.filter(l => {
      const util = l.gpuUtilization !== null ? (l.cpuUsagePercent + l.gpuUtilization) / 2 : l.cpuUsagePercent;
      return util >= computeThreshold;
    }).length;
    
    const storageNearLimitDays = deviceLogs.filter(l => {
      const usagePercent = (l.storageUsedTB / l.totalStorageTB) * 100;
      return usagePercent >= storageThreshold;
    }).length;

    const computeWarning = computeOverloadedDays >= consecutiveDays;
    const storageWarning = storageNearLimitDays >= consecutiveDays;
    const hasWarning = computeWarning || storageWarning;

    return {
      ...device,
      computeWarning,
      storageWarning,
      hasWarning,
      warningLevel: hasWarning ? (computeWarning && storageWarning ? 'critical' : 'warning') : 'normal',
    };
  });
}

module.exports = {
  computeDailyStats,
  computeWeeklyStats,
  computeMoM,
  computeProjectStats,
  checkWarnings,
};
