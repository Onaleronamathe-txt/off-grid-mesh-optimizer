import { NodeStatus } from '@/types';

export const getStatusHex = (status: NodeStatus): string => {
  const hexMap: Record<NodeStatus, string> = {
    healthy: '#D4AF37',
    warning: '#fb923c',
    critical: '#ef4444',
    offline: '#262626',
  };
  return hexMap[status];
};

export const getStatusColorClass = (status: NodeStatus): string => {
  const classMap: Record<NodeStatus, string> = {
    healthy: 'text-primary border-primary bg-primary/10',
    warning: 'text-orange-400 border-orange-400 bg-orange-400/10',
    critical: 'text-red-500 border-red-500 bg-red-500/10',
    offline: 'text-muted-foreground border-muted-foreground bg-muted',
  };
  return classMap[status];
};

export const getStatusLabel = (status: NodeStatus): string => {
  const labelMap: Record<NodeStatus, string> = {
    healthy: 'Healthy',
    warning: 'Warning',
    critical: 'Critical',
    offline: 'Offline',
  };
  return labelMap[status];
};

export const calculateNodeStatus = (battery_pct: number): NodeStatus => {
  if (battery_pct === 0) return 'offline';
  if (battery_pct < 10) return 'critical';
  if (battery_pct < 30) return 'warning';
  return 'healthy';
};