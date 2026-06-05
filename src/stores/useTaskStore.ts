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
  
  initMockData: () => void;
  setCurrentTask: (taskId: string) => void;
  createTask: (name: string, deviceId: string, radiationParams: RadiationParams, targetErrorRate: number, createdBy: string, createdByName: string) => Task;
  updateTaskStatus: (taskId: string, status: TaskStatus, note?: string) => void;
  startSimulation: (taskId: string) => void;
  updateSimulationProgress: (taskId: string, progress: number) => void;
  addAlert: (alert: Omit<Alert, 'id' | 'timestamp'>) => void;
  acknowledgeAlert: (alertId: string, userId: string, userName: string) => void;
  addHardeningIteration: (taskId: string, iteration: Omit<HardeningIteration, 'id' | 'taskId' | 'createdAt'>) => void;
  submitForApproval: (taskId: string) => void;
  approveTask: (approvalId: string, comments?: string) => void;
  rejectTask: (approvalId: string, comments: string) => void;
  generateReport: (taskId: string) => void;
  pauseTask: (taskId: string, reason: string) => void;
  resumeTask: (taskId: string) => void;
  getTasksByStatus: (status: TaskStatus) => Task[];
  getPendingApprovals: (level: 1 | 2) => Approval[];
  getUnacknowledgedAlerts: () => Alert[];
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
        set({ currentSimulation: simulation });
        get().updateTaskStatus(taskId, 'transport_simulation', '开始蒙特卡洛输运模拟');
      },

      updateSimulationProgress: (taskId, progress) => {
        set(state => ({
          currentSimulation: state.currentSimulation?.taskId === taskId
            ? {
                ...state.currentSimulation,
                progress,
                monteCarloStats: {
                  ...state.currentSimulation.monteCarloStats,
                  processedParticles: Math.floor(state.currentSimulation.monteCarloStats.totalParticles * progress / 100),
                },
              }
            : state.currentSimulation,
        }));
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

      approveTask: (approvalId, comments) => {
        const now = new Date().toISOString();
        
        set(state => {
          const approval = state.approvals.find(a => a.id === approvalId);
          if (!approval) return state;

          const updatedApprovals = state.approvals.map(a =>
            a.id === approvalId
              ? { ...a, status: 'approved' as const, comments, reviewedAt: now }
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

          return { approvals: updatedApprovals };
        });
      },

      rejectTask: (approvalId, comments) => {
        const now = new Date().toISOString();
        
        set(state => ({
          approvals: state.approvals.map(a =>
            a.id === approvalId
              ? { ...a, status: 'rejected' as const, comments, reviewedAt: now }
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
