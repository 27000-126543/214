import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  Task,
  TaskStatus,
  Simulation,
  Alert,
  HardeningIteration,
  Approval,
  Report,
  Device,
  RadiationParams,
  ParticleTrack,
  EnergyDeposition,
  ChargeCollectionData,
} from '../types';
import {
  generateMockTasks,
  generateMockSimulation,
  generateMockAlerts,
  generateMockHardeningIterations,
  generateMockApprovals,
  generateMockReport,
  mockDevices,
} from '../utils/mockData';
import {
  runSimulationStep,
  calculateErrorRate,
  calculateCrossSection,
  calculateLatchupProbability,
  simulateHardeningEffect,
  generateParticleTracks,
  generateEnergyDepositions,
} from '../utils/simulationEngine';

interface TaskState {
  tasks: Task[];
  currentTask: Task | null;
  currentSimulation: Simulation | null;
  alerts: Alert[];
  hardeningIterations: HardeningIteration[];
  approvals: Approval[];
  currentReport: Report | null;
  devices: Device[];
  isLoading: boolean;
  currentTracks: ParticleTrack[];
  currentDepositions: EnergyDeposition[];
  chargeHistory: { timestamp: number; charges: ChargeCollectionData[] }[];
  simulationStartTime: number | null;
  pushedToManufacturing: string[];
  
  initMockData: () => void;
  setCurrentTask: (taskId: string) => void;
  createTask: (name: string, deviceId: string, radiationParams: RadiationParams, targetErrorRate: number, createdBy: string, createdByName: string) => Task;
  updateTaskStatus: (taskId: string, status: TaskStatus, note?: string) => void;
  startSimulation: (taskId: string) => void;
  runSimulationStep: (taskId: string) => boolean;
  addAlert: (alert: Omit<Alert, 'id' | 'timestamp'>) => void;
  acknowledgeAlert: (alertId: string, userId: string, userName: string) => void;
  addHardeningIteration: (taskId: string, iteration: Omit<HardeningIteration, 'id' | 'taskId' | 'createdAt'>) => void;
  applyHardeningAndResimulate: (taskId: string, measureCount: number) => Promise<void>;
  submitForApproval: (taskId: string) => void;
  approveTask: (approvalId: string, approverId: string, approverName: string, comments?: string) => void;
  rejectTask: (approvalId: string, approverId: string, approverName: string, comments: string) => void;
  generateReport: (taskId: string) => void;
  pauseTask: (taskId: string, reason: string) => void;
  resumeTask: (taskId: string) => void;
  getTasksByStatus: (status: TaskStatus) => Task[];
  getPendingApprovals: (level: 1 | 2) => Approval[];
  getUnacknowledgedAlerts: () => Alert[];
  clearSimulationData: () => void;
}

const generateId = (): string => Math.random().toString(36).substring(2, 11);

export const useTaskStore = create<TaskState>()(
  persist(
    (set, get) => ({
      tasks: [],
      currentTask: null,
      currentSimulation: null,
      alerts: [],
      hardeningIterations: [],
      approvals: [],
      currentReport: null,
      devices: mockDevices,
      isLoading: false,
      currentTracks: [],
      currentDepositions: [],
      chargeHistory: [],
      simulationStartTime: null,
      pushedToManufacturing: [],

      initMockData: () => {
        const tasks = generateMockTasks(15);
        const alerts = generateMockAlerts(tasks);
        const approvals = generateMockApprovals(tasks);
        
        set({
          tasks,
          alerts,
          approvals,
        });
      },

      setCurrentTask: (taskId: string) => {
        const task = get().tasks.find(t => t.id === taskId);
        const simulation = task ? generateMockSimulation(taskId) : null;
        const iterations = task ? generateMockHardeningIterations(taskId) : [];
        
        set({
          currentTask: task || null,
          currentSimulation: simulation,
          hardeningIterations: iterations,
        });
      },

      createTask: (name, deviceId, radiationParams, targetErrorRate, createdBy, createdByName) => {
        const device = get().devices.find(d => d.id === deviceId)!;
        const now = new Date().toISOString();
        
        const newTask: Task = {
          id: generateId(),
          name,
          deviceId,
          device,
          radiationParams,
          status: 'pending',
          statusHistory: [{ status: 'pending', time: now, note: '任务创建' }],
          createdBy,
          createdByName,
          createdAt: now,
          updatedAt: now,
          hardeningIterations: 0,
          targetErrorRate,
          consecutiveHighErrorCount: 0,
        };
        
        set(state => ({
          tasks: [newTask, ...state.tasks],
        }));
        
        return newTask;
      },

      updateTaskStatus: (taskId, status, note) => {
        const now = new Date().toISOString();
        set(state => ({
          tasks: state.tasks.map(t =>
            t.id === taskId
              ? {
                  ...t,
                  status,
                  updatedAt: now,
                  statusHistory: [...t.statusHistory, { status, time: now, note }],
                }
              : t
          ),
          currentTask: state.currentTask?.id === taskId
            ? {
                ...state.currentTask,
                status,
                updatedAt: now,
                statusHistory: [...state.currentTask.statusHistory, { status, time: now, note }],
              }
            : state.currentTask,
        }));
      },

      startSimulation: (taskId) => {
        const simulation = generateMockSimulation(taskId);
        simulation.progress = 0;
        simulation.monteCarloStats.processedParticles = 0;
        
        set({ 
          currentSimulation: simulation,
          currentTracks: [],
          currentDepositions: [],
          chargeHistory: [],
          simulationStartTime: Date.now(),
        });
        get().updateTaskStatus(taskId, 'model_verification', '模型校验中...');
        
        setTimeout(() => {
          get().updateTaskStatus(taskId, 'transport_simulation', '开始蒙特卡洛输运模拟');
        }, 1500);
      },

      runSimulationStep: (taskId) => {
        const state = get();
        if (!state.currentTask || !state.currentSimulation || state.currentSimulation.progress >= 100) {
          return false;
        }

        const result = runSimulationStep(
          state.currentSimulation.progress,
          state.currentTask.radiationParams,
          state.currentTask.device.structure,
          state.currentTracks,
          state.currentSimulation.chargeCollection
        );

        const now = Date.now();
        const newChargeHistory = [
          ...state.chargeHistory.slice(-20),
          { timestamp: now, charges: result.chargeCollection },
        ];

        const errorRate = calculateErrorRate(result.chargeCollection, state.currentTask.hardeningIterations);

        let newStatus: TaskStatus = state.currentTask.status;
        let statusNote = '';
        
        if (result.progress >= 30 && state.currentTask.status === 'transport_simulation') {
          newStatus = 'deposition_analysis';
          statusNote = '进行能量沉积分析';
        }
        if (result.progress >= 60 && state.currentTask.status === 'deposition_analysis') {
          newStatus = 'error_evaluation';
          statusNote = '进行错误率评估';
        }
        if (result.progress >= 85 && state.currentTask.status === 'error_evaluation') {
          newStatus = 'hardening_iteration';
          statusNote = '准备加固迭代';
        }
        if (result.progress >= 100) {
          newStatus = 'completed';
          statusNote = '模拟完成';
          
          const crossSection = calculateCrossSection(result.tracks, errorRate);
          const latchupProb = calculateLatchupProbability(result.chargeCollection, state.currentTask.device.structure);
          
          const report: Report = {
            id: generateId(),
            taskId,
            generatedAt: new Date().toISOString(),
            summary: {
              crossSection,
              latchupProbability: latchupProb,
              errorRate,
              recommendedHardening: ['保护环', '隔离沟槽', '阱接触优化'],
            },
            energyDepositionData: result.energyDepositions,
            particleTracks: result.tracks,
          };
          set({ currentReport: report });
        }

        set({
          currentSimulation: {
            ...state.currentSimulation,
            progress: result.progress,
            chargeCollection: result.chargeCollection,
            monteCarloStats: {
              ...state.currentSimulation.monteCarloStats,
              processedParticles: result.tracks.length * 10000,
            },
          },
          currentTracks: result.tracks,
          currentDepositions: result.energyDepositions,
          chargeHistory: newChargeHistory,
          tasks: state.tasks.map(t =>
            t.id === taskId
              ? {
                  ...t,
                  currentErrorRate: errorRate,
                  status: newStatus,
                  statusHistory: newStatus !== t.status
                    ? [...t.statusHistory, { status: newStatus, time: new Date().toISOString(), note: statusNote }]
                    : t.statusHistory,
                }
              : t
          ),
          currentTask: state.currentTask.id === taskId
            ? {
                ...state.currentTask,
                currentErrorRate: errorRate,
                status: newStatus,
                statusHistory: newStatus !== state.currentTask.status
                  ? [...state.currentTask.statusHistory, { status: newStatus, time: new Date().toISOString(), note: statusNote }]
                  : state.currentTask.statusHistory,
              }
            : state.currentTask,
        });

        if (result.progress >= 100) {
          return false;
        }

        const anyExceeded = result.chargeCollection.some(c => c.exceeded);
        if (anyExceeded && Math.random() > 0.7) {
          const exceededNode = result.chargeCollection.find(c => c.exceeded)!;
          get().addAlert({
            taskId,
            taskName: state.currentTask.name,
            level: exceededNode.charge > exceededNode.threshold * 1.3 ? 'critical' : exceededNode.charge > exceededNode.threshold * 1.1 ? 'danger' : 'warning',
            message: `节点 ${exceededNode.nodeName} 电荷收集量超过阈值`,
            nodeId: exceededNode.nodeId,
            nodeName: exceededNode.nodeName,
            chargeCollected: exceededNode.charge,
            threshold: exceededNode.threshold,
            acknowledged: false,
          });
        }

        return true;
      },

      clearSimulationData: () => {
        set({
          currentSimulation: null,
          currentTracks: [],
          currentDepositions: [],
          chargeHistory: [],
          simulationStartTime: null,
        });
      },

      addAlert: (alert) => {
        const newAlert: Alert = {
          ...alert,
          id: generateId(),
          timestamp: new Date().toISOString(),
        };
        set(state => ({
          alerts: [newAlert, ...state.alerts],
        }));
      },

      acknowledgeAlert: (alertId, userId, userName) => {
        set(state => ({
          alerts: state.alerts.map(a =>
            a.id === alertId
              ? { ...a, acknowledged: true, acknowledgedBy: userId, acknowledgedByName: userName }
              : a
          ),
        }));
      },

      addHardeningIteration: (taskId, iteration) => {
        const newIteration: HardeningIteration = {
          ...iteration,
          id: generateId(),
          taskId,
          createdAt: new Date().toISOString(),
        };
        
        set(state => ({
          hardeningIterations: [...state.hardeningIterations, newIteration],
          tasks: state.tasks.map(t =>
            t.id === taskId
              ? {
                  ...t,
                  hardeningIterations: t.hardeningIterations + 1,
                  currentErrorRate: iteration.errorRateAfter,
                  updatedAt: new Date().toISOString(),
                }
              : t
          ),
          currentTask: state.currentTask?.id === taskId
            ? {
                ...state.currentTask,
                hardeningIterations: state.currentTask.hardeningIterations + 1,
                currentErrorRate: iteration.errorRateAfter,
                updatedAt: new Date().toISOString(),
              }
            : state.currentTask,
        }));
      },

      applyHardeningAndResimulate: async (taskId, measureCount) => {
        const state = get();
        if (!state.currentTask || !state.currentSimulation) return;

        const baseChargeCollection = state.currentSimulation.chargeCollection;
        const newChargeCollection = simulateHardeningEffect(baseChargeCollection, measureCount);
        const errorRateBefore = state.currentTask.currentErrorRate || state.currentTask.targetErrorRate * 2;
        const errorRateAfter = calculateErrorRate(newChargeCollection, state.currentTask.hardeningIterations + 1);

        const newTracks = generateParticleTracks(
          state.currentTask.radiationParams,
          state.currentTask.device.structure,
          50
        );
        const newDepositions = generateEnergyDepositions(newTracks, state.currentTask.device.structure);

        set(state => ({
          currentSimulation: {
            ...state.currentSimulation!,
            chargeCollection: newChargeCollection,
          },
          currentTracks: [...state.currentTracks, ...newTracks],
          currentDepositions: [...state.currentDepositions, ...newDepositions],
        }));

        await new Promise(resolve => setTimeout(resolve, 1500));
      },

      submitForApproval: (taskId) => {
        const task = get().tasks.find(t => t.id === taskId);
        if (!task) return;

        const level1Approval: Approval = {
          id: generateId(),
          taskId,
          level: 1,
          status: 'pending',
          approverId: '',
          approverName: '',
          approverRole: 'radiation_engineer',
          createdAt: new Date().toISOString(),
        };

        set(state => ({
          approvals: [level1Approval, ...state.approvals],
        }));
        
        get().updateTaskStatus(taskId, 'completed', '模拟完成，提交审批');
      },

      approveTask: (approvalId, approverId, approverName, comments) => {
        const now = new Date().toISOString();
        
        set(state => {
          const approval = state.approvals.find(a => a.id === approvalId);
          if (!approval) return state;

          const updatedApprovals = state.approvals.map(a =>
            a.id === approvalId
              ? { ...a, status: 'approved' as const, approverId, approverName, comments, reviewedAt: now }
              : a
          );

          if (approval.level === 1) {
            const level2Approval: Approval = {
              id: generateId(),
              taskId: approval.taskId,
              level: 2,
              status: 'pending',
              approverId: '',
              approverName: '',
              approverRole: 'chief_engineer',
              createdAt: now,
            };
            return {
              approvals: [level2Approval, ...updatedApprovals],
            };
          }

          if (approval.level === 2) {
            return {
              approvals: updatedApprovals,
              pushedToManufacturing: [...state.pushedToManufacturing, approval.taskId],
            };
          }

          return { approvals: updatedApprovals };
        });
      },

      rejectTask: (approvalId, approverId, approverName, comments) => {
        const now = new Date().toISOString();
        
        set(state => ({
          approvals: state.approvals.map(a =>
            a.id === approvalId
              ? { ...a, status: 'rejected' as const, approverId, approverName, comments, reviewedAt: now }
              : a
          ),
        }));
      },

      generateReport: (taskId) => {
        const report = generateMockReport(taskId);
        set({ currentReport: report });
      },

      pauseTask: (taskId, reason) => {
        set(state => ({
          tasks: state.tasks.map(t =>
            t.id === taskId
              ? { ...t, isPaused: true, pauseReason: reason, updatedAt: new Date().toISOString() }
              : t
          ),
          currentTask: state.currentTask?.id === taskId
            ? { ...state.currentTask, isPaused: true, pauseReason: reason, updatedAt: new Date().toISOString() }
            : state.currentTask,
        }));
      },

      resumeTask: (taskId) => {
        set(state => ({
          tasks: state.tasks.map(t =>
            t.id === taskId
              ? { ...t, isPaused: false, pauseReason: undefined, updatedAt: new Date().toISOString() }
              : t
          ),
          currentTask: state.currentTask?.id === taskId
            ? { ...state.currentTask, isPaused: false, pauseReason: undefined, updatedAt: new Date().toISOString() }
            : state.currentTask,
        }));
      },

      getTasksByStatus: (status) => {
        return get().tasks.filter(t => t.status === status);
      },

      getPendingApprovals: (level) => {
        return get().approvals.filter(a => a.level === level && a.status === 'pending');
      },

      getUnacknowledgedAlerts: () => {
        return get().alerts.filter(a => !a.acknowledged);
      },
    }),
    {
      name: 'task-storage',
      partialize: (state) => ({
        tasks: state.tasks,
        alerts: state.alerts,
        approvals: state.approvals,
        hardeningIterations: state.hardeningIterations,
      }),
    }
  )
);
