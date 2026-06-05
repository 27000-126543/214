import React, { useEffect, useState, useMemo, useRef } from 'react';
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
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import ReactECharts from 'echarts-for-react';
import { useTaskStore } from '../../stores/useTaskStore';
import { useAuthStore } from '../../stores/useAuthStore';
import { StatusBadge } from '../../components/StatusBadge';
import { ProgressRing } from '../../components/ProgressRing';
import { Timeline } from '../../components/Timeline';
import { PARTICLE_TYPE_LABELS, TASK_STATUS_LABELS } from '../../types';

export const TaskDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    currentTask,
    currentSimulation,
    hardeningIterations,
    chargeHistory,
    setCurrentTask,
    startSimulation,
    runSimulationStep,
    addAlert,
    submitForApproval,
  } = useTaskStore();
  const { currentUser } = useAuthStore();
  const [simulating, setSimulating] = useState(false);
  const simulationTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (id) {
      setCurrentTask(id);
    }
  }, [id, setCurrentTask]);

  useEffect(() => {
    if (simulating && currentTask && currentSimulation) {
      simulationTimerRef.current = window.setInterval(() => {
        const shouldContinue = runSimulationStep(currentTask.id);
        if (!shouldContinue) {
          setSimulating(false);
          if (simulationTimerRef.current) {
            clearInterval(simulationTimerRef.current);
          }
        }
      }, 800);

      return () => {
        if (simulationTimerRef.current) {
          clearInterval(simulationTimerRef.current);
        }
      };
    }
  }, [simulating, currentTask, currentSimulation, runSimulationStep]);

  const handleStartSimulation = () => {
    if (currentTask) {
      startSimulation(currentTask.id);
      setTimeout(() => setSimulating(true), 1600);
    }
  };

  const handlePauseSimulation = () => {
    setSimulating(false);
    if (simulationTimerRef.current) {
      clearInterval(simulationTimerRef.current);
    }
  };

  const handleResumeSimulation = () => {
    setSimulating(true);
  };

  const handleSubmitApproval = () => {
    if (currentTask) {
      submitForApproval(currentTask.id);
    }
  };

  const chargeHistoryChart = useMemo(() => {
    const timestamps = chargeHistory.map(h => 
      new Date(h.timestamp).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    );
    
    const series = chargeHistory.length > 0 && chargeHistory[0].charges
      ? chargeHistory[0].charges.map((charge, nodeIndex) => ({
          name: charge.nodeName,
          type: 'line',
          smooth: true,
          symbol: 'circle',
          symbolSize: 4,
          lineStyle: { width: 2 },
          data: chargeHistory.map(h => h.charges[nodeIndex]?.charge || 0),
        }))
      : [];

    return {
      tooltip: { trigger: 'axis' },
      legend: {
        data: series.map(s => s.name),
        textStyle: { color: '#94a3b8', fontSize: 10 },
        top: 0,
      },
      grid: { left: '3%', right: '4%', bottom: '3%', top: '15%', containLabel: true },
      xAxis: {
        type: 'category',
        data: timestamps,
        axisLine: { lineStyle: { color: '#334155' } },
        axisLabel: { color: '#94a3b8', fontSize: 9, rotate: 30 },
      },
      yAxis: {
        type: 'value',
        name: '电荷 (fC)',
        axisLine: { lineStyle: { color: '#334155' } },
        axisLabel: { color: '#94a3b8', fontSize: 10 },
        splitLine: { lineStyle: { color: '#1e293b' } },
      },
      series: [
        ...series,
        {
          name: '阈值',
          type: 'line',
          lineStyle: { color: '#f59e0b', type: 'dashed', width: 1 },
          symbol: 'none',
          data: chargeHistory.map(() => 0.15),
        },
      ],
    };
  }, [chargeHistory]);

  const chargeBarChart = useMemo(() => {
    const charges = currentSimulation?.chargeCollection || [];
    return {
      tooltip: { trigger: 'axis' },
      grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
      xAxis: {
        type: 'category',
        data: charges.map(c => c.nodeName),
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
          data: charges.map(c => c.charge),
          itemStyle: {
            color: (params: any) => {
              const exceeded = charges[params.dataIndex]?.exceeded;
              return exceeded ? '#ef4444' : '#3b82f6';
            },
            borderRadius: [4, 4, 0, 0],
          },
          markLine: {
            data: [{ yAxis: 0.15, name: '阈值', lineStyle: { color: '#f59e0b', type: 'dashed' } }],
            label: { formatter: '阈值', color: '#f59e0b' },
          },
        },
      ],
    };
  }, [currentSimulation?.chargeCollection]);

  const statusFlow = [
    { status: 'pending', label: '待提交' },
    { status: 'model_verification', label: '模型校验' },
    { status: 'transport_simulation', label: '输运模拟' },
    { status: 'deposition_analysis', label: '沉积分析' },
    { status: 'error_evaluation', label: '错误率评估' },
    { status: 'hardening_iteration', label: '加固迭代' },
    { status: 'completed', label: '完成' },
  ];

  const currentStatusIndex = currentTask 
    ? statusFlow.findIndex(s => s.status === currentTask.status)
    : -1;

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
          <div className="flex items-center gap-3 flex-wrap">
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
        <div className="flex items-center gap-2 flex-wrap">
          {currentTask.status === 'pending' && (
            <button
              onClick={handleStartSimulation}
              disabled={simulating}
              className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-green-600 to-emerald-500 text-white rounded-lg hover:from-green-500 hover:to-emerald-400 transition-all disabled:opacity-50 shadow-lg shadow-green-600/30"
            >
              <Play className="w-4 h-4" />
              开始模拟
            </button>
          )}
          {currentTask.status !== 'pending' && currentTask.status !== 'completed' && currentTask.status !== 'exception' && (
            <>
              {!simulating ? (
                <button
                  onClick={handleResumeSimulation}
                  className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-600 to-cyan-500 text-white rounded-lg hover:from-blue-500 hover:to-cyan-400 transition-all shadow-lg shadow-blue-600/30"
                >
                  <Play className="w-4 h-4" />
                  继续模拟
                </button>
              ) : (
                <button
                  onClick={handlePauseSimulation}
                  className="flex items-center gap-2 px-4 py-2 bg-slate-700 text-white rounded-lg hover:bg-slate-600 transition-colors"
                >
                  <Pause className="w-4 h-4" />
                  暂停
                </button>
              )}
            </>
          )}
          {currentTask.status === 'completed' && !currentTask.isPaused && (
            <button
              onClick={handleSubmitApproval}
              className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-500 text-white rounded-lg hover:from-purple-500 hover:to-pink-400 transition-all shadow-lg shadow-purple-600/30"
            >
              <CheckCircle2 className="w-4 h-4" />
              提交审批
            </button>
          )}
        </div>
      </div>

      <div className="bg-slate-800/50 rounded-xl p-6 border border-slate-700">
        <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <RefreshCw className={`w-5 h-5 text-cyan-400 ${simulating ? 'animate-spin' : ''}`} />
          任务状态流转
        </h3>
        <div className="flex items-center justify-between overflow-x-auto pb-2">
          {statusFlow.map((step, index) => {
            const isActive = index === currentStatusIndex;
            const isCompleted = index < currentStatusIndex;
            
            return (
              <React.Fragment key={step.status}>
                <div className="flex flex-col items-center min-w-[100px]">
                  <div
                    className={`w-12 h-12 rounded-full flex items-center justify-center transition-all duration-500 ${
                      isCompleted
                        ? 'bg-green-500 text-white shadow-lg shadow-green-500/30'
                        : isActive
                        ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/50 animate-pulse'
                        : 'bg-slate-700 text-gray-500'
                    }`}
                  >
                    {isCompleted ? (
                      <CheckCircle2 className="w-6 h-6" />
                    ) : isActive ? (
                      <Cpu className="w-6 h-6" />
                    ) : (
                      <XCircle className="w-6 h-6" />
                    )}
                  </div>
                  <span
                    className={`text-xs mt-2 text-center ${
                      isActive ? 'text-blue-400 font-medium' : isCompleted ? 'text-green-400' : 'text-gray-500'
                    }`}
                  >
                    {step.label}
                  </span>
                </div>
                {index < statusFlow.length - 1 && (
                  <div
                    className={`flex-1 h-1 mx-2 min-w-[30px] rounded transition-all duration-500 ${
                      isCompleted ? 'bg-green-500' : 'bg-slate-700'
                    }`}
                  />
                )}
              </React.Fragment>
            );
          })}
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
            <div className="flex items-center gap-8 flex-wrap">
              <ProgressRing
                progress={currentSimulation?.progress || 0}
                size={150}
                strokeWidth={10}
                color="#1976D2"
                label="模拟进度"
              />
              <div className="flex-1 space-y-4 min-w-[200px]">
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
                      {Math.max(0, Math.round((currentSimulation?.monteCarloStats.estimatedTimeRemaining || 0) * (1 - (currentSimulation?.progress || 0) / 100) / 60))} 分钟
                    </span>
                  </div>
                </div>
                <div className="h-3 bg-slate-700 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-blue-500 via-cyan-500 to-green-500 transition-all duration-500 animate-pulse"
                    style={{ width: `${currentSimulation?.progress || 0}%` }}
                  />
                </div>
                <div className="text-center text-sm text-gray-400">
                  {(currentSimulation?.progress || 0).toFixed(1)}% 完成
                </div>
              </div>
            </div>
          </div>

          <div className="bg-slate-800/50 rounded-xl p-6 border border-slate-700">
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-orange-400" />
              电荷收集实时监控
            </h3>
            {chargeHistory.length > 0 ? (
              <ReactECharts option={chargeHistoryChart} style={{ height: '300px' }} theme="dark" />
            ) : (
              <div className="h-[300px] flex items-center justify-center text-gray-500">
                <div className="text-center">
                  <Cpu className="w-12 h-12 mx-auto mb-3 opacity-30" />
                  <p>开始模拟后将显示实时电荷收集数据</p>
                </div>
              </div>
            )}
          </div>

          <div className="bg-slate-800/50 rounded-xl p-6 border border-slate-700">
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-cyan-400" />
              当前节点电荷分布
            </h3>
            <ReactECharts option={chargeBarChart} style={{ height: '250px' }} theme="dark" />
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
                <span className="text-gray-400">粒子类型</span>
                <span className="text-white">{PARTICLE_TYPE_LABELS[currentTask.radiationParams.particleType]}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">能量范围</span>
                <span className="text-white">
                  {Math.min(...currentTask.radiationParams.energySpectrum.map(e => e.energy))} - 
                  {Math.max(...currentTask.radiationParams.energySpectrum.map(e => e.energy))} MeV
                </span>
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
              {currentTask.currentErrorRate !== undefined && (
                <div className="flex justify-between">
                  <span className="text-gray-400">当前错误率</span>
                  <span
                    className={`font-mono font-bold ${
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
                      <span className="text-xs text-green-400 font-bold">
                        ↓ {(((iter.errorRateBefore - iter.errorRateAfter) / iter.errorRateBefore) * 100).toFixed(1)}%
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
