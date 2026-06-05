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
  Shield,
  Award,
  Factory,
  AlertCircle,
} from 'lucide-react';
import { useTaskStore } from '../../stores/useTaskStore';
import { useAuthStore } from '../../stores/useAuthStore';
import { StatusBadge } from '../../components/StatusBadge';
import { Approval, ROLE_LABELS } from '../../types';

export const ApprovalPage: React.FC = () => {
  const { approvals, tasks, approveTask, rejectTask, pushedToManufacturing } = useTaskStore();
  const { currentUser } = useAuthStore();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [comment, setComment] = useState('');
  const [activeTab, setActiveTab] = useState<'pending' | 'history'>('pending');
  const [showSuccessToast, setShowSuccessToast] = useState<string | null>(null);

  const level1Approvals = approvals.filter(a => a.level === 1);
  const level2Approvals = approvals.filter(a => a.level === 2);

  const pendingApprovals = approvals.filter(a => a.status === 'pending');
  const historyApprovals = approvals.filter(a => a.status !== 'pending');

  const displayedApprovals = activeTab === 'pending' ? pendingApprovals : historyApprovals;

  const getTaskName = (taskId: string) => {
    return tasks.find(t => t.id === taskId)?.name || '未知任务';
  };

  const canApprove = (approval: Approval) => {
    if (!currentUser) return false;
    if (approval.level === 1) {
      return currentUser.role === 'radiation_engineer' || currentUser.role === 'admin' || currentUser.role === 'chief_engineer';
    }
    if (approval.level === 2) {
      return currentUser.role === 'chief_engineer' || currentUser.role === 'admin';
    }
    return false;
  };

  const handleApprove = (approvalId: string) => {
    if (!currentUser) return;
    
    approveTask(approvalId, currentUser.id, currentUser.name, comment || '审批通过');
    
    const approval = approvals.find(a => a.id === approvalId);
    if (approval) {
      if (approval.level === 1) {
        setShowSuccessToast('一级审批通过，已提交至项目总师进行二级审批');
      } else if (approval.level === 2) {
        setShowSuccessToast('二级审批通过！结果已推送至工艺流片团队');
      }
    }
    
    setComment('');
    setExpandedId(null);
    
    setTimeout(() => setShowSuccessToast(null), 4000);
  };

  const handleReject = (approvalId: string) => {
    if (!currentUser || !comment) return;
    
    rejectTask(approvalId, currentUser.id, currentUser.name, comment);
    setComment('');
    setExpandedId(null);
    setShowSuccessToast('已驳回审批申请');
    
    setTimeout(() => setShowSuccessToast(null), 3000);
  };

  const isPushedToManufacturing = (taskId: string) => {
    return pushedToManufacturing.includes(taskId);
  };

  return (
    <div className="space-y-6 relative">
      {showSuccessToast && (
        <div className="fixed top-6 right-6 z-50 animate-bounce">
          <div className="bg-green-600 text-white px-6 py-4 rounded-xl shadow-2xl flex items-center gap-3 border border-green-500/50">
            <CheckCircle className="w-6 h-6" />
            <div>
              <p className="font-semibold">操作成功</p>
              <p className="text-sm opacity-90">{showSuccessToast}</p>
            </div>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">审批中心</h1>
          <p className="text-gray-400 mt-1">管理模拟任务的两级审批流程</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setActiveTab('pending')}
            className={`px-4 py-2 rounded-lg transition-colors ${
              activeTab === 'pending'
                ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30'
                : 'bg-slate-700 text-gray-400 hover:text-white hover:bg-slate-600'
            }`}
          >
            待审批 ({pendingApprovals.length})
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`px-4 py-2 rounded-lg transition-colors ${
              activeTab === 'history'
                ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30'
                : 'bg-slate-700 text-gray-400 hover:text-white hover:bg-slate-600'
            }`}
          >
            已处理
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-slate-800/50 rounded-xl p-6 border border-slate-700">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-3 bg-cyan-500/20 rounded-lg">
              <Shield className="w-5 h-5 text-cyan-400" />
            </div>
            <div>
              <p className="text-sm text-gray-400">一级审批</p>
              <p className="text-xs text-gray-500">抗辐射工程师审核</p>
            </div>
          </div>
          <div className="flex items-end gap-2">
            <span className="text-3xl font-bold text-white">
              {level1Approvals.filter(a => a.status === 'pending').length}
            </span>
            <span className="text-gray-400 text-sm mb-1">待审批</span>
          </div>
          <div className="mt-3 h-2 bg-slate-700 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-cyan-500 to-blue-500 transition-all duration-500"
              style={{
                width: `${level1Approvals.length > 0 
                  ? (level1Approvals.filter(a => a.status === 'approved').length / level1Approvals.length) * 100 
                  : 0}%`,
              }}
            />
          </div>
          <p className="text-xs text-gray-500 mt-2">
            已完成 {level1Approvals.filter(a => a.status === 'approved').length} / {level1Approvals.length}
          </p>
        </div>

        <div className="bg-slate-800/50 rounded-xl p-6 border border-slate-700">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-3 bg-purple-500/20 rounded-lg">
              <Award className="w-5 h-5 text-purple-400" />
            </div>
            <div>
              <p className="text-sm text-gray-400">二级审批</p>
              <p className="text-xs text-gray-500">项目总师确认</p>
            </div>
          </div>
          <div className="flex items-end gap-2">
            <span className="text-3xl font-bold text-white">
              {level2Approvals.filter(a => a.status === 'pending').length}
            </span>
            <span className="text-gray-400 text-sm mb-1">待审批</span>
          </div>
          <div className="mt-3 h-2 bg-slate-700 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-purple-500 to-pink-500 transition-all duration-500"
              style={{
                width: `${level2Approvals.length > 0 
                  ? (level2Approvals.filter(a => a.status === 'approved').length / level2Approvals.length) * 100 
                  : 0}%`,
              }}
            />
          </div>
          <p className="text-xs text-gray-500 mt-2">
            已完成 {level2Approvals.filter(a => a.status === 'approved').length} / {level2Approvals.length}
          </p>
        </div>

        <div className="bg-slate-800/50 rounded-xl p-6 border border-slate-700">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-3 bg-green-500/20 rounded-lg">
              <Factory className="w-5 h-5 text-green-400" />
            </div>
            <div>
              <p className="text-sm text-gray-400">流片推送</p>
              <p className="text-xs text-gray-500">已推送至工艺团队</p>
            </div>
          </div>
          <div className="flex items-end gap-2">
            <span className="text-3xl font-bold text-white">
              {pushedToManufacturing.length}
            </span>
            <span className="text-gray-400 text-sm mb-1">项任务</span>
          </div>
          <div className="mt-4 p-3 bg-green-500/10 rounded-lg border border-green-500/30">
            <p className="text-xs text-green-400 flex items-center gap-2">
              <CheckCircle className="w-4 h-4" />
              审批通过后自动推送
            </p>
          </div>
        </div>
      </div>

      <div className="bg-slate-800/50 rounded-xl border border-slate-700 overflow-hidden">
        {displayedApprovals.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-20 h-20 mx-auto mb-4 bg-slate-700/50 rounded-full flex items-center justify-center">
              {activeTab === 'pending' ? (
                <Clock className="w-10 h-10 text-gray-600" />
              ) : (
                <CheckCircle className="w-10 h-10 text-gray-600" />
              )}
            </div>
            <p className="text-gray-400 text-lg">
              {activeTab === 'pending' ? '暂无待审批任务' : '暂无审批历史记录'}
            </p>
            <p className="text-gray-500 text-sm mt-2">
              {activeTab === 'pending' ? '完成模拟的任务将出现在这里等待审批' : '审批记录将在此处显示'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-700">
            {displayedApprovals.map((approval: Approval) => (
              <div key={approval.id} className="p-4 hover:bg-slate-700/30 transition-colors">
                <div
                  className="flex items-center justify-between cursor-pointer"
                  onClick={() => setExpandedId(expandedId === approval.id ? null : approval.id)}
                >
                  <div className="flex items-center gap-4">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                      approval.level === 1 ? 'bg-cyan-500/20' : 'bg-purple-500/20'
                    }`}>
                      <span className={`text-lg font-bold ${
                        approval.level === 1 ? 'text-cyan-400' : 'text-purple-400'
                      }`}>
                        {approval.level}
                      </span>
                    </div>
                    <div>
                      <p className="font-medium text-white">{getTaskName(approval.taskId)}</p>
                      <div className="flex items-center gap-2 text-sm text-gray-400 mt-1">
                        <span className={`px-2 py-0.5 rounded text-xs ${
                          approval.level === 1 ? 'bg-cyan-500/20 text-cyan-400' : 'bg-purple-500/20 text-purple-400'
                        }`}>
                          {ROLE_LABELS[approval.approverRole]}审核
                        </span>
                        <span>·</span>
                        <span>{new Date(approval.createdAt).toLocaleString('zh-CN')}</span>
                        {approval.approverName && (
                          <>
                            <span>·</span>
                            <span className="text-blue-400">处理人: {approval.approverName}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <StatusBadge
                      status={approval.status === 'pending' ? 'model_verification' : approval.status === 'approved' ? 'completed' : 'exception'}
                      size="sm"
                    />
                    {isPushedToManufacturing(approval.taskId) && approval.status === 'approved' && approval.level === 2 && (
                      <span className="flex items-center gap-1 px-2 py-1 bg-green-500/20 text-green-400 text-xs rounded-full">
                        <Send className="w-3 h-3" />
                        已推送
                      </span>
                    )}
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
                      <div className="p-4 bg-slate-700/30 rounded-lg">
                        <p className="text-sm text-gray-300">
                          <span className="text-gray-500 font-medium">审批意见：</span>
                          {approval.comments}
                        </p>
                        {approval.reviewedAt && (
                          <p className="text-xs text-gray-500 mt-2">
                            处理时间：{new Date(approval.reviewedAt).toLocaleString('zh-CN')}
                          </p>
                        )}
                      </div>
                    )}

                    {isPushedToManufacturing(approval.taskId) && approval.level === 2 && approval.status === 'approved' && (
                      <div className="flex items-center gap-3 p-4 bg-green-500/10 border border-green-500/30 rounded-lg">
                        <div className="w-10 h-10 bg-green-500/20 rounded-full flex items-center justify-center">
                          <Send className="w-5 h-5 text-green-400" />
                        </div>
                        <div>
                          <p className="text-green-400 font-medium">✅ 已推送至工艺流片团队</p>
                          <p className="text-sm text-gray-400 mt-1">
                            模拟结果和加固方案已同步至工艺流片部门，将进行后续流片生产准备
                          </p>
                        </div>
                      </div>
                    )}

                    {approval.status === 'pending' && (
                      <>
                        {canApprove(approval) ? (
                          <>
                            <div className="flex items-start gap-3">
                              <MessageSquare className="w-5 h-5 text-gray-400 mt-2 flex-shrink-0" />
                              <div className="flex-1">
                                <textarea
                                  value={comment}
                                  onChange={(e) => setComment(e.target.value)}
                                  placeholder="输入审批意见（必填用于驳回，可选用于通过）..."
                                  className="w-full px-4 py-3 bg-slate-700/50 border border-slate-600 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                                  rows={3}
                                />
                              </div>
                            </div>
                            <div className="flex justify-end gap-3">
                              <button
                                onClick={() => handleReject(approval.id)}
                                disabled={!comment.trim()}
                                className="flex items-center gap-2 px-5 py-2.5 bg-red-500/20 text-red-400 rounded-lg hover:bg-red-500/30 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                              >
                                <XCircle className="w-4 h-4" />
                                驳回
                              </button>
                              <button
                                onClick={() => handleApprove(approval.id)}
                                className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-green-600 to-emerald-500 text-white rounded-lg hover:from-green-500 hover:to-emerald-400 transition-all shadow-lg shadow-green-600/30"
                              >
                                <CheckCircle className="w-4 h-4" />
                                通过审批
                              </button>
                            </div>
                          </>
                        ) : (
                          <div className="flex items-center gap-3 p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-lg">
                            <AlertCircle className="w-5 h-5 text-yellow-400 flex-shrink-0" />
                            <div>
                              <p className="text-yellow-400 font-medium">权限不足</p>
                              <p className="text-sm text-gray-400 mt-1">
                                当前用户角色「{currentUser ? ROLE_LABELS[currentUser.role] : '未知'}」
                                无法处理此级别的审批。需要「{ROLE_LABELS[approval.approverRole]}」或更高权限。
                              </p>
                            </div>
                          </div>
                        )}
                      </>
                    )}

                    {approval.status === 'rejected' && (
                      <div className="flex items-center gap-3 p-4 bg-red-500/10 border border-red-500/30 rounded-lg">
                        <XCircle className="w-5 h-5 text-red-400 flex-shrink-0" />
                        <div>
                          <p className="text-red-400 font-medium">审批已驳回</p>
                          <p className="text-sm text-gray-400 mt-1">
                            请根据驳回意见调整后重新提交审批
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-slate-800/50 rounded-xl p-6 border border-slate-700">
        <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <Shield className="w-5 h-5 text-blue-400" />
          审批流程说明
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="flex gap-4">
            <div className="w-10 h-10 bg-cyan-500/20 rounded-lg flex items-center justify-center flex-shrink-0">
              <span className="text-cyan-400 font-bold">1</span>
            </div>
            <div>
              <p className="font-medium text-white">一级审批（抗辐射工程师）</p>
              <p className="text-sm text-gray-400 mt-1">
                验证模拟数据的准确性、确认电荷收集量和错误率计算结果
              </p>
            </div>
          </div>
          <div className="flex gap-4">
            <div className="w-10 h-10 bg-purple-500/20 rounded-lg flex items-center justify-center flex-shrink-0">
              <span className="text-purple-400 font-bold">2</span>
            </div>
            <div>
              <p className="font-medium text-white">二级审批（项目总师）</p>
              <p className="text-sm text-gray-400 mt-1">
                确认加固方案的有效性、评估是否达到设计目标要求
              </p>
            </div>
          </div>
          <div className="flex gap-4">
            <div className="w-10 h-10 bg-green-500/20 rounded-lg flex items-center justify-center flex-shrink-0">
              <span className="text-green-400 font-bold">3</span>
            </div>
            <div>
              <p className="font-medium text-white">推送工艺流片</p>
              <p className="text-sm text-gray-400 mt-1">
                两级审批通过后，自动推送至工艺流片团队进行生产
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
