import React, { useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  CheckCircle,
  Clock,
  Cpu,
  Zap,
  TrendingUp,
  ChevronRight,
  Plus,
} from 'lucide-react';
import ReactECharts from 'echarts-for-react';
import { useTaskStore } from '../../stores/useTaskStore';
import { useAuthStore } from '../../stores/useAuthStore';
import { StatusBadge } from '../../components/StatusBadge';
import { TASK_STATUS_LABELS } from '../../types';
import { generateMockDailyStats } from '../../utils/mockData';

export const DashboardPage: React.FC = () => {
  const { tasks, alerts, initMockData, getUnacknowledgedAlerts } = useTaskStore();
  const { currentUser } = useAuthStore();

  useEffect(() => {
    if (tasks.length === 0) {
      initMockData();
    }
  }, [tasks.length, initMockData]);

  const stats = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter(t => t.status === 'completed').length;
    const running = tasks.filter(t => t.status === 'transport_simulation').length;
    const pendingApproval = tasks.filter(t => t.status === 'completed').length;
    const errors = tasks.filter(t => t.status === 'exception').length;
    const avgIterations = tasks.reduce((sum, t) => sum + t.hardeningIterations, 0) / (total || 1);

    return { total, completed, running, pendingApproval, errors, avgIterations };
  }, [tasks]);

  const recentTasks = tasks.slice(0, 5);
  const criticalAlerts = getUnacknowledgedAlerts().slice(0, 5);
  const dailyStats = generateMockDailyStats(7);

  const taskStatusChart = {
    tooltip: { trigger: 'item' },
    series: [{
      type: 'pie',
      radius: ['50%', '75%'],
      center: ['50%', '50%'],
      itemStyle: { borderRadius: 8, borderColor: '#0f172a', borderWidth: 2 },
      label: { color: '#94a3b8', fontSize: 11 },
      data: [
        { value: stats.completed, name: TASK_STATUS_LABELS.completed, itemStyle: { color: '#10b981' } },
        { value: stats.running, name: TASK_STATUS_LABELS.transport_simulation, itemStyle: { color: '#06b6d4' } },
        { value: tasks.filter(t => t.status === 'model_verification').length, name: TASK_STATUS_LABELS.model_verification, itemStyle: { color: '#3b82f6' } },
        { value: tasks.filter(t => t.status === 'hardening_iteration').length, name: TASK_STATUS_LABELS.hardening_iteration, itemStyle: { color: '#f59e0b' } },
        { value: stats.errors, name: TASK_STATUS_LABELS.exception, itemStyle: { color: '#ef4444' } },
        { value: tasks.filter(t => t.status === 'pending').length, name: TASK_STATUS_LABELS.pending, itemStyle: { color: '#6b7280' } },
      ],
    }],
  };

  const trendChart = {
    tooltip: { trigger: 'axis' },
    grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: dailyStats.map(d => d.date.slice(5)),
      axisLine: { lineStyle: { color: '#334155' } },
      axisLabel: { color: '#94a3b8', fontSize: 10 },
    },
    yAxis: {
      type: 'value',
      axisLine: { lineStyle: { color: '#334155' } },
      axisLabel: { color: '#94a3b8', fontSize: 10 },
      splitLine: { lineStyle: { color: '#1e293b' } },
    },
    series: [{
      name: '完成任务',
      type: 'line',
      smooth: true,
      symbol: 'circle',
      symbolSize: 6,
      lineStyle: { color: '#3b82f6', width: 2 },
      itemStyle: { color: '#3b82f6' },
      areaStyle: {
        color: {
          type: 'linear',
          x: 0, y: 0, x2: 0, y2: 1,
          colorStops: [
            { offset: 0, color: 'rgba(59, 130, 246, 0.3)' },
            { offset: 1, color: 'rgba(59, 130, 246, 0)' },
          ],
        },
      },
      data: dailyStats.map(d => d.tasksCompleted),
    }],
  };

  const statCards = [
    { label: '总任务数', value: stats.total, icon: Cpu, color: 'from-blue-500 to-blue-600', bg: 'bg-blue-500/10' },
    { label: '进行中', value: stats.running, icon: Activity, color: 'from-cyan-500 to-cyan-600', bg: 'bg-cyan-500/10' },
    { label: '已完成', value: stats.completed, icon: CheckCircle, color: 'from-green-500 to-green-600', bg: 'bg-green-500/10' },
    { label: '预警数', value: criticalAlerts.length, icon: AlertTriangle, color: 'from-orange-500 to-orange-600', bg: 'bg-orange-500/10' },
  ];

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-blue-600/20 via-cyan-600/20 to-purple-600/20 rounded-2xl p-6 border border-slate-700">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">
              欢迎回来，{currentUser?.name}
            </h1>
            <p className="text-gray-400 mt-1">
              今天是 {new Date().toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' })}
            </p>
          </div>
          <Link
            to="/tasks/create"
            className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-cyan-500 text-white rounded-lg hover:from-blue-500 hover:to-cyan-400 transition-all shadow-lg shadow-blue-600/30"
          >
            <Plus className="w-5 h-5" />
            新建模拟任务
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card, index) => {
          const Icon = card.icon;
          return (
            <div
              key={index}
              className="bg-slate-800/50 rounded-xl p-5 border border-slate-700 hover:border-slate-600 transition-all group"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-sm">{card.label}</p>
                  <p className="text-3xl font-bold text-white mt-2">{card.value}</p>
                </div>
                <div className={`p-3 rounded-xl ${card.bg} bg-gradient-to-br ${card.color} bg-opacity-10`}>
                  <Icon className="w-6 h-6 text-white" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-slate-800/50 rounded-xl p-5 border border-slate-700">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-white flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-blue-400" />
              任务完成趋势
            </h3>
            <span className="text-sm text-gray-400">近7天</span>
          </div>
          <ReactECharts option={trendChart} style={{ height: '250px' }} theme="dark" />
        </div>

        <div className="bg-slate-800/50 rounded-xl p-5 border border-slate-700">
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <PieChart className="w-5 h-5 text-cyan-400" />
            任务状态分布
          </h3>
          <ReactECharts option={taskStatusChart} style={{ height: '250px' }} theme="dark" />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-slate-800/50 rounded-xl p-5 border border-slate-700">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-white flex items-center gap-2">
              <Clock className="w-5 h-5 text-yellow-400" />
              最近任务
            </h3>
            <Link to="/tasks" className="text-sm text-blue-400 hover:text-blue-300 flex items-center gap-1">
              查看全部 <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="space-y-3">
            {recentTasks.map((task) => (
              <Link
                key={task.id}
                to={`/tasks/${task.id}`}
                className="flex items-center justify-between p-3 bg-slate-700/30 rounded-lg hover:bg-slate-700/50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-cyan-400 rounded-lg flex items-center justify-center">
                    <Zap className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <p className="font-medium text-white">{task.name}</p>
                    <p className="text-xs text-gray-400">{task.device.name}</p>
                  </div>
                </div>
                <StatusBadge status={task.status} size="sm" />
              </Link>
            ))}
          </div>
        </div>

        <div className="bg-slate-800/50 rounded-xl p-5 border border-slate-700">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-white flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-red-400" />
              预警通知
            </h3>
            <span className="text-xs px-2 py-1 bg-red-500/20 text-red-400 rounded-full">
              {criticalAlerts.length} 条未处理
            </span>
          </div>
          <div className="space-y-3">
            {criticalAlerts.map((alert) => (
              <div
                key={alert.id}
                className="p-3 bg-slate-700/30 rounded-lg border-l-4 border-yellow-500"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-medium text-yellow-400 text-sm">{alert.taskName}</p>
                    <p className="text-xs text-gray-400 mt-1">{alert.message}</p>
                  </div>
                  <StatusBadge status={alert.level} type="alert" size="sm" />
                </div>
                <p className="text-xs text-gray-500 mt-2">
                  {new Date(alert.timestamp).toLocaleString('zh-CN')}
                </p>
              </div>
            ))}
            {criticalAlerts.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                暂无预警通知
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

function PieChart(props: { className: string }) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M21.21 15.89A10 10 0 1 1 8 2.83" />
      <path d="M22 12A10 10 0 0 0 12 2v10z" />
    </svg>
  );
}
