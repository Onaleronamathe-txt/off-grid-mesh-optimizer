export type NodeStatus = 'healthy' | 'warning' | 'critical' | 'offline';

export interface SolarNode {
  id: string;
  name: string;
  battery_pct: number;
  battery_wh: number;
  battery_max: number;
  generation: number;
  demand: number;
  balance: number;
  status: NodeStatus;
  is_online: boolean;
  devices_on: number;
}

export interface SimulationParams {
  nodeCount: number;
  simDuration: number;
  conservationTarget: number;
  sunIntensity: number;
}

export interface SimulationStats {
  totalGeneration: number;
  totalDemand: number;
  avgBattery: number;
}

export interface ErrorInfo {
  message: string;
  code: string;
  severity: 'low' | 'medium' | 'high';
  timestamp: string;
}