import {
  User,
  Device,
  Task,
  Simulation,
  Alert,
  Approval,
  HardeningIteration,
  Report,
  EnergyDeposition,
  ParticleTrack,
  DailyStats,
  TaskStatus,
  ParticleType,
  UserRole,
} from '../types';

const generateId = (): string => Math.random().toString(36).substring(2, 11);

const now = new Date();
const formatDate = (d: Date): string => d.toISOString();
const daysAgo = (days: number): Date => new Date(now.getTime() - days * 24 * 60 * 60 * 1000);

export const mockUsers: User[] = [
  { id: 'u1', name: '张明', email: 'zhangming@space.com', role: 'design_engineer' },
  { id: 'u2', name: '李华', email: 'lihua@space.com', role: 'radiation_engineer' },
  { id: 'u3', name: '王总', email: 'wangzong@space.com', role: 'chief_engineer' },
  { id: 'u4', name: '陈博士', email: 'chenboshi@space.com', role: 'chief_scientist' },
  { id: 'u5', name: '管理员', email: 'admin@space.com', role: 'admin' },
];

export const mockDevices: Device[] = [
  {
    id: 'd1',
    name: 'SRAM-28nm-001',
    type: 'SRAM',
    processNode: '28nm',
    layoutFileName: 'sram_28nm_layout.gds',
    structure: {
      layers: [
        { id: 'l1', name: 'Metal 1', material: 'Cu', thickness: 0.3, zPosition: 1.5, color: '#ff6b6b' },
        { id: 'l2', name: 'Poly', material: 'Poly-Si', thickness: 0.1, zPosition: 0.8, color: '#4ecdc4' },
        { id: 'l3', name: 'Active', material: 'Si', thickness: 0.2, zPosition: 0.3, color: '#45b7d1' },
        { id: 'l4', name: 'Substrate', material: 'Bulk Si', thickness: 5, zPosition: -2.5, color: '#96ceb4' },
      ],
      sensitiveNodes: [
        { id: 'n1', name: '存储单元A1', type: 'SRAM_Cell', position: { x: 0, y: 0, z: 0.5 }, threshold: 0.15 },
        { id: 'n2', name: '存储单元A2', type: 'SRAM_Cell', position: { x: 1, y: 0, z: 0.5 }, threshold: 0.15 },
        { id: 'n3', name: '存储单元B1', type: 'SRAM_Cell', position: { x: 0, y: 1, z: 0.5 }, threshold: 0.15 },
        { id: 'n4', name: '存储单元B2', type: 'SRAM_Cell', position: { x: 1, y: 1, z: 0.5 }, threshold: 0.15 },
      ],
    },
  },
  {
    id: 'd2',
    name: 'MCU-45nm-002',
    type: 'Microcontroller',
    processNode: '45nm',
    layoutFileName: 'mcu_45nm_layout.gds',
    structure: {
      layers: [
        { id: 'l1', name: 'Top Metal', material: 'Al', thickness: 0.5, zPosition: 2, color: '#ff9f43' },
        { id: 'l2', name: 'Metal 2', material: 'Cu', thickness: 0.3, zPosition: 1.2, color: '#ee5253' },
        { id: 'l3', name: 'Gate', material: 'Poly-Si', thickness: 0.05, zPosition: 0.5, color: '#10ac84' },
        { id: 'l4', name: 'Well', material: 'Si', thickness: 1, zPosition: 0, color: '#54a0ff' },
        { id: 'l5', name: 'Substrate', material: 'Bulk Si', thickness: 10, zPosition: -5, color: '#5f27cd' },
      ],
      sensitiveNodes: [
        { id: 'n1', name: 'ALU寄存器', type: 'FlipFlop', position: { x: 2, y: 1, z: 0.3 }, threshold: 0.2 },
        { id: 'n2', name: '程序计数器', type: 'FlipFlop', position: { x: -1, y: 2, z: 0.3 }, threshold: 0.2 },
        { id: 'n3', name: 'RAM控制器', type: 'Logic', position: { x: 1, y: -1, z: 0.3 }, threshold: 0.25 },
      ],
    },
  },
  {
    id: 'd3',
    name: 'ADC-180nm-003',
    type: 'Analog ADC',
    processNode: '180nm',
    layoutFileName: 'adc_180nm_layout.gds',
    structure: {
      layers: [
        { id: 'l1', name: 'Metal 3', material: 'Al', thickness: 0.8, zPosition: 3, color: '#feca57' },
        { id: 'l2', name: 'Metal 2', material: 'Al', thickness: 0.5, zPosition: 1.8, color: '#ff6b6b' },
        { id: 'l3', name: 'Poly', material: 'Poly-Si', thickness: 0.15, zPosition: 0.8, color: '#48dbfb' },
        { id: 'l4', name: 'Diffusion', material: 'Si', thickness: 0.3, zPosition: 0.2, color: '#1dd1a1' },
        { id: 'l5', name: 'Substrate', material: 'Bulk Si', thickness: 20, zPosition: -10, color: '#576574' },
      ],
      sensitiveNodes: [
        { id: 'n1', name: '比较器输入', type: 'Analog_Node', position: { x: 0, y: 2, z: 0.4 }, threshold: 0.1 },
        { id: 'n2', name: '采样保持', type: 'Analog_Node', position: { x: 1.5, y: 0, z: 0.4 }, threshold: 0.08 },
        { id: 'n3', name: '参考电压', type: 'Analog_Node', position: { x: -1.5, y: -1, z: 0.4 }, threshold: 0.05 },
      ],
    },
  },
];

const particleTypes: ParticleType[] = ['proton', 'neutron', 'heavy_ion', 'alpha', 'electron', 'gamma'];
const taskStatuses: TaskStatus[] = [
  'pending', 'model_verification', 'transport_simulation', 'deposition_analysis',
  'error_evaluation', 'hardening_iteration', 'completed', 'exception'
];

export const generateMockTasks = (count: number = 15): Task[] => {
  const tasks: Task[] = [];
  for (let i = 0; i < count; i++) {
    const device = mockDevices[i % mockDevices.length];
    const status = taskStatuses[i % taskStatuses.length];
    const days = Math.floor(Math.random() * 30);
    const created = daysAgo(days);
    const targetErrorRate = 1e-6 + Math.random() * 1e-5;
    const currentErrorRate = status === 'completed' 
      ? targetErrorRate * (0.5 + Math.random() * 0.8)
      : undefined;
    
    tasks.push({
      id: generateId(),
      name: `${device.name}-辐射效应测试-${i + 1}`,
      deviceId: device.id,
      device,
      radiationParams: {
        particleType: particleTypes[i % particleTypes.length],
        energySpectrum: [
          { energy: 10 + i * 5, intensity: 0.8 },
          { energy: 50 + i * 10, intensity: 0.5 },
          { energy: 100 + i * 20, intensity: 0.2 },
        ],
        flux: 1e6 + Math.random() * 1e7,
        totalFluence: 1e10 + Math.random() * 1e11,
        angle: { theta: Math.random() * 45, phi: Math.random() * 360 },
      },
      status,
      statusHistory: [
        { status: 'pending' as TaskStatus, time: formatDate(created), note: '任务创建' },
        ...(status !== 'pending' ? [{ status: 'model_verification' as TaskStatus, time: formatDate(new Date(created.getTime() + 3600000)), note: '模型校验通过' }] : []),
        ...(['transport_simulation', 'deposition_analysis', 'error_evaluation', 'hardening_iteration', 'completed', 'exception'].includes(status) 
          ? [{ status: 'transport_simulation' as TaskStatus, time: formatDate(new Date(created.getTime() + 7200000)), note: '开始输运模拟' }] 
          : []),
      ],
      createdBy: mockUsers[i % mockUsers.length].id,
      createdByName: mockUsers[i % mockUsers.length].name,
      createdAt: formatDate(created),
      updatedAt: formatDate(new Date(created.getTime() + Math.random() * 86400000)),
      hardeningIterations: status === 'hardening_iteration' || status === 'completed' ? Math.floor(Math.random() * 5) + 1 : 0,
      targetErrorRate,
      currentErrorRate,
      isPaused: i === 3,
      pauseReason: i === 3 ? '连续三次硬件错误率超出目标值50%' : undefined,
      consecutiveHighErrorCount: i === 3 ? 3 : Math.floor(Math.random() * 2),
    });
  }
  return tasks;
};

export const generateMockSimulation = (taskId: string): Simulation => ({
  id: generateId(),
  taskId,
  progress: 30 + Math.random() * 60,
  monteCarloStats: {
    totalParticles: 1000000,
    processedParticles: Math.floor(300000 + Math.random() * 500000),
    estimatedTimeRemaining: Math.floor(1800 + Math.random() * 3600),
  },
  chargeCollection: [
    { nodeId: 'n1', nodeName: '存储单元A1', charge: 0.12 + Math.random() * 0.05, threshold: 0.15, exceeded: Math.random() > 0.7 },
    { nodeId: 'n2', nodeName: '存储单元A2', charge: 0.08 + Math.random() * 0.1, threshold: 0.15, exceeded: Math.random() > 0.8 },
    { nodeId: 'n3', nodeName: '存储单元B1', charge: 0.1 + Math.random() * 0.08, threshold: 0.15, exceeded: Math.random() > 0.75 },
    { nodeId: 'n4', nodeName: '存储单元B2', charge: 0.05 + Math.random() * 0.12, threshold: 0.15, exceeded: Math.random() > 0.85 },
  ],
  startTime: formatDate(daysAgo(1)),
});

export const generateMockAlerts = (tasks: Task[]): Alert[] => {
  const alerts: Alert[] = [];
  const levels: ('warning' | 'danger' | 'critical')[] = ['warning', 'danger', 'critical'];
  
  for (let i = 0; i < 12; i++) {
    const task = tasks[i % tasks.length];
    const level = levels[i % levels.length];
    const time = daysAgo(Math.floor(Math.random() * 7));
    
    alerts.push({
      id: generateId(),
      taskId: task.id,
      taskName: task.name,
      level,
      message: level === 'critical' 
        ? '关键节点电荷收集量严重超标，可能触发单粒子闩锁'
        : level === 'danger'
        ? '敏感节点电荷收集超过阈值，请关注'
        : '节点电荷接近预警阈值，建议监控',
      nodeId: 'n1',
      nodeName: '存储单元A1',
      chargeCollected: 0.18 + Math.random() * 0.1,
      threshold: 0.15,
      timestamp: formatDate(time),
      acknowledged: Math.random() > 0.5,
      acknowledgedBy: Math.random() > 0.5 ? mockUsers[1].id : undefined,
      acknowledgedByName: Math.random() > 0.5 ? mockUsers[1].name : undefined,
    });
  }
  return alerts;
};

export const generateMockApprovals = (tasks: Task[]): Approval[] => {
  const completedTasks = tasks.filter(t => t.status === 'completed');
  return completedTasks.slice(0, 5).map((task, i) => ({
    id: generateId(),
    taskId: task.id,
    level: (i % 2 === 0 ? 1 : 2) as 1 | 2,
    status: i < 3 ? 'approved' : 'pending',
    approverId: i % 2 === 0 ? mockUsers[1].id : mockUsers[2].id,
    approverName: i % 2 === 0 ? mockUsers[1].name : mockUsers[2].name,
    approverRole: i % 2 === 0 ? 'radiation_engineer' : 'chief_engineer',
    comments: i < 3 ? '模拟结果准确，加固方案有效' : undefined,
    createdAt: formatDate(daysAgo(i)),
    reviewedAt: i < 3 ? formatDate(daysAgo(i - 0.5)) : undefined,
  }));
};

export const generateMockHardeningIterations = (taskId: string): HardeningIteration[] => {
  const iterations: HardeningIteration[] = [];
  const measures = ['guard_ring', 'isolation_trench', 'well_tap', 'layout_spacing'] as const;
  
  for (let i = 0; i < 3; i++) {
    const errorBefore = 1e-5 * (1 - i * 0.2);
    const errorAfter = 1e-5 * (0.7 - i * 0.2);
    
    iterations.push({
      id: generateId(),
      taskId,
      iteration: i + 1,
      appliedMeasures: [
        {
          type: measures[i % measures.length],
          name: measures[i % measures.length],
          parameters: { width: 0.5 + i * 0.1, depth: 1 + i * 0.5 },
        },
      ],
      errorRateBefore: errorBefore,
      errorRateAfter: errorAfter,
      createdAt: formatDate(daysAgo(i)),
      description: `第${i + 1}轮加固：添加${measures[i % measures.length]}，错误率从${errorBefore.toExponential(2)}降低至${errorAfter.toExponential(2)}`,
    });
  }
  return iterations;
};

export const generateMockEnergyDepositions = (simulationId: string, count: number = 500): EnergyDeposition[] => {
  const depositions: EnergyDeposition[] = [];
  for (let i = 0; i < count; i++) {
    depositions.push({
      id: generateId(),
      simulationId,
      position: {
        x: (Math.random() - 0.5) * 10,
        y: (Math.random() - 0.5) * 10,
        z: (Math.random() - 0.5) * 5,
      },
      energy: Math.random() * 5,
      particleType: particleTypes[Math.floor(Math.random() * particleTypes.length)],
    });
  }
  return depositions;
};

export const generateMockParticleTracks = (simulationId: string, count: number = 50): ParticleTrack[] => {
  const tracks: ParticleTrack[] = [];
  for (let i = 0; i < count; i++) {
    const pathLength = 5 + Math.floor(Math.random() * 10);
    const path = [];
    let x = (Math.random() - 0.5) * 15;
    let y = (Math.random() - 0.5) * 15;
    let z = 8 + Math.random() * 2;
    let energy = 50 + Math.random() * 100;
    
    for (let j = 0; j < pathLength; j++) {
      path.push({ x, y, z, energy });
      x += (Math.random() - 0.5) * 0.5;
      y += (Math.random() - 0.5) * 0.5;
      z -= 0.5 + Math.random() * 0.5;
      energy *= 0.85 + Math.random() * 0.1;
    }
    
    tracks.push({
      id: generateId(),
      simulationId,
      particleId: `p${i}`,
      particleType: particleTypes[Math.floor(Math.random() * 3)],
      initialEnergy: energy / (0.85 ** pathLength),
      path,
    });
  }
  return tracks;
};

export const generateMockReport = (taskId: string): Report => ({
  id: generateId(),
  taskId,
  generatedAt: formatDate(new Date()),
  summary: {
    crossSection: 1e-12 + Math.random() * 1e-11,
    latchupProbability: 0.01 + Math.random() * 0.05,
    errorRate: 1e-6 + Math.random() * 1e-5,
    recommendedHardening: ['添加保护环', '增加隔离沟槽', '优化阱接触间距'],
  },
  energyDepositionData: generateMockEnergyDepositions('sim1'),
  particleTracks: generateMockParticleTracks('sim1'),
});

export const generateMockDailyStats = (days: number = 30): DailyStats[] => {
  const stats: DailyStats[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const date = daysAgo(i);
    stats.push({
      date: date.toISOString().split('T')[0],
      tasksCompleted: 5 + Math.floor(Math.random() * 10),
      tasksCreated: 8 + Math.floor(Math.random() * 8),
      simulationCompletionRate: 0.7 + Math.random() * 0.25,
      hardeningConvergenceCount: 2 + Math.floor(Math.random() * 5),
      errorRatePredictionAccuracy: 0.75 + Math.random() * 0.2,
      avgIterationsPerTask: 1.5 + Math.random() * 2,
    });
  }
  return stats;
};
