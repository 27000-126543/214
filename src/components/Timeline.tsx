import React from 'react';
import { StatusHistoryItem, TASK_STATUS_LABELS, TASK_STATUS_COLORS } from '../types';

interface TimelineProps {
  items: StatusHistoryItem[];
}

export const Timeline: React.FC<TimelineProps> = ({ items }) => {
  return (
    <div className="relative">
      <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-slate-700" />
      <div className="space-y-4">
        {items.map((item, index) => (
          <div key={index} className="relative flex gap-4 pl-10">
            <div className={`absolute left-2 top-1 w-5 h-5 rounded-full ${TASK_STATUS_COLORS[item.status]} border-4 border-slate-900 z-10`} />
            <div className="flex-1 bg-slate-800/50 rounded-lg p-3">
              <div className="flex items-center justify-between">
                <span className="font-medium text-white">{TASK_STATUS_LABELS[item.status]}</span>
                <span className="text-xs text-gray-400">
                  {new Date(item.time).toLocaleString('zh-CN')}
                </span>
              </div>
              {item.note && (
                <p className="text-sm text-gray-400 mt-1">{item.note}</p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
