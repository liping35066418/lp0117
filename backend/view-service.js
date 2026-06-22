const express = require('express');
const cors = require('cors');
const dayjs = require('dayjs');
const { generateHardwareLogs } = require('./data/hardware-logs');
const { computeDailyStats, computeWeeklyStats, computeMoM, computeProjectStats, checkWarnings } = require('./services/calculator');

const app = express();
const PORT = 3916;
const COMPUTE_SERVICE_URL = 'http://localhost:8917';

app.use(cors());
app.use(express.json());

const hardwareLogs = generateHardwareLogs();

function getThisWeekRange() {
  const today = dayjs();
  const startOfWeek = today.startOf('week').add(1, 'day');
  const endOfWeek = today.endOf('week').add(1, 'day');
  return {
    start: startOfWeek.format('YYYY-MM-DD'),
    end: endOfWeek.format('YYYY-MM-DD'),
  };
}

function getLastWeekRange() {
  const today = dayjs();
  const startOfLastWeek = today.subtract(1, 'week').startOf('week').add(1, 'day');
  const endOfLastWeek = today.subtract(1, 'week').endOf('week').add(1, 'day');
  return {
    start: startOfLastWeek.format('YYYY-MM-DD'),
    end: endOfLastWeek.format('YYYY-MM-DD'),
  };
}

function filterData(data, filters) {
  let filtered = [...data];
  
  if (filters.deviceId) {
    filtered = filtered.filter(d => 
      d.deviceId && d.deviceId.toLowerCase().includes(filters.deviceId.toLowerCase())
    );
  }
  if (filters.project) {
    filtered = filtered.filter(d => d.project === filters.project);
  }
  if (filters.warningLevel) {
    if (filters.warningLevel === 'warning') {
      filtered = filtered.filter(d => d.hasWarning);
    } else if (filters.warningLevel === 'normal') {
      filtered = filtered.filter(d => !d.hasWarning);
    } else if (filters.warningLevel === 'critical') {
      filtered = filtered.filter(d => d.warningLevel === 'critical');
    }
  }
  
  return filtered;
}

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'view-service', port: PORT });
});

app.get('/api/view/devices', (req, res) => {
  const { deviceId, project, warningLevel, page = 1, pageSize = 20, sortBy = 'deviceId', sortOrder = 'asc' } = req.query;
  
  const thisWeek = getThisWeekRange();
  const lastWeek = getLastWeekRange();
  
  const thisWeekStats = computeWeeklyStats(hardwareLogs, thisWeek.start, thisWeek.end);
  const lastWeekStats = computeWeeklyStats(hardwareLogs, lastWeek.start, lastWeek.end);
  const momStats = computeMoM(thisWeekStats, lastWeekStats);
  const warningStats = checkWarnings(momStats, hardwareLogs);
  
  let filtered = filterData(warningStats, { deviceId, project, warningLevel });
  
  filtered.sort((a, b) => {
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
  
  const pageNum = parseInt(page);
  const size = parseInt(pageSize);
  const start = (pageNum - 1) * size;
  const end = start + size;
  const paginated = filtered.slice(start, end);
  
  res.json({
    period: { thisWeek, lastWeek },
    pagination: {
      page: pageNum,
      pageSize: size,
      total: filtered.length,
      totalPages: Math.ceil(filtered.length / size),
    },
    sort: { sortBy, sortOrder },
    filters: { deviceId: deviceId || null, project: project || null, warningLevel: warningLevel || null },
    data: paginated,
  });
});

app.get('/api/view/projects', (req, res) => {
  const { project, sortBy = 'project', sortOrder = 'asc' } = req.query;
  
  const thisWeek = getThisWeekRange();
  const lastWeek = getLastWeekRange();
  
  const thisWeekStats = computeWeeklyStats(hardwareLogs, thisWeek.start, thisWeek.end);
  const lastWeekStats = computeWeeklyStats(hardwareLogs, lastWeek.start, lastWeek.end);
  const momStats = computeMoM(thisWeekStats, lastWeekStats);
  const projectStats = computeProjectStats(momStats);
  
  let filtered = [...projectStats];
  if (project) {
    filtered = filtered.filter(p => p.project.includes(project));
  }
  
  filtered.sort((a, b) => {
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
  
  res.json({
    period: { thisWeek, lastWeek },
    sort: { sortBy, sortOrder },
    total: filtered.length,
    data: filtered,
  });
});

app.get('/api/view/summary', (req, res) => {
  const thisWeek = getThisWeekRange();
  const lastWeek = getLastWeekRange();
  
  const thisWeekStats = computeWeeklyStats(hardwareLogs, thisWeek.start, thisWeek.end);
  const lastWeekStats = computeWeeklyStats(hardwareLogs, lastWeek.start, lastWeek.end);
  const momStats = computeMoM(thisWeekStats, lastWeekStats);
  const projectStats = computeProjectStats(momStats);
  const warningStats = checkWarnings(momStats, hardwareLogs);
  
  const totalStorageCapacity = momStats.reduce((sum, d) => sum + d.totalStorageTB, 0);
  const totalStorageUsed = momStats.reduce((sum, d) => sum + d.avgStorageUsedTB, 0);
  const totalMaterial3D = momStats.reduce((sum, d) => sum + d.avgMaterial3DStorageTB, 0);
  const avgComputeUtil = momStats.reduce((sum, d) => sum + d.avgComputeUtilization, 0) / momStats.length;
  
  const prevTotalStorageUsed = lastWeekStats.reduce((sum, d) => sum + d.avgStorageUsedTB, 0);
  const storageMoM = prevTotalStorageUsed === 0 ? null :
    Number((((totalStorageUsed - prevTotalStorageUsed) / prevTotalStorageUsed) * 100).toFixed(2));
  
  const prevAvgComputeUtil = lastWeekStats.reduce((sum, d) => sum + d.avgComputeUtilization, 0) / lastWeekStats.length;
  const computeUtilMoM = prevAvgComputeUtil === 0 ? null :
    Number((((avgComputeUtil - prevAvgComputeUtil) / prevAvgComputeUtil) * 100).toFixed(2));
  
  res.json({
    period: { thisWeek, lastWeek },
    summary: {
      totalDevices: momStats.length,
      totalProjects: projectStats.length,
      totalStorageCapacityTB: Number(totalStorageCapacity.toFixed(2)),
      totalStorageUsedTB: Number(totalStorageUsed.toFixed(2)),
      totalMaterial3DStorageTB: Number(totalMaterial3D.toFixed(2)),
      overallStorageUsagePercent: Number(((totalStorageUsed / totalStorageCapacity) * 100).toFixed(2)),
      avgComputeUtilization: Number(avgComputeUtil.toFixed(2)),
      warningDeviceCount: warningStats.filter(d => d.hasWarning).length,
      criticalWarningCount: warningStats.filter(d => d.warningLevel === 'critical').length,
      storageMoM,
      computeMoM: computeUtilMoM,
    },
    computeService: COMPUTE_SERVICE_URL,
  });
});

app.get('/api/view/trend', (req, res) => {
  const { deviceId, days = 14 } = req.query;
  const dayCount = parseInt(days);
  
  const today = dayjs();
  const dates = [];
  for (let i = dayCount - 1; i >= 0; i--) {
    dates.push(today.subtract(i, 'day').format('YYYY-MM-DD'));
  }
  
  const trendData = dates.map(date => {
    const dailyStats = computeDailyStats(hardwareLogs, date);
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
  
  res.json({
    days: dayCount,
    deviceId: deviceId || null,
    data: trendData,
  });
});

app.get('/api/view/filters', (req, res) => {
  const projects = [...new Set(hardwareLogs.map(l => l.project))].sort();
  const deviceIds = [...new Set(hardwareLogs.map(l => l.deviceId))].sort();
  const warningLevels = ['all', 'normal', 'warning', 'critical'];
  
  res.json({
    projects,
    deviceIds,
    warningLevels,
  });
});

app.get('/api/view/device/:deviceId', (req, res) => {
  const { deviceId } = req.params;
  
  const deviceLogs = hardwareLogs.filter(l => l.deviceId === deviceId);
  
  if (deviceLogs.length === 0) {
    return res.status(404).json({ error: 'Device not found' });
  }
  
  const thisWeek = getThisWeekRange();
  const lastWeek = getLastWeekRange();
  
  const thisWeekStats = computeWeeklyStats(hardwareLogs, thisWeek.start, thisWeek.end);
  const lastWeekStats = computeWeeklyStats(hardwareLogs, lastWeek.start, lastWeek.end);
  const momStats = computeMoM(thisWeekStats, lastWeekStats);
  const warningStats = checkWarnings(momStats, hardwareLogs);
  
  const deviceStat = warningStats.find(d => d.deviceId === deviceId);
  
  res.json({
    deviceId,
    info: {
      project: deviceLogs[0].project,
      totalCores: deviceLogs[0].totalCores,
      totalMemoryGB: deviceLogs[0].totalMemoryGB,
      totalStorageTB: deviceLogs[0].totalStorageTB,
    },
    stats: deviceStat || null,
    logs: deviceLogs.sort((a, b) => dayjs(b.date).valueOf() - dayjs(a.date).valueOf()),
  });
});

app.listen(PORT, () => {
  console.log(`View service running on port ${PORT}`);
  console.log(`API endpoints:`);
  console.log(`  GET /api/health`);
  console.log(`  GET /api/view/summary`);
  console.log(`  GET /api/view/devices`);
  console.log(`  GET /api/view/projects`);
  console.log(`  GET /api/view/trend`);
  console.log(`  GET /api/view/filters`);
  console.log(`  GET /api/view/device/:deviceId`);
});
