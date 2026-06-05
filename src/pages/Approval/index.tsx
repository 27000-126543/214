import React, { useState } from 'react';
import {
  CheckCircle,
  XCircle,
  MessageSquare,
  Clock,
  User,
  ChevronDown,
  ChevronUp,
  Send,
} from 'lucide-react';
import { useTaskStore } from '../../stores/useTaskStore';
import { useAuthStore } from '../../stores/useAuthStore';
import { StatusBadge } from '../../components/StatusBadge';
import { Approval, ROLE_LABELS } from '../../types';

export const ApprovalPage: React.FC = () => {
  const { approvals, tasks, approveTask, rejectTask } = useTaskStore();
  const { currentUser } = useAuthStore();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [comment, setComment] = useState('');
  const [activeTab, setActiveTab] = useState<'pending' | 'history'>('pending');

  const level1Approvals = approvals.filter(a => a.level === 1);
  const level2Approvals = approvals.filter(a => a.level === 2);

  const pendingApprovals = approvals.filter(a => a.status === 'pending');
  const historyApprovals = approvals.filter(a => a.status !== 'pending');

  const displayedApprovals = activeTab === 'pending' ? pendingApprovals : historyApprovals;

  const getTaskName = (taskId: string) => {
    return tasks.find(t => t.id === taskId)?.name || '未知任务';
  };

  const handleApprove = (approvalId: string) => {
    approveTask(approvalId, comment || '审批通过');
    setComment('');
    setExpandedId(null);
  };

  const handleReject = (approvalId: string) => {
    if (comment) {
      rejectTask(approvalId, comment);
      setComment('');
      setExpandedId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">审批中心</h1>
          <p className="text-gray-400 mt-1">管理模拟任务的两级审批流程</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setActiveTab('pending')}
            className={`px-4 py-2 rounded-lg transition-colors ${
              activeTab === 'pending'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-700 text-gray-400 hover:text-white'
            }`}
          >
            待审批 ({pendingApprovals.length})
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`px-4 py-2 rounded-lg transition-colors ${
              activeTab === 'history'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-700 text-gray-400 hover:text-white'
            }`}
          >
            已处理
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-slate-800/50 rounded-xl p-6 border border-slate-700">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-3 bg-cyan-500/20 rounded-lg">
              <Clock className="w-5 h-5 text-cyan-400" />
            </div>
            <div>
              <p className="text-sm text-gray-400">一级审批 (抗辐射工程师)</p>
              <p className="text-2xl font-bold text-white">
                {level1Approvals.filter(a => a.status === 'pending').length}
              </p>
            </div>
          </div>
          <div className="h-1 bg-slate-700 rounded-full overflow-hidden">
            <div
              className="h-full bg-cyan-500"
              style={{
                width: `${level1Approvals.length > 0 
                  ? (level1Approvals.filter(a => a.status === 'approved').length / level1Approvals.length) * 100 
                  : 0}%`,
              }}
            />
          </div>
        </div>

        <div className="bg-slate-800/50 rounded-xl p-6 border border-slate-700">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-3 bg-purple-500/20 rounded-lg">
              <User className="w-5 h-5 text-purple-400" />
            </div>
            <div>
              <p className="text-sm text-gray-400">二级审批 (项目总师)</p>
              <p className="text-2xl font-bold text-white">
                {level2Approvals.filter(a => a.status === 'pending').length}
              </p>
            </div>
          </div>
          <div className="h-1 bg-slate-700 rounded-full overflow-hidden">
            <div
              className="h-full bg-purple-500"
              style={{
                width: `${level2Approvals.length > 0 
                  ? (level2Approvals.filter(a => a.status === 'approved').length / level2Approvals.length) * 100 
                  : 0}%`,
              }}
            />
          </div>
        </div>
      </div>

      <div className="bg-slate-800/50 rounded-xl border border-slate-700 overflow-hidden">
        {displayedApprovals.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            {activeTab === 'pending' ? '暂无待审批任务' : '暂无审批历史'}
          </div>
        ) : (
          <div className="divide-y divide-slate-700">
            {displayedApprovals.map((approval: Approval) => (
              <div key={approval.id} className="p-4">
                <div
                  className="flex items-center justify-between cursor-pointer"
                  onClick={() => setExpandedId(expandedId === approval.id ? null : approval.id)}
                >
                  <div className="flex items-center gap-4">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                      approval.level === 1 ? 'bg-cyan-500/20' : 'bg-purple-500/20'
                    }`}>
                      <span className={`text-sm font-bold ${
                        approval.level === 1 ? 'text-cyan-400' : 'text-purple-400'
                      }`}>
                        {approval.level}
                      </span>
                    </div>
                    <div>
                      <p className="font-medium text-white">{getTaskName(approval.taskId)}</p>
                      <div className="flex items-center gap-2 text-sm text-gray-400">
                        <span>{ROLE_LABELS[approval.approverRole]}</span>
                        <span>·</span>
                        <span>{new Date(approval.createdAt).toLocaleString('zh-CN')}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <StatusBadge
                      status={approval.status === 'pending' ? 'model_verification' : approval.status === 'approved' ? 'completed' : 'exception'}
                      size="sm"
                    />
                    {expandedId === approval.id ? (
                      <ChevronUp className="w-5 h-5 text-gray-400" />
                    ) : (
                      <ChevronDown className="w-5 h-5 text-gray-400" />
                    )}
                  </div>
                </div>

                {expandedId === approval.id && (
                  <div className="mt-4 pt-4 border-t border-slate-700 space-y-4">
                    {approval.comments && (
                      <div className="p-3 bg-slate-700/30 rounded-lg">
                        <p className="text-sm text-gray-300">
                          <span className="text-gray-500">审批意见：</span>
                          {approval.comments}
                        </p>
                      </div>
                    )}

                    {approval.status === 'pending' && (
                      <>
                        <div className="flex items-start gap-3">
                          <MessageSquare className="w-5 h-5 text-gray-400 mt-2" />
                          <input
                            type="text"
                            value={comment}
                            onChange={(e) => setComment(e.target.value)}
                            placeholder="输入审批意见..."
                            className="flex-1 px-4 py-2 bg-slate-700/50 border border-slate-600 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        </div>
                        <div className="flex justify-end gap-3">
                          <button
                            onClick={() => handleReject(approval.id)}
                            className="flex items-center gap-2 px-4 py-2 bg-red-500/20 text-red-400 rounded-lg hover:bg-red-500/30 transition-colors"
                          >
                            <XCircle className="w-4 h-4" />
                            驳回
                          </button>
                          <button
                            onClick={() => handleApprove(approval.id)}
                            className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-green-600 to-emerald-500 text-white rounded-lg hover:from-green-500 hover:to-emerald-400 transition-all"
                          >
                            <CheckCircle className="w-4 h-4" />
                            通过
                          </button>
                        </div>
                      </>
                    )}

                    {approval.status === 'approved' && approval.level === 2 && (
                      <div className="flex items-center gap-2 p-3 bg-green-500/10 border border-green-500/30 rounded-lg">
                        <Send className="w-5 h-5 text-green-400" />
                        <p className="text-sm text-green-400">
                          已推送至工艺流片团队
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
