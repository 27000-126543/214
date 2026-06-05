import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  Play,
  Pause,
  RefreshCw,
  ChevronRight,
  BarChart3,
  Shield,
  FileText,
  Clock,
  Cpu,
  Zap,
  AlertTriangle,
} from 'lucide-react';
import ReactECharts from 'echarts-for-react';
import { useTaskStore } from '../../stores/useTaskStore';
import { useAuthStore } from '../../stores/useAuthStore';
import { StatusBadge } from '../../components/StatusBadge';
import { ProgressRing } from '../../components/ProgressRing';
import { Timeline } from '../../components/Timeline';
import { PARTICLE_TYPE_LABELS } from '../../types';

export const TaskDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    currentTask,
    currentSimulation,
    hardeningIterations,
    setCurrentTask,
    startSimulation,
    updateSimulationProgress,
    addAlert,
  } = useTaskStore();
  const { currentUser } = useAuthStore();
  const [simulating, setSimulating] = useState(false);

  useEffect(() => {
    if (id) {
      setCurrentTask(id);
    }
  }, [id, setCurrentTask]);

  useEffect(() => {
    if (simulating && currentSimulation && currentSimulation.progress < 100) {
      const timer = setInterval(() => {
        if (currentSimulation) {
          const newProgress = Math.min(currentSimulation.progress + Math.random() * 3, 100);
          updateSimulationProgress(currentTask!.id, newProgress);

          if (Math.random() > 0.9) {
            addAlert({
              taskId: currentTask!.id,
              taskName: currentTask!.name,
              level: Math.random() > 0.7 ? 'critical' : Math.random() > 0.5 ? 'danger' : 'warning',
              message: '敏感节点电荷收集量接近阈值',
              nodeId: 'n1',
              nodeName: '存储单元A1',
              chargeCollected: 0.16 + Math.random() * 0.05,
              threshold: 0.15,
              acknowledged: false,
            });
          }

          if (newProgress >= 100) {
            setSimulating(false);
            clearInterval(timer);
          }
        }
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [simulating, currentSimulation, currentTask, updateSimulationProgress, addAlert]);

  const handleStartSimulation = () => {
    if (currentTask) {
      startSimulation(currentTask.id);
      setSimulating(true);
    }
  };

  const chargeChart = {
    tooltip: { trigger: 'axis' },
    grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
    xAxis: {
      type: 'category',
      data: currentSimulation?.chargeCollection.map(c => c.nodeName) || [],
      axisLine: { lineStyle: { color: '#334155' } },
      axisLabel: { color: '#94a3b8', fontSize: 10 },
    },
    yAxis: {
      type: 'value',
      name: '电荷 (fC)',
      axisLine: { lineStyle: { color: '#334155' } },
      axisLabel: { color: '#94a3b8', fontSize: 10 },
      splitLine: { lineStyle: { color: '#1e293b' } },
    },
    series: [
      {
        name: '收集电荷',
        type: 'bar',
        data: currentSimulation?.chargeCollection.map(c => c.charge) || [],
        itemStyle: {
          color: (params: any) => {
            const exceeded = currentSimulation?.chargeCollection[params.dataIndex]?.exceeded;
            return exceeded ? '#ef4444' : '#3b82f6';
          },
        },
        markLine: {
          data: [{ yAxis: 0.15, name: '阈值', lineStyle: { color: '#f59e0b', type: 'dashed' } }],
        },
      },
    ],
  };

  const tabs = [
    { id: 'monitor', label: '模拟监控', icon: Cpu },
    { id: 'results', label: '结果分析', icon: BarChart3, path: `/tasks/${id}/results` },
    { id: 'hardening', label: '加固优化', icon: Shield, path: `/tasks/${id}/hardening` },
    { id: 'report', label: '报告', icon: FileText },
  ];

  if (!currentTask) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-400">加载中...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate('/tasks')}
          className="p-2 hover:bg-slate-700 rounded-lg transition-colors"
        >
          <ChevronRight className="w-5 h-5 rotate-180" />
        </button>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-white">{currentTask.name}</h1>
            <StatusBadge status={currentTask.status} />
            {currentTask.isPaused && (
              <span className="text-xs px-2 py-1 bg-orange-500/20 text-orange-400 rounded-full">
                已暂停
              </span>
            )}
          </div>
          <p className="text-gray-400 mt-1">
            {currentTask.device.name} · {PARTICLE_TYPE_LABELS[currentTask.radiationParams.particleType]}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {currentTask.status === 'pending' && (
            <button
              onClick={handleStartSimulation}
              disabled={simulating}
              className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-green-600 to-emerald-500 text-white rounded-lg hover:from-green-500 hover:to-emerald-400 transition-all disabled:opacity-50"
            >
              <Play className="w-4 h-4" />
              开始模拟
            </button>
          )}
          {currentTask.status === 'transport_simulation' && !simulating && (
            <button
              onClick={handleStartSimulation}
              className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-600 to-cyan-500 text-white rounded-lg hover:from-blue-500 hover:to-cyan-400 transition-all"
            >
              <RefreshCw className="w-4 h-4" />
              继续模拟
            </button>
          )}
          {simulating && (
            <button
              onClick={() => setSimulating(false)}
              className="flex items-center gap-2 px-4 py-2 bg-slate-700 text-white rounded-lg hover:bg-slate-600 transition-colors"
            >
              <Pause className="w-4 h-4" />
              暂停
            </button>
          )}
        </div>
      </div>

      <div className="flex gap-2 border-b border-slate-700">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = tab.id === 'monitor';
          return (
            <React.Fragment key={tab.id}>
              {tab.path ? (
                <Link
                  to={tab.path}
                  className={`flex items-center gap-2 px-4 py-3 border-b-2 transition-colors ${
                    isActive
                      ? 'border-blue-500 text-blue-400'
                      : 'border-transparent text-gray-400 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {tab.label}
                </Link>
              ) : (
                <button
                  className={`flex items-center gap-2 px-4 py-3 border-b-2 transition-colors ${
                    isActive
                      ? 'border-blue-500 text-blue-400'
                      : 'border-transparent text-gray-400 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {tab.label}
                </button>
              )}
            </React.Fragment>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-slate-800/50 rounded-xl p-6 border border-slate-700">
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <Zap className="w-5 h-5 text-yellow-400" />
              模拟进度
            </h3>
            <div className="flex items-center gap-8">
              <ProgressRing
                progress={currentSimulation?.progress || 0}
                size={150}
                strokeWidth={10}
                color="#1976D2"
                label="模拟进度"
              />
              <div className="flex-1 space-y-4">
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-400">总粒子数</span>
                    <span className="text-white font-mono">
                      {currentSimulation?.monteCarloStats.totalParticles.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-400">已处理</span>
                    <span className="text-white font-mono">
                      {currentSimulation?.monteCarloStats.processedParticles.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-400">预计剩余时间</span>
                    <span className="text-cyan-400 font-mono">
                      {Math.round((currentSimulation?.monteCarloStats.estimatedTimeRemaining || 0) / 60)} 分钟
                    </span>
                  </div>
                </div>
                <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-blue-500 to-cyan-400 transition-all duration-500"
                    style={{ width: `${currentSimulation?.progress || 0}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="bg-slate-800/50 rounded-xl p-6 border border-slate-700">
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-orange-400" />
              敏感节点电荷收集监控
            </h3>
            <ReactECharts option={chargeChart} style={{ height: '250px' }} theme="dark" />
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-slate-800/50 rounded-xl p-6 border border-slate-700">
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <Clock className="w-5 h-5 text-blue-400" />
              状态时间线
            </h3>
            <Timeline items={currentTask.statusHistory} />
          </div>

          <div className="bg-slate-800/50 rounded-xl p-6 border border-slate-700">
            <h3 className="text-lg font-semibold text-white mb-4">任务信息</h3>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-400">器件类型</span>
                <span className="text-white">{currentTask.device.type}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">工艺节点</span>
                <span className="text-white">{currentTask.device.processNode}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">结构层数</span>
                <span className="text-white">{currentTask.device.structure.layers.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">敏感节点</span>
                <span className="text-white">{currentTask.device.structure.sensitiveNodes.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">目标错误率</span>
                <span className="text-cyan-400 font-mono">
                  {currentTask.targetErrorRate.toExponential(2)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">加固迭代次数</span>
                <span className="text-white">{currentTask.hardeningIterations}</span>
              </div>
              {currentTask.currentErrorRate && (
                <div className="flex justify-between">
                  <span className="text-gray-400">当前错误率</span>
                  <span
                    className={`font-mono ${
                      currentTask.currentErrorRate > currentTask.targetErrorRate
                        ? 'text-red-400'
                        : 'text-green-400'
                    }`}
                  >
                    {currentTask.currentErrorRate.toExponential(2)}
                  </span>
                </div>
              )}
            </div>
          </div>

          {hardeningIterations.length > 0 && (
            <div className="bg-slate-800/50 rounded-xl p-6 border border-slate-700">
              <h3 className="text-lg font-semibold text-white mb-4">加固迭代记录</h3>
              <div className="space-y-3">
                {hardeningIterations.slice(0, 3).map((iter) => (
                  <div key={iter.id} className="p-3 bg-slate-700/30 rounded-lg">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-medium text-white">第 {iter.iteration} 轮</span>
                      <span className="text-xs text-green-400">
                        - {(((iter.errorRateBefore - iter.errorRateAfter) / iter.errorRateBefore) * 100).toFixed(1)}%
                      </span>
                    </div>
                    <p className="text-xs text-gray-400">{iter.description}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
