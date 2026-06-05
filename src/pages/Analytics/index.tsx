import React, { useMemo } from 'react';
import {
  TrendingUp,
  Target,
  Zap,
  BarChart3,
  CheckCircle2,
  Clock,
  AlertTriangle,
} from 'lucide-react';
import ReactECharts from 'echarts-for-react';
import { generateMockDailyStats } from '../../utils/mockData';
import { useTaskStore } from '../../stores/useTaskStore';

export const AnalyticsPage: React.FC = () => {
  const { tasks } = useTaskStore();
  const dailyStats = useMemo(() => generateMockDailyStats(30), []);

  const stats = useMemo(() => {
    const completed = tasks.filter(t => t.status === 'completed').length;
    const total = tasks.length;
    const completionRate = total > 0 ? (completed / total) * 100 : 0;
    const avgIterations = tasks.reduce((sum, t) => sum + t.hardeningIterations, 0) / (total || 1);
    const pausedCount = tasks.filter(t => t.isPaused).length;

    return { completed, total, completionRate, avgIterations, pausedCount };
  }, [tasks]);

  const radarData = {
    tooltip: {},
    radar: {
      indicator: [
        { name: '模拟完成率', max: 100 },
        { name: '加固收敛效率', max: 100 },
        { name: '预测准确度', max: 100 },
        { name: '整改效率', max: 100 },
        { name: '审批通过率', max: 100 },
        { name: '系统稳定性', max: 100 },
      ],
      axisName: { color: '#94a3b8', fontSize: 12 },
      splitLine: { lineStyle: { color: '#334155' } },
      splitArea: { areaStyle: { color: ['rgba(51, 65, 85, 0.1)', 'rgba(51, 65, 85, 0.2)'] } },
      axisLine: { lineStyle: { color: '#334155' } },
    },
    series: [{
      type: 'radar',
      data: [{
        value: [85, 72, 78, 68, 90, 95],
        name: '本月性能',
        areaStyle: { color: 'rgba(59, 130, 246, 0.3)' },
        lineStyle: { color: '#3b82f6', width: 2 },
        itemStyle: { color: '#3b82f6' },
      }, {
        value: [70, 60, 65, 55, 80, 88],
        name: '上月性能',
        areaStyle: { color: 'rgba(139, 92, 246, 0.2)' },
        lineStyle: { color: '#8b5cf6', width: 2, type: 'dashed' },
        itemStyle: { color: '#8b5cf6' },
      }],
    }],
    legend: {
      data: ['本月性能', '上月性能'],
      textStyle: { color: '#94a3b8' },
      bottom: 0,
    },
  };

  const trendChart = {
    tooltip: { trigger: 'axis' },
    legend: {
      data: ['模拟完成率', '错误率预测准确度'],
      textStyle: { color: '#94a3b8' },
    },
    grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
    xAxis: {
      type: 'category',
      data: dailyStats.slice(-14).map(d => d.date.slice(5)),
      axisLine: { lineStyle: { color: '#334155' } },
      axisLabel: { color: '#94a3b8', fontSize: 10 },
    },
    yAxis: [
      {
        type: 'value',
        name: '完成率 (%)',
        max: 100,
        axisLine: { lineStyle: { color: '#334155' } },
        axisLabel: { color: '#94a3b8', fontSize: 10 },
        splitLine: { lineStyle: { color: '#1e293b' } },
      },
      {
        type: 'value',
        name: '准确度 (%)',
        max: 100,
        axisLine: { lineStyle: { color: '#334155' } },
        axisLabel: { color: '#94a3b8', fontSize: 10 },
        splitLine: { show: false },
      },
    ],
    series: [
      {
        name: '模拟完成率',
        type: 'line',
        smooth: true,
        yAxisIndex: 0,
        data: dailyStats.slice(-14).map(d => d.simulationCompletionRate * 100),
        lineStyle: { color: '#10b981', width: 2 },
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
      },
      {
        name: '错误率预测准确度',
        type: 'line',
        smooth: true,
        yAxisIndex: 1,
        data: dailyStats.slice(-14).map(d => d.errorRatePredictionAccuracy * 100),
        lineStyle: { color: '#f59e0b', width: 2 },
        itemStyle: { color: '#f59e0b' },
      },
    ],
  };

  const statCards = [
    { label: '总任务数', value: stats.total, icon: BarChart3, color: 'from-blue-500 to-blue-600' },
    { label: '已完成', value: stats.completed, icon: CheckCircle2, color: 'from-green-500 to-green-600' },
    { label: '平均迭代次数', value: stats.avgIterations.toFixed(1), icon: Zap, color: 'from-cyan-500 to-cyan-600' },
    { label: '暂停任务', value: stats.pausedCount, icon: AlertTriangle, color: 'from-orange-500 to-orange-600' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">性能看板</h1>
        <p className="text-gray-400 mt-1">系统运行性能统计与分析</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card, index) => {
          const Icon = card.icon;
          return (
            <div
              key={index}
              className="bg-slate-800/50 rounded-xl p-5 border border-slate-700"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-sm">{card.label}</p>
                  <p className="text-3xl font-bold text-white mt-2">{card.value}</p>
                </div>
                <div className={`p-3 rounded-xl bg-gradient-to-br ${card.color}`}>
                  <Icon className="w-6 h-6 text-white" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-slate-800/50 rounded-xl p-6 border border-slate-700">
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <Target className="w-5 h-5 text-purple-400" />
            综合性能雷达图
          </h3>
          <ReactECharts option={radarData} style={{ height: '350px' }} theme="dark" />
        </div>

        <div className="bg-slate-800/50 rounded-xl p-6 border border-slate-700">
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-green-400" />
            性能趋势 (近14天)
          </h3>
          <ReactECharts option={trendChart} style={{ height: '350px' }} theme="dark" />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-slate-800/50 rounded-xl p-6 border border-slate-700">
          <h3 className="text-lg font-semibold text-white mb-4">每日统计</h3>
          <div className="space-y-3">
            {dailyStats.slice(-7).reverse().map((day, index) => (
              <div key={index} className="flex items-center justify-between">
                <span className="text-gray-400 text-sm">{day.date}</span>
                <div className="flex items-center gap-4 text-sm">
                  <span className="text-green-400">
                    <CheckCircle2 className="w-4 h-4 inline mr-1" />
                    {day.tasksCompleted}
                  </span>
                  <span className="text-blue-400">
                    <Clock className="w-4 h-4 inline mr-1" />
                    {day.tasksCreated}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-2 bg-slate-800/50 rounded-xl p-6 border border-slate-700">
          <h3 className="text-lg font-semibold text-white mb-4">关键指标说明</h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 bg-slate-700/30 rounded-lg">
              <h4 className="font-medium text-white mb-2">模拟完成率</h4>
              <p className="text-sm text-gray-400">
                已完成模拟任务数占总任务数的比例，反映系统处理能力和效率
              </p>
            </div>
            <div className="p-4 bg-slate-700/30 rounded-lg">
              <h4 className="font-medium text-white mb-2">加固收敛次数</h4>
              <p className="text-sm text-gray-400">
                达到目标错误率所需的平均加固迭代次数，反映加固方案的有效性
              </p>
            </div>
            <div className="p-4 bg-slate-700/30 rounded-lg">
              <h4 className="font-medium text-white mb-2">预测准确度</h4>
              <p className="text-sm text-gray-400">
                智能推荐引擎预测错误率与实际模拟结果的吻合程度
              </p>
            </div>
            <div className="p-4 bg-slate-700/30 rounded-lg">
              <h4 className="font-medium text-white mb-2">整改效率</h4>
              <p className="text-sm text-gray-400">
                从发现问题到完成整改的平均时间，反映问题响应和处理速度
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
