import React, { useEffect, useMemo, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ChevronRight,
  Download,
  FileText,
  BarChart3,
  Thermometer,
  Activity,
} from 'lucide-react';
import ReactECharts from 'echarts-for-react';
import { useTaskStore } from '../../stores/useTaskStore';
import { ParticleTrackViewer } from '../../components/ThreeViewer/ParticleTrackViewer';
import { generateMockParticleTracks, generateMockEnergyDepositions } from '../../utils/mockData';
import { PARTICLE_TYPE_LABELS } from '../../types';

export const ResultsAnalysisPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { currentTask, setCurrentTask, generateReport, currentReport } = useTaskStore();
  const [viewMode, setViewMode] = useState<'3d' | 'heatmap'>('3d');

  useEffect(() => {
    if (id) {
      setCurrentTask(id);
      generateReport(id);
    }
  }, [id, setCurrentTask, generateReport]);

  const particleTracks = useMemo(() => generateMockParticleTracks('sim1', 80), []);
  const energyDepositions = useMemo(() => generateMockEnergyDepositions('sim1', 1000), []);

  const energyHistogram = {
    tooltip: { trigger: 'axis' },
    grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
    xAxis: {
      type: 'category',
      name: '能量 (MeV)',
      data: ['0-1', '1-2', '2-3', '3-4', '4-5', '5-6', '6-7', '7-8', '8-9', '9-10'],
      axisLine: { lineStyle: { color: '#334155' } },
      axisLabel: { color: '#94a3b8', fontSize: 10 },
    },
    yAxis: {
      type: 'value',
      name: '计数',
      axisLine: { lineStyle: { color: '#334155' } },
      axisLabel: { color: '#94a3b8', fontSize: 10 },
      splitLine: { lineStyle: { color: '#1e293b' } },
    },
    series: [{
      type: 'bar',
      data: [120, 280, 450, 620, 580, 420, 280, 150, 80, 30],
      itemStyle: {
        color: {
          type: 'linear',
          x: 0, y: 0, x2: 0, y2: 1,
          colorStops: [
            { offset: 0, color: '#06b6d4' },
            { offset: 1, color: '#0891b2' },
          ],
        },
      },
    }],
  };

  const errorRateChart = {
    tooltip: { trigger: 'axis' },
    grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
    xAxis: {
      type: 'category',
      data: ['10', '20', '30', '40', '50', '60', '70', '80', '90', '100'],
      axisLine: { lineStyle: { color: '#334155' } },
      axisLabel: { color: '#94a3b8', fontSize: 10 },
      name: '线性能量转移 (MeV·cm²/mg)',
    },
    yAxis: {
      type: 'log',
      name: '单粒子翻转截面 (cm²)',
      axisLine: { lineStyle: { color: '#334155' } },
      axisLabel: { color: '#94a3b8', fontSize: 10 },
      splitLine: { lineStyle: { color: '#1e293b' } },
    },
    series: [{
      type: 'line',
      smooth: true,
      symbol: 'circle',
      symbolSize: 8,
      lineStyle: { color: '#8b5cf6', width: 3 },
      itemStyle: { color: '#8b5cf6' },
      areaStyle: {
        color: {
          type: 'linear',
          x: 0, y: 0, x2: 0, y2: 1,
          colorStops: [
            { offset: 0, color: 'rgba(139, 92, 246, 0.3)' },
            { offset: 1, color: 'rgba(139, 92, 246, 0)' },
          ],
        },
      },
      data: [1e-10, 5e-10, 2e-9, 8e-9, 3e-8, 1e-7, 3e-7, 6e-7, 9e-7, 1.2e-6],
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
          <h1 className="text-2xl font-bold text-white">结果分析 - {currentTask.name}</h1>
          <p className="text-gray-400">
            {currentTask.device.name} · {PARTICLE_TYPE_LABELS[currentTask.radiationParams.particleType]}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-cyan-500/20 rounded-lg">
              <Activity className="w-5 h-5 text-cyan-400" />
            </div>
            <div>
              <p className="text-sm text-gray-400">单粒子翻转截面</p>
              <p className="text-xl font-bold text-white font-mono">
                {currentReport?.summary.crossSection.toExponential(2) || '1.2e-7'}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-red-500/20 rounded-lg">
              <Thermometer className="w-5 h-5 text-red-400" />
            </div>
            <div>
              <p className="text-sm text-gray-400">闩锁触发概率</p>
              <p className="text-xl font-bold text-white">
                {((currentReport?.summary.latchupProbability || 0.025) * 100).toFixed(2)}%
              </p>
            </div>
          </div>
        </div>
        <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-purple-500/20 rounded-lg">
              <BarChart3 className="w-5 h-5 text-purple-400" />
            </div>
            <div>
              <p className="text-sm text-gray-400">错误率</p>
              <p className="text-xl font-bold text-white font-mono">
                {currentReport?.summary.errorRate.toExponential(2) || '5.8e-6'}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-green-500/20 rounded-lg">
              <FileText className="w-5 h-5 text-green-400" />
            </div>
            <div>
              <p className="text-sm text-gray-400">模拟粒子数</p>
              <p className="text-xl font-bold text-white">{particleTracks.length}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-slate-800/50 rounded-xl border border-slate-700 overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b border-slate-700">
          <h3 className="text-lg font-semibold text-white">粒子径迹与能量沉积</h3>
          <div className="flex gap-2">
            <button
              onClick={() => setViewMode('3d')}
              className={`px-4 py-2 rounded-lg text-sm transition-colors ${
                viewMode === '3d' ? 'bg-blue-600 text-white' : 'bg-slate-700 text-gray-400 hover:text-white'
              }`}
            >
              3D 径迹视图
            </button>
            <button
              onClick={() => setViewMode('heatmap')}
              className={`px-4 py-2 rounded-lg text-sm transition-colors ${
                viewMode === 'heatmap' ? 'bg-blue-600 text-white' : 'bg-slate-700 text-gray-400 hover:text-white'
              }`}
            >
              能量沉积热力图
            </button>
            <Link
              to="#"
              className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-green-600 to-emerald-500 text-white rounded-lg hover:from-green-500 hover:to-emerald-400 transition-all"
            >
              <Download className="w-4 h-4" />
              导出数据
            </Link>
          </div>
        </div>
        <div className="p-4">
          {viewMode === '3d' ? (
            <ParticleTrackViewer
              tracks={particleTracks}
              structure={currentTask.device.structure}
              height="500px"
            />
          ) : (
            <div className="h-[500px] flex items-center justify-center bg-slate-900 rounded-lg">
              <div className="text-center text-gray-400">
                <p>能量沉积热力图视图</p>
                <p className="text-sm mt-2">显示 X-Y 平面能量沉积分布</p>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-slate-800/50 rounded-xl p-6 border border-slate-700">
          <h3 className="text-lg font-semibold text-white mb-4">能量沉积分布</h3>
          <ReactECharts option={energyHistogram} style={{ height: '300px' }} theme="dark" />
        </div>

        <div className="bg-slate-800/50 rounded-xl p-6 border border-slate-700">
          <h3 className="text-lg font-semibold text-white mb-4">单粒子翻转截面曲线</h3>
          <ReactECharts option={errorRateChart} style={{ height: '300px' }} theme="dark" />
        </div>
      </div>

      <div className="bg-slate-800/50 rounded-xl p-6 border border-slate-700">
        <h3 className="text-lg font-semibold text-white mb-4">推荐加固措施</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {currentReport?.summary.recommendedHardening.map((measure, index) => (
            <div key={index} className="p-4 bg-gradient-to-br from-blue-500/10 to-cyan-500/10 rounded-lg border border-blue-500/30">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-8 h-8 bg-blue-500/30 rounded-lg flex items-center justify-center">
                  <span className="text-blue-400 font-bold">{index + 1}</span>
                </div>
                <p className="font-medium text-white">{measure}</p>
              </div>
              <p className="text-sm text-gray-400">
                预计可降低错误率 {30 + index * 15}%
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
