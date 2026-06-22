const express = require('express');
const cors = require('cors');
const dayjs = require('dayjs');
const axios = require('axios');

const app = express();
const PORT = 3916;
const COMPUTE_SERVICE_URL = process.env.COMPUTE_SERVICE_URL || 'http://localhost:8917';

app.use(cors());
app.use(express.json());

async function fetchFromCompute(path, params = {}) {
  try {
    const response = await axios.get(`${COMPUTE_SERVICE_URL}${path}`, { params, timeout: 5000 });
    return response.data;
  } catch (error) {
    console.error(`调用计算服务失败: ${path}`, error.message);
    throw new Error(`计算服务不可用: ${error.message}`);
  }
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
  res.json({ status: 'ok', service: 'view-service', port: PORT, computeService: COMPUTE_SERVICE_URL });
});

app.get('/api/view/devices', async (req, res) => {
  try {
    const { deviceId, project, warningLevel, page = 1, pageSize = 20, sortBy = 'deviceId', sortOrder = 'asc' } = req.query;
    
    const computeData = await fetchFromCompute('/api/compute/warnings');
    
    let filtered = filterData(computeData.data, { deviceId, project, warningLevel });
    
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
      period: { thisWeek: computeData.thisWeek, lastWeek: computeData.lastWeek },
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
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/view/projects', async (req, res) => {
  try {
    const { project, sortBy = 'project', sortOrder = 'asc' } = req.query;
    
    const computeData = await fetchFromCompute('/api/compute/projects');
    
    let filtered = [...computeData.data];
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
      period: { thisWeek: computeData.thisWeek, lastWeek: computeData.lastWeek },
      sort: { sortBy, sortOrder },
      total: filtered.length,
      data: filtered,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/view/summary', async (req, res) => {
  try {
    const fullReport = await fetchFromCompute('/api/compute/full-report');
    
    const momData = await fetchFromCompute('/api/compute/mom');
    const lastWeekStats = momData.data.map(d => ({
      avgStorageUsedTB: d.avgStorageUsedTB - (d.storageMoM !== null ? d.avgStorageUsedTB * d.storageMoM / 100 : 0),
      avgComputeUtilization: d.avgComputeUtilization - (d.computeUtilMoM !== null ? d.avgComputeUtilization * d.computeUtilMoM / 100 : 0),
    }));
    
    const totalStorageUsed = fullReport.summary.totalStorageUsedTB;
    const avgComputeUtil = fullReport.summary.avgComputeUtilization;
    
    const prevTotalStorageUsed = lastWeekStats.reduce((sum, d) => sum + d.avgStorageUsedTB, 0);
    const storageMoM = prevTotalStorageUsed === 0 ? null :
      Number((((totalStorageUsed - prevTotalStorageUsed) / prevTotalStorageUsed) * 100).toFixed(2));
    
    const prevAvgComputeUtil = lastWeekStats.reduce((sum, d) => sum + d.avgComputeUtilization, 0) / lastWeekStats.length;
    const computeUtilMoM = prevAvgComputeUtil === 0 ? null :
      Number((((avgComputeUtil - prevAvgComputeUtil) / prevAvgComputeUtil) * 100).toFixed(2));
    
    res.json({
      period: fullReport.period,
      summary: {
        ...fullReport.summary,
        storageMoM,
        computeMoM: computeUtilMoM,
      },
      computeService: COMPUTE_SERVICE_URL,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/view/trend', async (req, res) => {
  try {
    const { deviceId, days = 14 } = req.query;
    const dayCount = parseInt(days);
    
    const today = dayjs('2026-06-22');
    const dates = [];
    for (let i = dayCount - 1; i >= 0; i--) {
      dates.push(today.subtract(i, 'day').format('YYYY-MM-DD'));
    }
    
    const trendData = await Promise.all(dates.map(async (date) => {
      const dailyData = await fetchFromCompute('/api/compute/daily', { date });
      let filtered = dailyData.data;
      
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
    }));
    
    res.json({
      days: dayCount,
      deviceId: deviceId || null,
      data: trendData,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/view/filters', async (req, res) => {
  try {
    const logsData = await fetchFromCompute('/api/logs');
    const projects = [...new Set(logsData.data.map(l => l.project))].sort();
    const deviceIds = [...new Set(logsData.data.map(l => l.deviceId))].sort();
    const warningLevels = ['all', 'normal', 'warning', 'critical'];
    
    res.json({
      projects,
      deviceIds,
      warningLevels,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/logs', async (req, res) => {
  try {
    const { deviceId, project, startDate, endDate } = req.query;
    const params = {};
    if (deviceId) params.deviceId = deviceId;
    if (project) params.project = project;
    if (startDate) params.startDate = startDate;
    if (endDate) params.endDate = endDate;

    const result = await fetchFromCompute('/api/logs', params);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/view/device/:deviceId', async (req, res) => {
  try {
    const { deviceId } = req.params;
    
    const logsData = await fetchFromCompute('/api/logs', { deviceId });
    const deviceLogs = logsData.data;
    
    if (deviceLogs.length === 0) {
      return res.status(404).json({ error: 'Device not found' });
    }
    
    const warningData = await fetchFromCompute('/api/compute/warnings');
    const deviceStat = warningData.data.find(d => d.deviceId === deviceId);
    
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
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`View service running on port ${PORT}`);
  console.log(`Compute service: ${COMPUTE_SERVICE_URL}`);
  console.log(`API endpoints:`);
  console.log(`  GET /api/health`);
  console.log(`  GET /api/view/summary`);
  console.log(`  GET /api/view/devices`);
  console.log(`  GET /api/view/projects`);
  console.log(`  GET /api/view/trend`);
  console.log(`  GET /api/view/filters`);
  console.log(`  GET /api/view/device/:deviceId`);
});
