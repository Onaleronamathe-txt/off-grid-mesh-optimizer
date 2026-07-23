import { useState, useEffect } from 'react';
import Scene3D from './components/Scene3D';
import Sidebar from './components/Sidebar';
import { simulationAPI } from './services/api';

export default function App() {
  const [nodes, setNodes] = useState([]);
  const [selectedNode, setSelectedNode] = useState(null);
  const [simulationStatus, setSimulationStatus] = useState({
    running: false,
    currentHour: 0
  });
  const [loading, setLoading] = useState(false);

  const handleStartSimulation = async () => {
    setLoading(true);
    try {
      const result = await simulationAPI.start(9, 24);
      setNodes(result.nodes);
      setSimulationStatus({ running: true, currentHour: 0 });
    } catch (error) {
      console.error('Failed:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!simulationStatus.running) return;

    const interval = setInterval(async () => {
      try {
        const status = await simulationAPI.getStatus();
        if (status.status === 'running') {
          setNodes(status.nodes);
          setSimulationStatus({
            running: true,
            currentHour: status.current_hour
          });
        }
      } catch (error) {
        console.error('Update failed:', error);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [simulationStatus.running]);

  const handleSimulationControl = async (action) => {
    if (action === 'play') {
      if (!simulationStatus.running && nodes.length === 0) {
        await handleStartSimulation();
      } else {
        await simulationAPI.resume();
        setSimulationStatus({ ...simulationStatus, running: true });
      }
    } else if (action === 'pause') {
      await simulationAPI.pause();
      setSimulationStatus({ ...simulationStatus, running: false });
    } else if (action === 'reset') {
      await simulationAPI.stop();
      setNodes([]);
      setSelectedNode(null);
      setSimulationStatus({ running: false, currentHour: 0 });
    }
  };

  return (
    <div className="flex w-full h-screen bg-black">
      <div className="flex-1">
        {loading ? (
          <div className="w-full h-full flex items-center justify-center text-white text-xl">
            🚀 Starting 9 houses...
          </div>
        ) : nodes.length === 0 ? (
          <div className="w-full h-full flex items-center justify-center">
            <button
              onClick={handleStartSimulation}
              className="bg-green-600 hover:bg-green-700 text-white font-bold py-4 px-8 rounded-lg text-xl"
            >
              🚀 Start Simulation (9 Houses)
            </button>
          </div>
        ) : (
          <Scene3D 
            nodes={nodes} 
            onHouseClick={setSelectedNode}
          />
        )}
      </div>

      <Sidebar
        selectedNode={selectedNode}
        simulationStatus={simulationStatus}
        nodes={nodes}
        onSimulationControl={handleSimulationControl}
      />
    </div>
  );
}