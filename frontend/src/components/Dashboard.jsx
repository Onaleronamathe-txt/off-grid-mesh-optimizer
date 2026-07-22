import { useEffect } from 'react';
import { useSimulationStore } from '../store/simulationStore';
import SimulationControls from './SimulationControls';
import NodeGrid from './NodeGrid';
import DeviceControls from './DeviceControls';
import PowerOverride from './PowerOverride';

export default function Dashboard() {
    const { isRunning, error, updateStatus } = useSimulationStore();

    // Poll for updates every 2 seconds when simulation is running
    useEffect(() => {
        let interval;
        if (isRunning) {
            interval = setInterval(() => {
                updateStatus();
            }, 2000);
        }
        return () => clearInterval(interval);
    }, [isRunning, updateStatus]);

    return (
        <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '20px' }}>
            <h1>🔋 Off-Grid Mesh Optimizer</h1>
            
            {error && (
                <div style={{
                    padding: '15px',
                    backgroundColor: '#ffebee',
                    borderLeft: '4px solid #f44336',
                    marginBottom: '20px',
                    borderRadius: '4px'
                }}>
                    <strong>Error:</strong> {error}
                </div>
            )}

            <SimulationControls />
            <NodeGrid />
            <DeviceControls />
            <PowerOverride />
        </div>
    );
}