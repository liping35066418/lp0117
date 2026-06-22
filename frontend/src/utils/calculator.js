import dayjs from 'dayjs';

const TODAY = '2026-06-22';

function computeDailyStats(logs, date) {
  const dayLogs = logs.filter(l => l.date === date);

  const devices = {};
  dayLogs.forEach(log => {
    if (!devices[log.deviceId]) {
      const computeUtilization = log.gpuUtilization !== null
        ? Number(((log.cpuUsagePercent + log.gpuUtilization) / 2).toFixed(2))
        : log.cpuUsagePercent;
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
        computeUtilization,
      };
    }
  });

  return Object.values(devices);
}

function computeWeeklyStats(logs, startDate, endDate) {
  const weekLogs = logs.filter(l =>
    dayjs(l.date).isAfter(dayjs(startDate).subtract(1, 'day')) &&
    dayjs(l.date).isBefore(dayjs(endDate).add(1, 'day'))
  );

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
    dev.computeUtilSum += log.gpuUtilization !== null
      ? (log.cpuUsagePercent + log.gpuUtilization) / 2
      : log.cpuUsagePercent;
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

function checkWarnings(deviceStats, logs, consecutiveDays = 3, computeThreshold = 90, storageThreshold = 85) {
  const today = dayjs(TODAY);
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

function getThisWeekRange() {
  const today = dayjs(TODAY);
  const startOfWeek = today.startOf('week').add(1, 'day');
  return {
    start: startOfWeek.format('YYYY-MM-DD'),
    end: today.format('YYYY-MM-DD'),
  };
}

function getLastWeekRange() {
  const thisWeek = getThisWeekRange();
  const dayCount = dayjs(thisWeek.end).diff(dayjs(thisWeek.start), 'day') + 1;
  const startOfLastWeek = dayjs(thisWeek.start).subtract(1, 'week');
  const endOfLastWeek = startOfLastWeek.add(dayCount - 1, 'day');
  return {
    start: startOfLastWeek.format('YYYY-MM-DD'),
    end: endOfLastWeek.format('YYYY-MM-DD'),
  };
}

function getTrendData(logs, days = 14, deviceId = null) {
  const today = dayjs(TODAY);
  const dates = [];
  for (let i = days - 1; i >= 0; i--) {
    dates.push(today.subtract(i, 'day').format('YYYY-MM-DD'));
  }

  return dates.map(date => {
    const dailyStats = computeDailyStats(logs, date);
    let filtered = dailyStats;

    if (deviceId) {
      filtered = filtered.filter(d => d.deviceId === deviceId);
    }

    if (filtered.length === 0) {
      return {
        date,
        avgComputeUtilization: 0,
        avgStorageUsagePercent: 0,
        avgMaterial3DStorageTB: 0,
        deviceCount: 0,
      };
    }

    const avgCompute = filtered.reduce((sum, d) => sum + d.computeUtilization, 0) / filtered.length;
    const avgStorage = filtered.reduce((sum, d) => sum + d.storageUsagePercent, 0) / filtered.length;
    const avgMaterial = filtered.reduce((sum, d) => sum + d.material3DStorageTB, 0) / filtered.length;

    return {
      date,
      avgComputeUtilization: Number(avgCompute.toFixed(2)),
      avgStorageUsagePercent: Number(avgStorage.toFixed(2)),
      avgMaterial3DStorageTB: Number(avgMaterial.toFixed(2)),
      deviceCount: filtered.length,
    };
  });
}

function computeSummary(deviceStats, withMoM = false) {
  if (deviceStats.length === 0) {
    return {
      totalDevices: 0,
      totalProjects: 0,
      totalStorageCapacityTB: 0,
      totalStorageUsedTB: 0,
      totalMaterial3DStorageTB: 0,
      overallStorageUsagePercent: 0,
      avgComputeUtilization: 0,
      warningDeviceCount: 0,
      criticalWarningCount: 0,
      computeMoM: null,
      storageMoM: null,
    };
  }

  const totalStorageCapacity = deviceStats.reduce((sum, d) => sum + d.totalStorageTB, 0);
  const totalStorageUsed = deviceStats.reduce((sum, d) => sum + d.avgStorageUsedTB, 0);
  const totalMaterial3D = deviceStats.reduce((sum, d) => sum + d.avgMaterial3DStorageTB, 0);
  const avgComputeUtil = deviceStats.reduce((sum, d) => sum + d.avgComputeUtilization, 0) / deviceStats.length;
  const projects = [...new Set(deviceStats.map(d => d.project))];

  const warningDevices = deviceStats.filter(d => d.hasWarning);
  const criticalDevices = deviceStats.filter(d => d.warningLevel === 'critical');

  let computeMoM = null;
  let storageMoM = null;

  if (withMoM) {
    const validComputeMoM = deviceStats.filter(d => d.computeUtilMoM !== null);
    const validStorageMoM = deviceStats.filter(d => d.storageMoM !== null);
    if (validComputeMoM.length > 0) {
      computeMoM = Number((validComputeMoM.reduce((sum, d) => sum + d.computeUtilMoM, 0) / validComputeMoM.length).toFixed(2));
    }
    if (validStorageMoM.length > 0) {
      storageMoM = Number((validStorageMoM.reduce((sum, d) => sum + d.storageMoM, 0) / validStorageMoM.length).toFixed(2));
    }
  }

  return {
    totalDevices: deviceStats.length,
    totalProjects: projects.length,
    totalStorageCapacityTB: Number(totalStorageCapacity.toFixed(2)),
    totalStorageUsedTB: Number(totalStorageUsed.toFixed(2)),
    totalMaterial3DStorageTB: Number(totalMaterial3D.toFixed(2)),
    overallStorageUsagePercent: Number(((totalStorageUsed / totalStorageCapacity) * 100).toFixed(2)),
    avgComputeUtilization: Number(avgComputeUtil.toFixed(2)),
    warningDeviceCount: warningDevices.length,
    criticalWarningCount: criticalDevices.length,
    computeMoM,
    storageMoM,
  };
}

export {
  computeDailyStats,
  computeWeeklyStats,
  computeMoM,
  checkWarnings,
  getThisWeekRange,
  getLastWeekRange,
  getTrendData,
  computeSummary,
};
