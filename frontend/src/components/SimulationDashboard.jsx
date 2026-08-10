import React from 'react';
import { AlertCircle, Zap, Radio, Droplet } from 'lucide-react';
import { clsx } from 'clsx';

/**
 * NILM Breakdown - Shows identified appliances consuming power
 */
export function NILMBreakdown({ appliances, totalDemand }) {
  if (!appliances || appliances.length === 0) {
    return (
      <div className="text-[10px] text-muted-foreground">
        No appliances identified
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {appliances.map((app) => (
        <div key={app.name} className="flex items-center justify-between text-[10px]">
          <div className="flex items-center gap-2 flex-1">
            <div
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: app.color }}
            />
            <span className="text-foreground capitalize">{app.name}</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-16 bg-muted rounded h-1">
              <div
                className="h-1 rounded transition-all"
                style={{
                  width: `${app.percentage}%`,
                  backgroundColor: app.color
                }}
              />
            </div>
            <span className="text-muted-foreground w-10 text-right">
              {Math.round(app.power)}W
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Power Shedding Status - Shows which loads are being shed
 */
export function PowerSheddingStatus({ sheddingStatus, nodes }) {
  if (!sheddingStatus || Object.keys(sheddingStatus).length === 0) {
    return null;
  }

  const sheddingLevels = {
    normal: { icon: '✓', color: 'text-primary', bg: 'bg-primary/10', label: 'Normal' },
    warning: { icon: '⚠', color: 'text-orange-400', bg: 'bg-orange-400/10', label: 'Shedding 20%' },
    critical: { icon: '🚨', color: 'text-red-500', bg: 'bg-red-500/10', label: 'Shedding 50%' },
    emergency: { icon: '🛑', color: 'text-red-600', bg: 'bg-red-600/10', label: 'Emergency - 80%' }
  };

  return (
    <div className="space-y-2">
      {nodes.map((node) => {
        const status = sheddingStatus[node.id];
        if (!status) return null;

        const levelConfig = sheddingLevels[status.level];

        return (
          <div
            key={node.id}
            className={clsx(
              'p-2 rounded border transition-all text-[10px]',
              levelConfig.bg,
              status.level === 'normal' ? 'border-border' : `border-${status.level}`
            )}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className={clsx('text-sm', levelConfig.color)}>
                  {levelConfig.icon}
                </span>
                <span className="font-mono font-bold text-foreground">
                  {node.name}
                </span>
              </div>
              <div className={clsx('font-mono font-bold', levelConfig.color)}>
                {levelConfig.label}
              </div>
            </div>
            {status.level !== 'normal' && (
              <div className="flex justify-between mt-1 text-[9px] text-muted-foreground">
                <span>Reducing by {status.sheddingPower}W</span>
                <span>New demand: {status.reducedDemand}W</span>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

/**
 * Mesh Network Power Transfers - Shows power routing between nodes
 */
export function MeshNetworkTransfers({ transfers }) {
  if (!transfers || transfers.length === 0) {
    return (
      <div className="text-[10px] text-muted-foreground text-center py-2">
        No power transfers active
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="text-[10px] font-mono font-bold text-primary uppercase mb-3">
        {transfers.length} active power transfer{transfers.length !== 1 ? 's' : ''}
      </div>
      
      {transfers.map((transfer, i) => (
        <div
          key={i}
          className="p-2 rounded bg-[#050505] border border-primary/30 space-y-1"
        >
          {/* Transfer header */}
          <div className="flex items-center justify-between text-[10px]">
            <div className="flex items-center gap-2 flex-1">
              <Radio className="w-3 h-3 text-primary animate-pulse" />
              <span className="font-mono text-primary font-bold">
                {transfer.from} → {transfer.to}
              </span>
            </div>
            <span className="font-mono font-bold text-primary">
              +{transfer.power}W
            </span>
          </div>

          {/* Signal strength bar */}
          <div className="flex items-center gap-2">
            <div className="text-[8px] text-muted-foreground w-8">Signal</div>
            <div className="flex-1 bg-muted rounded h-1">
              <div
                className="h-1 rounded bg-primary transition-all"
                style={{ width: `${transfer.signalStrength}%` }}
              />
            </div>
            <span className="text-[8px] text-muted-foreground w-6 text-right">
              {transfer.signalStrength}%
            </span>
          </div>

          {/* Transfer details */}
          <div className="grid grid-cols-3 gap-2 text-[8px] text-muted-foreground">
            <div>Loss: {transfer.loss}W</div>
            <div>Range: {transfer.distance}m</div>
            <div>Efficiency: {Math.round(((transfer.power - transfer.loss) / transfer.power) * 100)}%</div>
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Network Health Summary - Shows overall mesh network status
 */
export function NetworkHealthSummary({ nodes, transfers, sheddingStatus }) {
  const totalGeneration = nodes.reduce((sum, n) => sum + n.generation, 0);
  const totalDemand = nodes.reduce((sum, n) => sum + n.demand, 0);
  const criticalNodes = nodes.filter(n => n.status === 'critical').length;
  const totalTransferPower = transfers.reduce((sum, t) => sum + t.power, 0);
  const avgSignalStrength = transfers.length > 0 
    ? Math.round(transfers.reduce((sum, t) => sum + t.signalStrength, 0) / transfers.length)
    : 0;

  return (
    <div className="grid grid-cols-2 gap-2 mb-4">
      <div className="bg-muted/50 p-2 rounded border border-border/50">
        <div className="text-[8px] text-muted-foreground uppercase">Gen vs Demand</div>
        <div className="flex items-baseline gap-1 mt-1">
          <span className="font-mono font-bold text-primary text-sm">
            {Math.round(totalGeneration)}W
          </span>
          <span className="text-[9px] text-muted-foreground">/ {Math.round(totalDemand)}W</span>
        </div>
        <div className="text-[8px] text-muted-foreground mt-1">
          {totalGeneration > totalDemand ? '✓ Surplus' : '⚠ Deficit'}
        </div>
      </div>

      <div className="bg-muted/50 p-2 rounded border border-border/50">
        <div className="text-[8px] text-muted-foreground uppercase">Mesh Activity</div>
        <div className="flex items-baseline gap-1 mt-1">
          <span className="font-mono font-bold text-primary text-sm">
            {totalTransferPower}W
          </span>
          <span className="text-[9px] text-muted-foreground">transferring</span>
        </div>
        <div className="text-[8px] text-muted-foreground mt-1">
          {transfers.length} routes active
        </div>
      </div>

      <div className="bg-muted/50 p-2 rounded border border-border/50">
        <div className="text-[8px] text-muted-foreground uppercase">Signal Health</div>
        <div className="flex items-baseline gap-1 mt-1">
          <span className="font-mono font-bold text-primary text-sm">
            {avgSignalStrength}%
          </span>
          <span className="text-[9px] text-muted-foreground">avg strength</span>
        </div>
        <div className="text-[8px] text-muted-foreground mt-1">
          {transfers.length === 0 ? 'No transfers' : `${transfers.length} connected`}
        </div>
      </div>

      <div className={clsx(
        'p-2 rounded border',
        criticalNodes > 0 
          ? 'bg-red-500/10 border-red-500/30' 
          : 'bg-muted/50 border-border/50'
      )}>
        <div className="text-[8px] text-muted-foreground uppercase">Critical Nodes</div>
        <div className="flex items-baseline gap-1 mt-1">
          <span className={clsx('font-mono font-bold text-sm', criticalNodes > 0 ? 'text-red-500' : 'text-primary')}>
            {criticalNodes}
          </span>
          <span className="text-[9px] text-muted-foreground">at risk</span>
        </div>
        <div className="text-[8px] text-muted-foreground mt-1">
          {criticalNodes > 0 ? '🚨 Action needed' : '✓ All good'}
        </div>
      </div>
    </div>
  );
}

/**
 * Combined Dashboard Widget - All-in-one view
 */
export function SimulationDashboard({ nodes, transfers, sheddingStatus }) {
  return (
    <div className="space-y-6">
      {/* Network Health Summary */}
      <div>
        <h4 className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-3">
          Network Overview
        </h4>
        <NetworkHealthSummary nodes={nodes} transfers={transfers} sheddingStatus={sheddingStatus} />
      </div>

      {/* Mesh Network */}
      {transfers.length > 0 && (
        <div>
          <h4 className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-3">
            <Radio className="w-3 h-3 inline mr-1" />
            Mesh Network
          </h4>
          <MeshNetworkTransfers transfers={transfers} />
        </div>
      )}

      {/* Power Shedding */}
      {Object.values(sheddingStatus).some(s => s.level !== 'normal') && (
        <div>
          <h4 className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-3">
            <AlertCircle className="w-3 h-3 inline mr-1 text-orange-400" />
            Load Shedding Active
          </h4>
          <PowerSheddingStatus sheddingStatus={sheddingStatus} nodes={nodes} />
        </div>
      )}

      {/* NILM Breakdown for selected node */}
      {nodes.length > 0 && nodes[0].identifiedAppliances && (
        <div>
          <h4 className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-3">
            <Zap className="w-3 h-3 inline mr-1" />
            Active Appliances ({nodes[0].name})
          </h4>
          <NILMBreakdown
            appliances={nodes[0].identifiedAppliances}
            totalDemand={nodes[0].demand}
          />
        </div>
      )}
    </div>
  );
}

export default SimulationDashboard;