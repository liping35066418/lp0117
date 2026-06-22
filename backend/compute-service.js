const express = require('express');
const cors = require('cors');
const dayjs = require('dayjs');
const { generateHardwareLogs } = require('./data/hardware-logs');
const { computeDailyStats, computeWeeklyStats, computeMoM, computeProjectStats, checkWarnings } = require('./services/calculator');

const app = express();
const PORT = 8917;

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

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'compute-service', port: PORT });
});

app.get('/api/logs', (req, res) => {
  const { deviceId, project, startDate, endDate } = req.query;
  
  let filtered = [...hardwareLogs];
  
  if (deviceId) {
    filtered = filtered.filter(l => l.deviceId === deviceId);
  }
  if (project) {
    filtered = filtered.filter(l => l.project === project);
  }
  if (startDate) {
    filtered = filtered.filter(l => dayjs(l.date).isAfter(dayjs(startDate).subtract(1, 'day')));
  }
  if (endDate) {
    filtered = filtered.filter(l => dayjs(l.date).isBefore(dayjs(endDate).add(1, 'day')));
  }
  
  res.json({
    total: filtered.length,
    data: filtered,
  });
});

app.get('/api/compute/daily', (req, res) => {
  const { date } = req.query;
  const targetDate = date || dayjs().format('YYYY-MM-DD');
  
  const stats = computeDailyStats(hardwareLogs, targetDate);
  
  res.json({
    date: targetDate,
    totalDevices: stats.length,
    data: stats,
  });
});

app.get('/api/compute/weekly', (req, res) => {
  const { startDate, endDate } = req.query;
  
  let start, end;
  if (startDate && endDate) {
    start = startDate;
    end = endDate;
  } else {
    const range = getThisWeekRange();
    start = range.start;
    end = range.end;
  }
  
  const stats = computeWeeklyStats(hardwareLogs, start, end);
  
  res.json({
    startDate: start,
    endDate: end,
    totalDevices: stats.length,
    data: stats,
  });
});

app.get('/api/compute/mom', (req, res) => {
  const thisWeek = getThisWeekRange();
  const lastWeek = getLastWeekRange();
  
  const thisWeekStats = computeWeeklyStats(hardwareLogs, thisWeek.start, thisWeek.end);
  const lastWeekStats = computeWeeklyStats(hardwareLogs, lastWeek.start, lastWeek.end);
  
  const momStats = computeMoM(thisWeekStats, lastWeekStats);
  
  res.json({
    thisWeek: thisWeek,
    lastWeek: lastWeek,
    totalDevices: momStats.length,
    data: momStats,
  });
});

app.get('/api/compute/projects', (req, res) => {
  const thisWeek = getThisWeekRange();
  const lastWeek = getLastWeekRange();
  
  const thisWeekStats = computeWeeklyStats(hardwareLogs, thisWeek.start, thisWeek.end);
  const lastWeekStats = computeWeeklyStats(hardwareLogs, lastWeek.start, lastWeek.end);
  const momStats = computeMoM(thisWeekStats, lastWeekStats);
  
  const projectStats = computeProjectStats(momStats);
  
  res.json({
    thisWeek: thisWeek,
    lastWeek: lastWeek,
    totalProjects: projectStats.length,
    data: projectStats,
  });
});

app.get('/api/compute/warnings', (req, res) => {
  const { consecutiveDays = 3, computeThreshold = 90, storageThreshold = 85 } = req.query;
  
  const thisWeek = getThisWeekRange();
  const lastWeek = getLastWeekRange();
  
  const thisWeekStats = computeWeeklyStats(hardwareLogs, thisWeek.start, thisWeek.end);
  const lastWeekStats = computeWeeklyStats(hardwareLogs, lastWeek.start, lastWeek.end);
  const momStats = computeMoM(thisWeekStats, lastWeekStats);
  
  const warningStats = checkWarnings(momStats, hardwareLogs, 
    parseInt(consecutiveDays), 
    parseFloat(computeThreshold), 
    parseFloat(storageThreshold)
  );
  
  const warningDevices = warningStats.filter(d => d.hasWarning);
  
  res.json({
    consecutiveDays: parseInt(consecutiveDays),
    computeThreshold: parseFloat(computeThreshold),
    storageThreshold: parseFloat(storageThreshold),
    totalDevices: warningStats.length,
    warningCount: warningDevices.length,
    data: warningStats,
    warningDevices,
  });
});

app.get('/api/compute/full-report', (req, res) => {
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
  
  res.json({
    period: {
      thisWeek,
      lastWeek,
    },
    summary: {
      totalDevices: momStats.length,
      totalProjects: projectStats.length,
      totalStorageCapacityTB: Number(totalStorageCapacity.toFixed(2)),
      totalStorageUsedTB: Number(totalStorageUsed.toFixed(2)),
      totalMaterial3DStorageTB: Number(totalMaterial3D.toFixed(2)),
      overallStorageUsagePercent: Number(((totalStorageUsed / totalStorageCapacity) * 100).toFixed(2)),
      avgComputeUtilization: Number(avgComputeUtil.toFixed(2)),
      warningDeviceCount: warningStats.filter(d => d.hasWarning).length,
    },
    devices: warningStats,
    projects: projectStats,
  });
});

app.listen(PORT, () => {
  console.log(`Compute service running on port ${PORT}`);
  console.log(`API endpoints:`);
  console.log(`  GET /api/health`);
  console.log(`  GET /api/logs`);
  console.log(`  GET /api/compute/daily`);
  console.log(`  GET /api/compute/weekly`);
  console.log(`  GET /api/compute/mom`);
  console.log(`  GET /api/compute/projects`);
  console.log(`  GET /api/compute/warnings`);
  console.log(`  GET /api/compute/full-report`);
});
