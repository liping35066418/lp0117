const dayjs = require('dayjs');
const fs = require('fs');
const path = require('path');

function seededRandom(seed) {
  let s = seed;
  return function() {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

function hashString(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return Math.abs(hash);
}

function getOrGenerateHardwareLogs() {
  const dataPath = path.join(__dirname, 'hardware-logs.json');
  
  if (fs.existsSync(dataPath)) {
    try {
      const cached = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
      if (cached && cached.length > 0) {
        return cached;
      }
    } catch (e) {
      console.warn('读取缓存数据失败，重新生成', e);
    }
  }

  const devices = [
    { deviceId: 'GPU-001', project: '数字孪生项目A', totalCores: 64, totalMemoryGB: 256, totalStorageTB: 20 },
    { deviceId: 'GPU-002', project: '数字孪生项目A', totalCores: 64, totalMemoryGB: 256, totalStorageTB: 20 },
    { deviceId: 'GPU-003', project: '3D建模项目B', totalCores: 32, totalMemoryGB: 128, totalStorageTB: 50 },
    { deviceId: 'GPU-004', project: '3D建模项目B', totalCores: 32, totalMemoryGB: 128, totalStorageTB: 50 },
    { deviceId: 'GPU-005', project: '3D建模项目B', totalCores: 32, totalMemoryGB: 128, totalStorageTB: 50 },
    { deviceId: 'CPU-001', project: '渲染项目C', totalCores: 128, totalMemoryGB: 512, totalStorageTB: 100 },
    { deviceId: 'CPU-002', project: '渲染项目C', totalCores: 128, totalMemoryGB: 512, totalStorageTB: 100 },
    { deviceId: 'CPU-003', project: '仿真项目D', totalCores: 64, totalMemoryGB: 256, totalStorageTB: 30 },
    { deviceId: 'CPU-004', project: '仿真项目D', totalCores: 64, totalMemoryGB: 256, totalStorageTB: 30 },
    { deviceId: 'GPU-006', project: 'AI训练项目E', totalCores: 128, totalMemoryGB: 1024, totalStorageTB: 200 },
  ];

  const logs = [];
  const today = dayjs('2026-06-22');

  for (let dayOffset = 13; dayOffset >= 0; dayOffset--) {
    const date = today.subtract(dayOffset, 'day').format('YYYY-MM-DD');
    
    devices.forEach(device => {
      const seed = hashString(`${device.deviceId}-${date}`);
      const random = seededRandom(seed);
      
      const isWeekend = dayjs(date).day() === 0 || dayjs(date).day() === 6;
      const baseLoadFactor = isWeekend ? 0.4 : 0.7;
      
      const cpuUsagePercent = Math.min(100, Math.max(5, 
        baseLoadFactor * 100 + (random() - 0.5) * 30 + 
        (device.deviceId === 'GPU-002' && dayOffset <= 3 ? 35 : 0) +
        (device.deviceId === 'CPU-001' && dayOffset <= 5 ? 30 : 0) +
        (device.deviceId === 'GPU-006' && dayOffset <= 4 ? 25 : 0)
      ));
      
      const memoryUsagePercent = Math.min(100, Math.max(10, 
        baseLoadFactor * 80 + (random() - 0.5) * 20
      ));
      
      const storageUsedTB = Math.min(device.totalStorageTB, 
        device.totalStorageTB * (0.5 + (13 - dayOffset) * 0.03) + (random() - 0.5) * 2 +
        (device.deviceId === 'GPU-003' ? device.totalStorageTB * 0.3 : 0) +
        (device.deviceId === 'CPU-003' ? device.totalStorageTB * 0.25 : 0)
      );
      
      const material3DStorageTB = Math.min(storageUsedTB * 0.7, 
        storageUsedTB * 0.6 + random() * storageUsedTB * 0.1
      );

      logs.push({
        date,
        deviceId: device.deviceId,
        project: device.project,
        totalCores: device.totalCores,
        totalMemoryGB: device.totalMemoryGB,
        totalStorageTB: device.totalStorageTB,
        cpuUsagePercent: Number(cpuUsagePercent.toFixed(2)),
        memoryUsagePercent: Number(memoryUsagePercent.toFixed(2)),
        storageUsedTB: Number(storageUsedTB.toFixed(2)),
        material3DStorageTB: Number(material3DStorageTB.toFixed(2)),
        gpuUtilization: device.deviceId.startsWith('GPU') ? 
          Number(Math.min(100, Math.max(5, cpuUsagePercent + (random() - 0.5) * 10)).toFixed(2)) : null,
      });
    });
  }

  try {
    fs.writeFileSync(dataPath, JSON.stringify(logs, null, 2), 'utf8');
    console.log(`硬件日志数据已缓存到 ${dataPath}`);
  } catch (e) {
    console.warn('写入缓存数据失败', e);
  }

  return logs;
}

const hardwareLogs = getOrGenerateHardwareLogs();

module.exports = { hardwareLogs };
