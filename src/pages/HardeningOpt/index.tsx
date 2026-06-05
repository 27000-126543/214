import React, { useEffect, useState } from 'react';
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
} from 'lucide-react';
import ReactECharts from 'echarts-for-react';
import { useTaskStore } from '../../stores/useTaskStore';
import { useAuthStore } from '../../stores/useAuthStore';
import { HARDENING_MEASURE_LABELS, HardeningMeasureType } from '../../types';

export const HardeningOptPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { currentTask, setCurrentTask, hardeningIterations, addHardeningIteration } = useTaskStore();
  const { currentUser } = useAuthStore();
  const [selectedMeasures, setSelectedMeasures] = useState<HardeningMeasureType[]>([]);
  const [applying, setApplying] = useState(false);

  useEffect(() => {
    if (id) {
      setCurrentTask(id);
    }
  }, [id, setCurrentTask]);

  const measureTypes: HardeningMeasureType[] = ['guard_ring', 'isolation_trench', 'well_tap', 'substrate_contact', 'layout_spacing'];

  const toggleMeasure = (type: HardeningMeasureType) => {
    setSelectedMeasures(prev =>
      prev.includes(type) ? prev.filter(m => m !== type) : [...prev, type]
    );
  };

  const applyHardening = () => {
    if (!currentTask || !currentUser) return;
    
    setApplying(true);
    
    setTimeout(() => {
      const currentError = currentTask.currentErrorRate || currentTask.targetErrorRate * 2;
      const improvementFactor = 0.4 + selectedMeasures.length * 0.1;
      const newError = currentError * improvementFactor;

      addHardeningIteration(currentTask.id, {
        iteration: hardeningIterations.length + 1,
        appliedMeasures: selectedMeasures.map(type => ({
          type,
          name: HARDENING_MEASURE_LABELS[type],
          parameters: { width: 0.5, depth: 1.2 },
        })),
        errorRateBefore: currentError,
        errorRateAfter: newError,
        description: `应用加固措施：${selectedMeasures.map(m => HARDENING_MEASURE_LABELS[m]).join('、')}`,
      });

      setSelectedMeasures([]);
      setApplying(false);
    }, 2000);
  };

  const applyRecommendation = () => {
    setSelectedMeasures(['guard_ring', 'isolation_trench', 'well_tap']);
  };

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
        <div>
          <h1 className="text-2xl font-bold text-white">加固优化 - {currentTask.name}</h1>
          <p className="text-gray-400">
            当前错误率: <span className="text-red-400 font-mono">
              {(currentTask.currentErrorRate || currentTask.targetErrorRate * 2).toExponential(2)}
            </span>
            {' / '}
            目标: <span className="text-green-400 font-mono">
              {currentTask.targetErrorRate.toExponential(2)}
            </span>
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-slate-800/50 rounded-xl p-6 border border-slate-700">
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <TrendingDown className="w-5 h-5 text-green-400" />
              错误率收敛趋势
            </h3>
            <ReactECharts option={convergenceChart} style={{ height: '300px' }} theme="dark" />
          </div>

          <div className="bg-slate-800/50 rounded-xl p-6 border border-slate-700">
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <RefreshCw className="w-5 h-5 text-blue-400" />
              迭代记录
            </h3>
            <div className="space-y-4">
              {hardeningIterations.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  暂无加固迭代记录
                </div>
              ) : (
                hardeningIterations.map((iter) => (
                  <div key={iter.id} className="p-4 bg-slate-700/30 rounded-lg">
                    <div className="flex items-center justify-between mb-3">
                      <span className="font-medium text-white">第 {iter.iteration} 轮加固</span>
                      <span className="text-xs text-gray-400">
                        {new Date(iter.createdAt).toLocaleString('zh-CN')}
                      </span>
                    </div>
                    <p className="text-sm text-gray-300 mb-2">{iter.description}</p>
                    <div className="flex items-center gap-4 text-sm">
                      <span className="text-gray-400">
                        错误率: <span className="text-red-400 font-mono">{iter.errorRateBefore.toExponential(2)}</span>
                        {' → '}
                        <span className="text-green-400 font-mono">{iter.errorRateAfter.toExponential(2)}</span>
                      </span>
                      <span className="text-green-400">
                        ↓ {(((iter.errorRateBefore - iter.errorRateAfter) / iter.errorRateBefore) * 100).toFixed(1)}%
                      </span>
                    </div>
                    <div className="flex gap-2 mt-3">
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
              className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-500 text-white rounded-lg hover:from-purple-500 hover:to-pink-400 transition-all"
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
                  className={`w-full flex items-center justify-between p-3 rounded-lg border transition-all ${
                    selectedMeasures.includes(type)
                      ? 'border-blue-500 bg-blue-500/10'
                      : 'border-slate-600 bg-slate-700/30 hover:border-slate-500'
                  }`}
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
              disabled={selectedMeasures.length === 0 || applying}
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
          </div>
        </div>
      </div>
    </div>
  );
};
