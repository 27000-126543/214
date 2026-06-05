import React from 'react';
import { TaskStatus, TASK_STATUS_LABELS, TASK_STATUS_COLORS, AlertLevel, ALERT_LEVEL_LABELS, ALERT_LEVEL_COLORS } from '../types';

interface StatusBadgeProps {
  status: TaskStatus | AlertLevel;
  type?: 'task' | 'alert';
  size?: 'sm' | 'md';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, type = 'task', size = 'md' }) => {
  const isTask = type === 'task';
  const label = isTask 
    ? TASK_STATUS_LABELS[status as TaskStatus] 
    : ALERT_LEVEL_LABELS[status as AlertLevel];
  const colorClass = isTask 
    ? TASK_STATUS_COLORS[status as TaskStatus] 
    : ALERT_LEVEL_COLORS[status as AlertLevel];
  
  const sizeClasses = size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-3 py-1 text-sm';

  return (
    <span className={`inline-flex items-center rounded-full font-medium text-white ${colorClass} ${sizeClasses}`}>
      {label}
    </span>
  );
};
