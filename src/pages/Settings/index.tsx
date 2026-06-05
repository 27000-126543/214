import React from 'react';
import {
  User,
  Bell,
  Shield,
  Database,
  Download,
  Save,
} from 'lucide-react';

export const SettingsPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">系统设置</h1>
        <p className="text-gray-400 mt-1">管理系统配置和个人偏好</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-slate-800/50 rounded-xl p-6 border border-slate-700">
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <User className="w-5 h-5 text-blue-400" />
              个人信息
            </h3>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    用户名
                  </label>
                  <input
                    type="text"
                    defaultValue="张明"
                    className="w-full px-4 py-2 bg-slate-700/50 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    邮箱
                  </label>
                  <input
                    type="email"
                    defaultValue="zhangming@space.com"
                    className="w-full px-4 py-2 bg-slate-700/50 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
              <button className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-500 transition-colors">
                <Save className="w-4 h-4" />
                保存更改
              </button>
            </div>
          </div>

          <div className="bg-slate-800/50 rounded-xl p-6 border border-slate-700">
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <Bell className="w-5 h-5 text-yellow-400" />
              预警阈值配置
            </h3>
            <div className="space-y-6">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-medium text-gray-300">
                    电荷收集警告阈值 (fC)
                  </label>
                  <span className="text-sm text-cyan-400 font-mono">0.10</span>
                </div>
                <input
                  type="range"
                  min="0.01"
                  max="0.5"
                  step="0.01"
                  defaultValue="0.10"
                  className="w-full accent-cyan-500"
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-medium text-gray-300">
                    电荷收集危险阈值 (fC)
                  </label>
                  <span className="text-sm text-orange-400 font-mono">0.15</span>
                </div>
                <input
                  type="range"
                  min="0.05"
                  max="1"
                  step="0.01"
                  defaultValue="0.15"
                  className="w-full accent-orange-500"
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-medium text-gray-300">
                    电荷收集严重阈值 (fC)
                  </label>
                  <span className="text-sm text-red-400 font-mono">0.20</span>
                </div>
                <input
                  type="range"
                  min="0.1"
                  max="2"
                  step="0.01"
                  defaultValue="0.20"
                  className="w-full accent-red-500"
                />
              </div>
              <div className="flex items-center gap-3">
                <input type="checkbox" id="email-alert" defaultChecked className="rounded" />
                <label htmlFor="email-alert" className="text-sm text-gray-300">
                  预警时发送邮件通知
                </label>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-slate-800/50 rounded-xl p-6 border border-slate-700">
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <Shield className="w-5 h-5 text-purple-400" />
              安全设置
            </h3>
            <div className="space-y-4">
              <button className="w-full text-left p-3 bg-slate-700/30 rounded-lg hover:bg-slate-700/50 transition-colors">
                <p className="text-white font-medium">修改密码</p>
                <p className="text-xs text-gray-400 mt-1">定期更换登录密码</p>
              </button>
              <button className="w-full text-left p-3 bg-slate-700/30 rounded-lg hover:bg-slate-700/50 transition-colors">
                <p className="text-white font-medium">双因素认证</p>
                <p className="text-xs text-gray-400 mt-1">启用两步验证增强安全</p>
              </button>
            </div>
          </div>

          <div className="bg-slate-800/50 rounded-xl p-6 border border-slate-700">
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <Database className="w-5 h-5 text-green-400" />
              数据管理
            </h3>
            <div className="space-y-4">
              <button className="w-full flex items-center gap-3 p-3 bg-slate-700/30 rounded-lg hover:bg-slate-700/50 transition-colors">
                <Download className="w-5 h-5 text-blue-400" />
                <div className="text-left">
                  <p className="text-white font-medium">导出模拟数据</p>
                  <p className="text-xs text-gray-400 mt-1">按器件类型、辐射源导出</p>
                </div>
              </button>
              <button className="w-full flex items-center gap-3 p-3 bg-slate-700/30 rounded-lg hover:bg-slate-700/50 transition-colors">
                <Download className="w-5 h-5 text-cyan-400" />
                <div className="text-left">
                  <p className="text-white font-medium">导出错误率统计</p>
                  <p className="text-xs text-gray-400 mt-1">按能量范围导出CSV</p>
                </div>
              </button>
              <button className="w-full flex items-center gap-3 p-3 bg-slate-700/30 rounded-lg hover:bg-slate-700/50 transition-colors">
                <Database className="w-5 h-5 text-yellow-400" />
                <div className="text-left">
                  <p className="text-white font-medium">清除缓存</p>
                  <p className="text-xs text-gray-400 mt-1">清除本地缓存数据</p>
                </div>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
