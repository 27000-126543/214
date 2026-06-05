export type UserRole = 'design_engineer' | 'radiation_engineer' | 'chief_engineer' | 'chief_scientist' | 'admin';

export type TaskStatus = 
  | 'pending' 
  | 'model_verification' 
  | 'transport_simulation' 
  | 'deposition_analysis' 
  | 'error_evaluation' 
  | 'hardening_iteration' 
  | 'completed' 
  | 'exception';

export type ParticleType = 'proton' | 'neutron' | 'alpha' | 'heavy_ion' | 'electron' | 'gamma';

export type AlertLevel = 'warning' | 'danger' | 'critical';

export type ApprovalStatus = 'pending' | 'approved' | 'rejected';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
}

export interface EnergyPoint {
  energy: number;
  intensity: number;
}

export interface LayerInfo {
  id: string;
  name: string;
  material: string;
  thickness: number;
  zPosition: number;
  color: string;
}

export interface SensitiveNode {
  id: string;
  name: string;
  type: string;
  position: { x: number; y: number; z: number };
  threshold: number;
}

export interface DeviceStructure {
  layers: LayerInfo[];
  sensitiveNodes: SensitiveNode[];
}

export interface Device {
  id: string;
  name: string;
  type: string;
  processNode: string;
  layoutFileName?: string;
  structure: DeviceStructure;
}

export interface RadiationParams {
  particleType: ParticleType;
  energySpectrum: EnergyPoint[];
  flux: number;
  totalFluence: number;
  angle?: { theta: number; phi: number };
}

export interface StatusHistoryItem {
  status: TaskStatus;
  time: string;
  note?: string;
}

export interface Task {
  id: string;
  name: string;
  deviceId: string;
  device: Device;
  radiationParams: RadiationParams;
  status: TaskStatus;
  statusHistory: StatusHistoryItem[];
  createdBy: string;
  createdByName: string;
  createdAt: string;
  updatedAt: string;
  hardeningIterations: number;
  targetErrorRate: number;
  currentErrorRate?: number;
  isPaused?: boolean;
  pauseReason?: string;
  consecutiveHighErrorCount: number;
}

export interface MonteCarloStats {
  totalParticles: number;
  processedParticles: number;
  estimatedTimeRemaining: number;
}

export interface ChargeCollectionData {
  nodeId: string;
  nodeName: string;
  charge: number;
  threshold: number;
  exceeded: boolean;
}

export interface Simulation {
  id: string;
  taskId: string;
  progress: number;
  monteCarloStats: MonteCarloStats;
  chargeCollection: ChargeCollectionData[];
  startTime?: string;
  endTime?: string;
}

export interface EnergyDeposition {
  id: string;
  simulationId: string;
  position: { x: number; y: number; z: number };
  energy: number;
  particleType: ParticleType;
}

export interface ParticleTrack {
  id: string;
  simulationId: string;
  particleId: string;
  particleType: ParticleType;
  initialEnergy: number;
  path: { x: number; y: number; z: number; energy: number }[];
}

export type HardeningMeasureType = 
  | 'guard_ring' 
  | 'isolation_trench' 
  | 'well_tap' 
  | 'substrate_contact' 
  | 'layout_spacing';

export interface HardeningMeasure {
  type: HardeningMeasureType;
  name: string;
  parameters: Record<string, any>;
}

export interface HardeningIteration {
  id: string;
  taskId: string;
  iteration: number;
  appliedMeasures: HardeningMeasure[];
  errorRateBefore: number;
  errorRateAfter: number;
  createdAt: string;
  description: string;
}

export interface Alert {
  id: string;
  taskId: string;
  taskName: string;
  level: AlertLevel;
  message: string;
  nodeId?: string;
  nodeName?: string;
  chargeCollected?: number;
  threshold?: number;
  timestamp: string;
  acknowledged: boolean;
  acknowledgedBy?: string;
  acknowledgedByName?: string;
}

export interface Approval {
  id: string;
  taskId: string;
  level: 1 | 2;
  status: ApprovalStatus;
  approverId: string;
  approverName: string;
  approverRole: UserRole;
  comments?: string;
  createdAt: string;
  reviewedAt?: string;
}

export interface ReportSummary {
  crossSection: number;
  latchupProbability: number;
  errorRate: number;
  recommendedHardening: string[];
}

export interface Report {
  id: string;
  taskId: string;
  generatedAt: string;
  summary: ReportSummary;
  energyDepositionData: EnergyDeposition[];
  particleTracks: ParticleTrack[];
}

export interface DailyStats {
  date: string;
  tasksCompleted: number;
  tasksCreated: number;
  simulationCompletionRate: number;
  hardeningConvergenceCount: number;
  errorRatePredictionAccuracy: number;
  avgIterationsPerTask: number;
}

export interface RadarData {
  category: string;
  value: number;
  max: number;
}

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  pending: '待提交',
  model_verification: '模型校验',
  transport_simulation: '输运模拟',
  deposition_analysis: '沉积分析',
  error_evaluation: '错误率评估',
  hardening_iteration: '加固迭代',
  completed: '完成',
  exception: '异常'
};

export const TASK_STATUS_COLORS: Record<TaskStatus, string> = {
  pending: 'bg-gray-500',
  model_verification: 'bg-blue-500',
  transport_simulation: 'bg-cyan-500',
  deposition_analysis: 'bg-purple-500',
  error_evaluation: 'bg-yellow-500',
  hardening_iteration: 'bg-orange-500',
  completed: 'bg-green-500',
  exception: 'bg-red-500'
};

export const PARTICLE_TYPE_LABELS: Record<ParticleType, string> = {
  proton: '质子',
  neutron: '中子',
  alpha: 'α粒子',
  heavy_ion: '重离子',
  electron: '电子',
  gamma: 'γ射线'
};

export const ROLE_LABELS: Record<UserRole, string> = {
  design_engineer: '设计工程师',
  radiation_engineer: '抗辐射工程师',
  chief_engineer: '项目总师',
  chief_scientist: '首席科学家',
  admin: '系统管理员'
};

export const HARDENING_MEASURE_LABELS: Record<HardeningMeasureType, string> = {
  guard_ring: '保护环',
  isolation_trench: '隔离沟槽',
  well_tap: '阱接触',
  substrate_contact: '衬底接触',
  layout_spacing: '布局间距优化'
};

export const ALERT_LEVEL_LABELS: Record<AlertLevel, string> = {
  warning: '警告',
  danger: '危险',
  critical: '严重'
};

export const ALERT_LEVEL_COLORS: Record<AlertLevel, string> = {
  warning: 'bg-yellow-500',
  danger: 'bg-orange-500',
  critical: 'bg-red-600'
};
