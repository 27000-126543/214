import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Filter,
  ChevronDown,
  Eye,
  Play,
  Pause,
  Download,
  Plus,
} from 'lucide-react';
import { useTaskStore } from '../../stores/useTaskStore';
import { StatusBadge } from '../../components/StatusBadge';
import { TaskStatus, PARTICLE_TYPE_LABELS, TASK_STATUS_LABELS } from '../../types';

export const TaskListPage: React.FC = () => {
  const { tasks, pauseTask, resumeTask } = useTaskStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<TaskStatus | 'all'>('all');
  const [showFilterDropdown, setShowFilterDropdown] = useState(false);

  const statuses: (TaskStatus | 'all')[] = [
    'all',
    'pending',
    'model_verification',
    'transport_simulation',
    'deposition_analysis',
    'error_evaluation',
    'hardening_iteration',
    'completed',
    'exception',
  ];

  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      const matchesSearch =
        task.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        task.device.name.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus = statusFilter === 'all' || task.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [tasks, searchQuery, statusFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="relative flex-1 min-w-[300px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
            <input
              type="text"
              placeholder="搜索任务名称、器件名称..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="relative">
            <button
              onClick={() => setShowFilterDropdown(!showFilterDropdown)}
              className="flex items-center gap-2 px-4 py-2.5 bg-slate-800 border border-slate-700 rounded-lg text-white hover:bg-slate-700 transition-colors"
            >
              <Filter className="w-4 h-4" />
              {statusFilter === 'all' ? '全部状态' : TASK_STATUS_LABELS[statusFilter]}
              <ChevronDown className="w-4 h-4" />
            </button>
            {showFilterDropdown && (
              <div className="absolute top-full left-0 mt-2 w-48 bg-slate-800 border border-slate-700 rounded-lg shadow-xl z-10">
                {statuses.map((status) => (
                  <button
                    key={status}
                    onClick={() => {
                      setStatusFilter(status);
                      setShowFilterDropdown(false);
                    }}
                    className={`w-full text-left px-4 py-2 text-sm hover:bg-slate-700 transition-colors ${
                      statusFilter === status ? 'text-blue-400 bg-slate-700/50' : 'text-white'
                    }`}
                  >
                    {status === 'all' ? '全部状态' : TASK_STATUS_LABELS[status]}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <Link
          to="/tasks/create"
          className="flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-blue-600 to-cyan-500 text-white rounded-lg hover:from-blue-500 hover:to-cyan-400 transition-all shadow-lg shadow-blue-600/30"
        >
          <Plus className="w-5 h-5" />
          新建任务
        </Link>
      </div>

      <div className="bg-slate-800/50 rounded-xl border border-slate-700 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-700/30">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                  任务信息
                </th>
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                  器件信息
                </th>
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                  粒子类型
                </th>
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                  状态
                </th>
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                  加固次数
                </th>
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                  创建人
                </th>
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                  创建时间
                </th>
                <th className="px-6 py-4 text-right text-xs font-medium text-gray-400 uppercase tracking-wider">
                  操作
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700">
              {filteredTasks.map((task) => (
                <tr key={task.id} className="hover:bg-slate-700/20 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <p className="font-medium text-white">{task.name}</p>
                      <p className="text-xs text-gray-400">目标错误率: {task.targetErrorRate.toExponential(2)}</p>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <p className="text-white">{task.device.name}</p>
                      <p className="text-xs text-gray-400">{task.device.processNode}</p>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="text-white">
                      {PARTICLE_TYPE_LABELS[task.radiationParams.particleType]}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <StatusBadge status={task.status} size="sm" />
                    {task.isPaused && (
                      <span className="ml-2 text-xs text-orange-400">已暂停</span>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-white">
                    {task.hardeningIterations} 次
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-gray-300">
                    {task.createdByName}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-gray-400 text-sm">
                    {new Date(task.createdAt).toLocaleDateString('zh-CN')}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Link
                        to={`/tasks/${task.id}`}
                        className="p-2 text-gray-400 hover:text-blue-400 hover:bg-blue-500/10 rounded-lg transition-colors"
                        title="查看详情"
                      >
                        <Eye className="w-4 h-4" />
                      </Link>
                      {task.status === 'transport_simulation' && !task.isPaused && (
                        <button
                          onClick={() => pauseTask(task.id, '手动暂停')}
                          className="p-2 text-gray-400 hover:text-yellow-400 hover:bg-yellow-500/10 rounded-lg transition-colors"
                          title="暂停"
                        >
                          <Pause className="w-4 h-4" />
                        </button>
                      )}
                      {task.isPaused && (
                        <button
                          onClick={() => resumeTask(task.id)}
                          className="p-2 text-gray-400 hover:text-green-400 hover:bg-green-500/10 rounded-lg transition-colors"
                          title="继续"
                        >
                          <Play className="w-4 h-4" />
                        </button>
                      )}
                      {task.status === 'completed' && (
                        <button
                          className="p-2 text-gray-400 hover:text-green-400 hover:bg-green-500/10 rounded-lg transition-colors"
                          title="导出报告"
                        >
                          <Download className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filteredTasks.length === 0 && (
          <div className="text-center py-12 text-gray-500">
            暂无匹配的任务
          </div>
        )}
      </div>
    </div>
  );
};
