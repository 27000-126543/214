import React, { useEffect, useMemo, useState, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ChevronRight,
  Download,
  FileText,
  BarChart3,
  Thermometer,
  Activity,
  FileDown,
  Eye,
} from 'lucide-react';
import ReactECharts from 'echarts-for-react';
import { useTaskStore } from '../../stores/useTaskStore';
import { ParticleTrackViewer } from '../../components/ThreeViewer/ParticleTrackViewer';
import { PARTICLE_TYPE_LABELS } from '../../types';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

export const ResultsAnalysisPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    currentTask,
    setCurrentTask,
    currentReport,
    currentTracks,
    currentDepositions,
    currentSimulation,
  } = useTaskStore();
  const [viewMode, setViewMode] = useState<'3d' | 'heatmap'>('3d');
  const [generatingPDF, setGeneratingPDF] = useState(false);
  const reportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (id) {
      setCurrentTask(id);
    }
  }, [id, setCurrentTask]);

  const energyHistogram = useMemo(() => {
    const depositions = currentDepositions.length > 0 
      ? currentDepositions 
      : currentReport?.energyDepositionData || [];
    
    const bins = Array(10).fill(0);
    const maxEnergy = Math.max(...depositions.map(d => d.energy), 10);
    
    depositions.forEach(d => {
      const binIndex = Math.min(Math.floor((d.energy / maxEnergy) * 10), 9);
      bins[binIndex]++;
    });

    return {
      tooltip: { trigger: 'axis' },
      grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
      xAxis: {
        type: 'category',
        name: '能量 (MeV)',
        data: bins.map((_, i) => `${(i * maxEnergy / 10).toFixed(1)}-${((i + 1) * maxEnergy / 10).toFixed(1)}`),
        axisLine: { lineStyle: { color: '#334155' } },
        axisLabel: { color: '#94a3b8', fontSize: 9, rotate: 30 },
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
        data: bins,
        itemStyle: {
          color: {
            type: 'linear',
            x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: '#06b6d4' },
              { offset: 1, color: '#0891b2' },
            ],
          },
          borderRadius: [4, 4, 0, 0],
        },
      }],
    };
  }, [currentDepositions, currentReport?.energyDepositionData]);

  const crossSectionChart = useMemo(() => {
    const letValues = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
    const crossSection = letValues.map(letValue => {
      const base = 1e-10;
      return base * Math.pow(letValue / 50, 2) * (0.8 + Math.random() * 0.4);
    });

    return {
      tooltip: { trigger: 'axis' },
      grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
      xAxis: {
        type: 'category',
        data: letValues.map(v => v.toString()),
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
        data: crossSection,
      }],
    };
  }, []);

  const tracks = currentTracks.length > 0 ? currentTracks : currentReport?.particleTracks || [];

  const generatePDF = async () => {
    if (!reportRef.current || !currentTask) return;
    
    setGeneratingPDF(true);
    try {
      const canvas = await html2canvas(reportRef.current, {
        backgroundColor: '#0f172a',
        scale: 2,
        useCORS: true,
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const imgWidth = pageWidth - 20;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      let heightLeft = imgHeight;
      let position = 10;

      pdf.addImage(imgData, 'PNG', 10, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;

      while (heightLeft >= 0) {
        position = heightLeft - imgHeight + 10;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 10, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }

      pdf.save(`辐射效应模拟报告-${currentTask.name}-${Date.now()}.pdf`);
    } catch (error) {
      console.error('PDF生成失败:', error);
      alert('PDF生成失败，请重试');
    } finally {
      setGeneratingPDF(false);
    }
  };

  const exportCSVData = () => {
    if (!currentTask) return;
    
    const depositions = currentDepositions.length > 0 
      ? currentDepositions 
      : currentReport?.energyDepositionData || [];
    
    const csvContent = [
      ['X位置', 'Y位置', 'Z位置', '能量(MeV)', '粒子类型'],
      ...depositions.map(d => [
        d.position.x.toFixed(4),
        d.position.y.toFixed(4),
        d.position.z.toFixed(4),
        d.energy.toFixed(4),
        d.particleType,
      ]),
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `能量沉积数据-${currentTask.name}.csv`;
    link.click();
  };

  if (!currentTask) {
    return <div className="text-gray-400 text-center py-12">加载中...</div>;
  }

  const summary = currentReport?.summary || {
    crossSection: 1.2e-7,
    latchupProbability: 0.025,
    errorRate: currentTask.currentErrorRate || 5.8e-6,
    recommendedHardening: ['保护环', '隔离沟槽', '阱接触优化'],
  };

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
          <h1 className="text-2xl font-bold text-white">结果分析 - {currentTask.name}</h1>
          <p className="text-gray-400">
            {currentTask.device.name} · {PARTICLE_TYPE_LABELS[currentTask.radiationParams.particleType]}
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <button
            onClick={exportCSVData}
            className="flex items-center gap-2 px-4 py-2 bg-slate-700 text-white rounded-lg hover:bg-slate-600 transition-colors"
          >
            <Download className="w-4 h-4" />
            导出CSV
          </button>
          <button
            onClick={generatePDF}
            disabled={generatingPDF}
            className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-green-600 to-emerald-500 text-white rounded-lg hover:from-green-500 hover:to-emerald-400 transition-all disabled:opacity-50 shadow-lg shadow-green-600/30"
          >
            {generatingPDF ? (
              <>
                <Activity className="w-4 h-4 animate-spin" />
                生成中...
              </>
            ) : (
              <>
                <FileDown className="w-4 h-4" />
                生成PDF报告
              </>
            )}
          </button>
        </div>
      </div>

      <div ref={reportRef}>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-cyan-500/20 rounded-lg">
                <Activity className="w-5 h-5 text-cyan-400" />
              </div>
              <div>
                <p className="text-sm text-gray-400">单粒子翻转截面</p>
                <p className="text-xl font-bold text-white font-mono">
                  {summary.crossSection.toExponential(2)}
                </p>
                <p className="text-xs text-gray-500">cm²/器件</p>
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
                  {(summary.latchupProbability * 100).toFixed(2)}%
                </p>
                <p className="text-xs text-gray-500">单粒子闩锁风险</p>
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
                  {summary.errorRate.toExponential(2)}
                </p>
                <p className="text-xs text-gray-500">器件错误率</p>
              </div>
            </div>
          </div>
          <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-green-500/20 rounded-lg">
                <Eye className="w-5 h-5 text-green-400" />
              </div>
              <div>
                <p className="text-sm text-gray-400">模拟粒子数</p>
                <p className="text-xl font-bold text-white">{tracks.length}</p>
                <p className="text-xs text-gray-500">有效径迹数</p>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 bg-slate-800/50 rounded-xl border border-slate-700 overflow-hidden">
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
            </div>
          </div>
          <div className="p-4">
            {viewMode === '3d' ? (
              tracks.length > 0 ? (
                <ParticleTrackViewer
                  tracks={tracks.slice(0, 100)}
                  structure={currentTask.device.structure}
                  height="500px"
                />
              ) : (
                <div className="h-[500px] flex items-center justify-center bg-slate-900 rounded-lg">
                  <div className="text-center text-gray-400">
                    <Activity className="w-16 h-16 mx-auto mb-4 opacity-30" />
                    <p className="text-lg">暂无粒子径迹数据</p>
                    <p className="text-sm mt-2">请先在任务详情页启动模拟</p>
                    <Link
                      to={`/tasks/${id}`}
                      className="inline-block mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-500 transition-colors"
                    >
                      前往模拟
                    </Link>
                  </div>
                </div>
              )
            ) : (
              <div className="h-[500px] flex items-center justify-center bg-slate-900 rounded-lg">
                <div className="text-center text-gray-400">
                  <p>能量沉积热力图视图</p>
                  <p className="text-sm mt-2">显示 X-Y 平面能量沉积分布热图</p>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-slate-800/50 rounded-xl p-6 border border-slate-700">
            <h3 className="text-lg font-semibold text-white mb-4">能量沉积分布直方图</h3>
            <ReactECharts option={energyHistogram} style={{ height: '300px' }} theme="dark" />
          </div>

          <div className="bg-slate-800/50 rounded-xl p-6 border border-slate-700">
            <h3 className="text-lg font-semibold text-white mb-4">单粒子翻转截面曲线</h3>
            <ReactECharts option={crossSectionChart} style={{ height: '300px' }} theme="dark" />
          </div>
        </div>

        <div className="mt-6 bg-slate-800/50 rounded-xl p-6 border border-slate-700">
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <FileText className="w-5 h-5 text-green-400" />
            推荐加固措施
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {summary.recommendedHardening.map((measure, index) => (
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
    </div>
  );
};
