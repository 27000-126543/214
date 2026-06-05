import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ChevronRight,
  Shield,
  RefreshCw,
  CheckCircle2,
  Lightbulb,
  Play,
  TrendingDown,
  Sparkles,
  Activity,
  Zap,
} from 'lucide-react';
import ReactECharts from 'echarts-for-react';
import { useTaskStore } from '../../stores/useTaskStore';
import { useAuthStore } from '../../stores/useAuthStore';
import { HARDENING_MEASURE_LABELS, HardeningMeasureType } from '../../types';
import { calculateErrorRate, simulateHardeningEffect } from '../../utils/simulationEngine';

export const HardeningOptPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { 
    currentTask, 
    setCurrentTask, 
    hardeningIterations, 
    addHardeningIteration,
    currentSimulation,
    currentTracks,
    chargeHistory,
    applyHardeningAndResimulate,
  } = useTaskStore();
  const { currentUser } = useAuthStore();
  const [selectedMeasures, setSelectedMeasures] = useState<HardeningMeasureType[]>([]);
  const [applying, setApplying] = useState(false);
  const [simulationStep, setSimulationStep] = useState(0);
  const simulationRef = useRef<number | null>(null);

  useEffect(() => {
    if (id) {
      setCurrentTask(id);
    }
  }, [id, setCurrentTask]);

  useEffect(() => {
    return () => {
      if (simulationRef.current) {
        clearInterval(simulationRef.current);
      }
    };
  }, []);

  const measureTypes: HardeningMeasureType[] = ['guard_ring', 'isolation_trench', 'well_tap', 'substrate_contact', 'layout_spacing'];

  const toggleMeasure = (type: HardeningMeasureType) => {
    setSelectedMeasures(prev =>
      prev.includes(type) ? prev.filter(m => m !== type) : [...prev, type]
    );
  };

  const applyHardening = async () => {
    if (!currentTask || !currentUser || !currentSimulation) return;
    
    setApplying(true);
    setSimulationStep(1);

    try {
      const errorRateBefore = currentTask.currentErrorRate || currentTask.targetErrorRate * 2;

      setSimulationStep(2);
      await applyHardeningAndResimulate(currentTask.id, selectedMeasures.length);

      setSimulationStep(3);
      await new Promise(resolve => setTimeout(resolve, 1000));

      const newChargeCollection = simulateHardeningEffect(
        currentSimulation.chargeCollection,
        selectedMeasures.length
      );
      const errorRateAfter = calculateErrorRate(
        newChargeCollection,
        currentTask.hardeningIterations + 1
      );

      setSimulationStep(4);

      addHardeningIteration(currentTask.id, {
        iteration: hardeningIterations.length + 1,
        appliedMeasures: selectedMeasures.map(type => ({
          type,
          name: HARDENING_MEASURE_LABELS[type],
          parameters: { width: 0.5, depth: 1.2 },
        })),
        errorRateBefore,
        errorRateAfter,
        description: `应用加固措施：${selectedMeasures.map(m => HARDENING_MEASURE_LABELS[m]).join('、')}，重新模拟完成`,
      });

      setSimulationStep(5);
      await new Promise(resolve => setTimeout(resolve, 500));

      setSelectedMeasures([]);
      setSimulationStep(0);
      setApplying(false);
    } catch (error) {
      console.error('加固优化失败:', error);
      setApplying(false);
      setSimulationStep(0);
    }
  };

  const applyRecommendation = () => {
    setSelectedMeasures(['guard_ring', 'isolation_trench', 'well_tap']);
  };

  const simulationSteps = [
    { id: 1, label: '分析当前电荷分布' },
    { id: 2, label: '应用版图加固措施' },
    { id: 3, label: '重新运行蒙特卡洛模拟' },
    { id: 4, label: '计算新错误率' },
    { id: 5, label: '记录迭代结果' },
  ];

  const currentError = currentTask?.currentErrorRate || currentTask?.targetErrorRate * 2 || 1e-5;

  const convergenceChart = {
    tooltip: { trigger: 'axis' },
    grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
    xAxis: {
      type: 'category',
      data: ['初始', ...hardeningIterations.map(i => `第${i.iteration}轮`)],
      axisLine: { lineStyle: { color: '#334155' } },
      axisLabel: { color: '#94a3b8', fontSize: 10 },
    },
    yAxis: {
      type: 'log',
      name: '错误率',
      axisLine: { lineStyle: { color: '#334155' } },
      axisLabel: { color: '#94a3b8', fontSize: 10 },
      splitLine: { lineStyle: { color: '#1e293b' } },
    },
    series: [{
      type: 'line',
      smooth: true,
      symbol: 'circle',
      symbolSize: 10,
      lineStyle: { color: '#10b981', width: 3 },
      itemStyle: { color: '#10b981' },
      areaStyle: {
        color: {
          type: 'linear',
          x: 0, y: 0, x2: 0, y2: 1,
          colorStops: [
            { offset: 0, color: 'rgba(16, 185, 129, 0.3)' },
            { offset: 1, color: 'rgba(16, 185, 129, 0)' },
          ],
        },
      },
      markLine: {
        data: [{ yAxis: currentTask?.targetErrorRate, name: '目标值', lineStyle: { color: '#f59e0b', type: 'dashed' } }],
        label: { formatter: '目标值' },
      },
      data: [
        currentTask ? currentTask.targetErrorRate * 2 : 1e-5,
        ...hardeningIterations.map(i => i.errorRateAfter),
      ],
    }],
  };

  const chargeComparisonChart = {
    tooltip: { trigger: 'axis' },
    legend: { data: ['加固前', '加固后'], textStyle: { color: '#94a3b8' }, top: 0 },
    grid: { left: '3%', right: '4%', bottom: '3%', top: '15%', containLabel: true },
    xAxis: {
      type: 'category',
      data: currentSimulation?.chargeCollection.map(c => c.nodeName) || [],
      axisLine: { lineStyle: { color: '#334155' } },
      axisLabel: { color: '#94a3b8', fontSize: 10, rotate: 30 },
    },
    yAxis: {
      type: 'value',
      name: '电荷收集 (fC)',
      axisLine: { lineStyle: { color: '#334155' } },
      axisLabel: { color: '#94a3b8', fontSize: 10 },
      splitLine: { lineStyle: { color: '#1e293b' } },
    },
    series: [
      {
        name: '加固前',
        type: 'bar',
        data: currentSimulation?.chargeCollection.map(c => c.charge) || [],
        itemStyle: { color: '#ef4444' },
      },
      {
        name: '加固后',
        type: 'bar',
        data: currentSimulation ? 
          simulateHardeningEffect(currentSimulation.chargeCollection, selectedMeasures.length || hardeningIterations.length).map(c => c.charge) : [],
        itemStyle: { color: '#22c55e' },
      },
    ],
  };

  const realtimeChargeChart = {
    tooltip: { trigger: 'axis' },
    legend: { 
      data: chargeHistory.length > 0 ? chargeHistory[0].charges.map(c => c.nodeName) : [], 
      textStyle: { color: '#94a3b8', fontSize: 10 },
      top: 0,
      type: 'scroll',
    },
    grid: { left: '3%', right: '4%', bottom: '3%', top: '20%', containLabel: true },
    xAxis: {
      type: 'category',
      data: chargeHistory.map(h => new Date(h.timestamp).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })),
      axisLine: { lineStyle: { color: '#334155' } },
      axisLabel: { color: '#94a3b8', fontSize: 9 },
    },
    yAxis: {
      type: 'value',
      name: '电荷 (fC)',
      axisLine: { lineStyle: { color: '#334155' } },
      axisLabel: { color: '#94a3b8', fontSize: 10 },
      splitLine: { lineStyle: { color: '#1e293b' } },
    },
    series: chargeHistory.length > 0 ? chargeHistory[0].charges.map((node, idx) => ({
      name: node.nodeName,
      type: 'line',
      smooth: true,
      symbol: 'none',
      lineStyle: { width: 2 },
      data: chargeHistory.map(h => h.charges[idx]?.charge || 0),
    })) : [],
  };

  if (!currentTask) {
    return <div className="text-gray-400 text-center py-12">加载中...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate(`/tasks/${id}`)}
          className="p-2 hover:bg-slate-700 rounded-lg transition-colors"
        >
          <ChevronRight className="w-5 h-5 rotate-180" />
        </button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-white">加固优化 - {currentTask.name}</h1>
          <p className="text-gray-400">
            当前错误率: <span className="text-red-400 font-mono">
              {currentError.toExponential(2)}
            </span>
            {' / '}
            目标: <span className="text-green-400 font-mono">
              {currentTask.targetErrorRate.toExponential(2)}
            </span>
            {' · '}
            已完成迭代: <span className="text-cyan-400 font-medium">{hardeningIterations.length}</span> 轮
          </p>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 bg-slate-800/50 rounded-lg border border-slate-700">
          <Zap className={`w-5 h-5 ${currentError <= currentTask.targetErrorRate ? 'text-green-400' : 'text-yellow-400'}`} />
          <span className={`text-sm font-medium ${currentError <= currentTask.targetErrorRate ? 'text-green-400' : 'text-yellow-400'}`}>
            {currentError <= currentTask.targetErrorRate ? '已达标' : '优化中'}
          </span>
        </div>
      </div>

      {applying && (
        <div className="bg-gradient-to-r from-blue-500/10 to-cyan-500/10 rounded-xl p-6 border border-blue-500/30">
          <div className="flex items-center gap-3 mb-4">
            <RefreshCw className="w-6 h-6 text-blue-400 animate-spin" />
            <div>
              <h3 className="text-lg font-semibold text-white">加固优化进行中...</h3>
              <p className="text-sm text-gray-400">正在执行加固措施并重新运行模拟</p>
            </div>
          </div>
          <div className="space-y-3">
            {simulationSteps.map((step, index) => (
              <div key={step.id} className="flex items-center gap-3">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-all ${
                  simulationStep > step.id 
                    ? 'bg-green-500 text-white' 
                    : simulationStep === step.id 
                    ? 'bg-blue-500 text-white animate-pulse' 
                    : 'bg-slate-700 text-gray-500'
                }`}>
                  {simulationStep > step.id ? <CheckCircle2 className="w-5 h-5" /> : step.id}
                </div>
                <span className={`text-sm ${
                  simulationStep >= step.id ? 'text-white' : 'text-gray-500'
                }`}>
                  {step.label}
                </span>
              </div>
            ))}
          </div>
          <div className="mt-4 h-2 bg-slate-700 rounded-full overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-blue-500 to-cyan-400 transition-all duration-500"
              style={{ width: `${(simulationStep / simulationSteps.length) * 100}%` }}
            />
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-slate-800/50 rounded-xl p-6 border border-slate-700">
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <TrendingDown className="w-5 h-5 text-green-400" />
              错误率收敛趋势
            </h3>
            <ReactECharts option={convergenceChart} style={{ height: '300px' }} theme="dark" />
          </div>

          {currentSimulation && (
            <div className="bg-slate-800/50 rounded-xl p-6 border border-slate-700">
              <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <Activity className="w-5 h-5 text-cyan-400" />
                加固前后电荷收集对比
              </h3>
              <ReactECharts option={chargeComparisonChart} style={{ height: '300px' }} theme="dark" />
            </div>
          )}

          {chargeHistory.length > 0 && (
            <div className="bg-slate-800/50 rounded-xl p-6 border border-slate-700">
              <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <Activity className="w-5 h-5 text-purple-400" />
                实时电荷收集监控
              </h3>
              <ReactECharts option={realtimeChargeChart} style={{ height: '300px' }} theme="dark" />
            </div>
          )}

          <div className="bg-slate-800/50 rounded-xl p-6 border border-slate-700">
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <RefreshCw className="w-5 h-5 text-blue-400" />
              迭代记录
            </h3>
            <div className="space-y-4">
              {hardeningIterations.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  暂无加固迭代记录，选择右侧加固措施开始优化
                </div>
              ) : (
                hardeningIterations.map((iter) => (
                  <div key={iter.id} className="p-4 bg-slate-700/30 rounded-lg border-l-4 border-green-500">
                    <div className="flex items-center justify-between mb-3">
                      <span className="font-medium text-white">第 {iter.iteration} 轮加固</span>
                      <span className="text-xs text-gray-400">
                        {new Date(iter.createdAt).toLocaleString('zh-CN')}
                      </span>
                    </div>
                    <p className="text-sm text-gray-300 mb-2">{iter.description}</p>
                    <div className="flex flex-wrap items-center gap-4 text-sm">
                      <span className="text-gray-400">
                        错误率: <span className="text-red-400 font-mono">{iter.errorRateBefore.toExponential(2)}</span>
                        {' → '}
                        <span className="text-green-400 font-mono">{iter.errorRateAfter.toExponential(2)}</span>
                      </span>
                      <span className="px-2 py-1 bg-green-500/20 text-green-400 rounded text-xs font-medium">
                        ↓ {(((iter.errorRateBefore - iter.errorRateAfter) / iter.errorRateBefore) * 100).toFixed(1)}%
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2 mt-3">
                      {iter.appliedMeasures.map((m, i) => (
                        <span key={i} className="px-2 py-1 bg-blue-500/20 text-blue-400 text-xs rounded">
                          {m.name}
                        </span>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          {!currentSimulation && (
            <div className="bg-yellow-500/10 rounded-xl p-6 border border-yellow-500/30">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-yellow-500/20 rounded-lg flex items-center justify-center">
                  <Activity className="w-5 h-5 text-yellow-400" />
                </div>
                <div>
                  <p className="font-medium text-white">尚无模拟数据</p>
                  <p className="text-sm text-gray-400">
                    请先在任务详情页运行模拟
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="bg-slate-800/50 rounded-xl p-6 border border-slate-700">
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <Activity className="w-5 h-5 text-cyan-400" />
              优化统计
            </h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-gray-400">总迭代次数</span>
                <span className="text-2xl font-bold text-white">{hardeningIterations.length}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-400">累计错误率下降</span>
                <span className="text-xl font-bold text-green-400">
                  {hardeningIterations.length > 0 
                    ? `${(((currentTask.targetErrorRate * 2 - currentError) / (currentTask.targetErrorRate * 2)) * 100).toFixed(1)}%`
                    : '0%'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-400">目标达成</span>
                <span className={`text-xl font-bold ${currentError <= currentTask.targetErrorRate ? 'text-green-400' : 'text-yellow-400'}`}>
                  {currentError <= currentTask.targetErrorRate ? '已达成' : '未达成'}
                </span>
              </div>
              {currentSimulation && (
                <div className="flex items-center justify-between">
                  <span className="text-gray-400">模拟粒子数</span>
                  <span className="text-lg font-mono text-cyan-400">
                    {(currentSimulation.monteCarloStats.processedParticles / 1e6).toFixed(1)}M
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="bg-gradient-to-br from-purple-500/10 to-pink-500/10 rounded-xl p-6 border border-purple-500/30">
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-purple-400" />
              智能推荐
            </h3>
            <p className="text-sm text-gray-300 mb-4">
              基于历史模拟数据分析，为您的器件推荐以下最优加固组合：
            </p>
            <div className="space-y-2 mb-4">
              {['保护环', '隔离沟槽', '阱接触优化'].map((item, i) => (
                <div key={i} className="flex items-center gap-2 text-sm text-white">
                  <CheckCircle2 className="w-4 h-4 text-green-400" />
                  {item}
                </div>
              ))}
            </div>
            <p className="text-xs text-gray-400 mb-4">
              预计可降低错误率 <span className="text-green-400 font-bold">75%</span> 以上
            </p>
            <button
              onClick={applyRecommendation}
              disabled={applying}
              className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-500 text-white rounded-lg hover:from-purple-500 hover:to-pink-400 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Lightbulb className="w-4 h-4" />
              应用推荐方案
            </button>
          </div>

          <div className="bg-slate-800/50 rounded-xl p-6 border border-slate-700">
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <Shield className="w-5 h-5 text-cyan-400" />
              选择加固措施
            </h3>
            <div className="space-y-2 mb-6">
              {measureTypes.map((type) => (
                <button
                  key={type}
                  onClick={() => toggleMeasure(type)}
                  disabled={applying}
                  className={`w-full flex items-center justify-between p-3 rounded-lg border transition-all ${
                    selectedMeasures.includes(type)
                      ? 'border-blue-500 bg-blue-500/10'
                      : 'border-slate-600 bg-slate-700/30 hover:border-slate-500'
                  } disabled:opacity-50 disabled:cursor-not-allowed`}
                >
                  <span className={`font-medium ${selectedMeasures.includes(type) ? 'text-white' : 'text-gray-300'}`}>
                    {HARDENING_MEASURE_LABELS[type]}
                  </span>
                  {selectedMeasures.includes(type) && (
                    <CheckCircle2 className="w-5 h-5 text-blue-400" />
                  )}
                </button>
              ))}
            </div>
            <button
              onClick={applyHardening}
              disabled={selectedMeasures.length === 0 || applying || !currentSimulation}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-gradient-to-r from-green-600 to-emerald-500 text-white rounded-lg hover:from-green-500 hover:to-emerald-400 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {applying ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  应用中...
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" />
                  应用并重新模拟
                </>
              )}
            </button>
            {!currentSimulation && (
              <p className="text-xs text-yellow-400 mt-2 text-center">
                请先运行模拟后再进行加固优化
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
