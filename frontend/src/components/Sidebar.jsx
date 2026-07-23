import { useMemo } from 'react';

export default function Sidebar({ 
  selectedNode, 
  simulationStatus, 
  nodes,
  onSimulationControl 
}) {
  const stats = useMemo(() => {
    const critical = nodes.filter(n => n.status === 'CRITICAL').length;
    const warning = nodes.filter(n => n.status === 'WARNING').length;
    const healthy = nodes.filter(n => n.status === 'HEALTHY').length;
    const avgBattery = nodes.length > 0 
      ? (nodes.reduce((sum, n) => sum + n.battery_pct, 0) / nodes.length).toFixed(1)
      : 0;
    return { critical, warning, healthy, avgBattery };
  }, [nodes]);

  return (
    <div className="w-80 bg-black text-white border-l-4 border-gray-700 overflow-y-auto">
      <div className="p-6 border-b-2 border-gray-700">
        <h1 className="text-2xl font-bold">⚡ Grid Control</h1>
        <p className="text-gray-400 text-sm">Smart Power Network</p>
      </div>

      {selectedNode && (
        <div className="p-6 border-b-2 border-gray-700">
          <h2 className="text-xl font-bold mb-4">📍 {selectedNode.id}</h2>
          
          <div className="mb-4">
            <div className="flex justify-between mb-2">
              <span className="text-gray-300">Battery</span>
              <span className="font-bold">{selectedNode.battery_pct}%</span>
            </div>
            <div className="w-full bg-gray-700 rounded h-4">
              <div
                className={`h-full rounded transition-all ${
                  selectedNode.status === 'CRITICAL' ? 'bg-red-500' :
                  selectedNode.status === 'WARNING' ? 'bg-yellow-400' :
                  'bg-green-500'
                }`}
                style={{ width: `${selectedNode.battery_pct}%` }}
              />
            </div>
          </div>

          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span>Status:</span>
              <span className="font-bold">{selectedNode.status}</span>
            </div>
            <div className="flex justify-between">
              <span>Generation:</span>
              <span>{selectedNode.generation?.toFixed(1)}W ☀️</span>
            </div>
            <div className="flex justify-between">
              <span>Demand:</span>
              <span>{selectedNode.demand?.toFixed(1)}W 🔌</span>
            </div>
            <div className="flex justify-between">
              <span>Balance:</span>
              <span className={selectedNode.balance > 0 ? 'text-green-400' : 'text-red-400'}>
                {selectedNode.balance > 0 ? '+' : ''}{selectedNode.balance?.toFixed(1)}W
              </span>
            </div>
          </div>
        </div>
      )}

      <div className="p-6 border-b-2 border-gray-700">
        <h3 className="font-bold mb-4">⚙️ Simulation</h3>
        
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <span>Status:</span>
            <span className={`font-bold ${simulationStatus.running ? 'text-green-400' : 'text-gray-400'}`}>
              {simulationStatus.running ? 'RUNNING' : 'STOPPED'}
            </span>
          </div>
          
          <div className="flex justify-between items-center">
            <span>Hour:</span>
            <span className="font-bold">{simulationStatus.currentHour}/24</span>
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => onSimulationControl('play')}
              className="flex-1 bg-green-600 hover:bg-green-700 px-3 py-2 rounded font-bold"
            >
              ▶
            </button>
            <button
              onClick={() => onSimulationControl('pause')}
              className="flex-1 bg-yellow-600 hover:bg-yellow-700 px-3 py-2 rounded font-bold"
            >
              ⏸
            </button>
            <button
              onClick={() => onSimulationControl('reset')}
              className="flex-1 bg-red-600 hover:bg-red-700 px-3 py-2 rounded font-bold"
            >
              🔄
            </button>
          </div>
        </div>
      </div>

      <div className="p-6">
        <h3 className="font-bold mb-4">📊 Statistics</h3>
        
        <div className="space-y-3">
          <div className="flex justify-between items-center p-3 bg-gray-900 rounded">
            <span>Total Nodes:</span>
            <span className="font-bold text-lg">{nodes.length}</span>
          </div>
          
          <div className="flex justify-between items-center p-3 bg-red-900 rounded">
            <span>🔴 Critical:</span>
            <span className="font-bold text-lg">{stats.critical}</span>
          </div>
          
          <div className="flex justify-between items-center p-3 bg-yellow-900 rounded">
            <span>🟡 Warning:</span>
            <span className="font-bold text-lg">{stats.warning}</span>
          </div>
          
          <div className="flex justify-between items-center p-3 bg-green-900 rounded">
            <span>🟢 Healthy:</span>
            <span className="font-bold text-lg">{stats.healthy}</span>
          </div>
          
          <div className="flex justify-between items-center p-3 bg-gray-900 rounded">
            <span>Avg Battery:</span>
            <span className="font-bold text-lg">{stats.avgBattery}%</span>
          </div>
        </div>
      </div>
    </div>
  );
}