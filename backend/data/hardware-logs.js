const dayjs = require('dayjs');

function generateHardwareLogs() {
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
  const today = dayjs();

  for (let dayOffset = 13; dayOffset >= 0; dayOffset--) {
    const date = today.subtract(dayOffset, 'day').format('YYYY-MM-DD');
    
    devices.forEach(device => {
      const isWeekend = dayjs(date).day() === 0 || dayjs(date).day() === 6;
      const baseLoadFactor = isWeekend ? 0.4 : 0.7;
      
      const cpuUsagePercent = Math.min(100, Math.max(5, 
        baseLoadFactor * 100 + (Math.random() - 0.5) * 30 + 
        (device.deviceId === 'GPU-002' && dayOffset <= 3 ? 35 : 0) +
        (device.deviceId === 'CPU-001' && dayOffset <= 5 ? 30 : 0) +
        (device.deviceId === 'GPU-006' && dayOffset <= 4 ? 25 : 0)
      ));
      
      const memoryUsagePercent = Math.min(100, Math.max(10, 
        baseLoadFactor * 80 + (Math.random() - 0.5) * 20
      ));
      
      const storageUsedTB = Math.min(device.totalStorageTB, 
        device.totalStorageTB * (0.5 + (13 - dayOffset) * 0.03) + (Math.random() - 0.5) * 2 +
        (device.deviceId === 'GPU-003' ? device.totalStorageTB * 0.3 : 0) +
        (device.deviceId === 'CPU-003' ? device.totalStorageTB * 0.25 : 0)
      );
      
      const material3DStorageTB = Math.min(storageUsedTB * 0.7, 
        storageUsedTB * 0.6 + Math.random() * storageUsedTB * 0.1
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
          Number(Math.min(100, Math.max(5, cpuUsagePercent + (Math.random() - 0.5) * 10)).toFixed(2)) : null,
      });
    });
  }

  return logs;
}

module.exports = { generateHardwareLogs };
