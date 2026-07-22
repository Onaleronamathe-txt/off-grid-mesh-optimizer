import { useState } from 'react';
import { useSimulationStore } from '../store/simulationStore';

export default function SimulationControls() {
    const [numNodes, setNumNodes] = useState(5);
    const [hours, setHours] = useState(24);
    const { isRunning, loading, startSimulation, stopSimulation } = useSimulationStore();

    const handleStart = async () => {
        try {
            await startSimulation(numNodes, hours);
        } catch (error) {
            console.error('Error starting simulation:', error);
        }
    };

    const handleStop = async () => {
        try {
            await stopSimulation();
        } catch (error) {
            console.error('Error stopping simulation:', error);
        }
    };

    return (
        <div style={{ padding: '20px', backgroundColor: '#f5f5f5', borderRadius: '8px', marginBottom: '20px' }}>
            <h2>Simulation Controls</h2>
            
            {!isRunning ? (
                <>
                    <div style={{ marginBottom: '15px' }}>
                        <label>
                            Number of Nodes (1-100):
                            <input 
                                type="number" 
                                value={numNodes} 
                                onChange={(e) => setNumNodes(Math.min(100, Math.max(1, parseInt(e.target.value) || 1)))}
                                min="1"
                                max="100"
                                style={{ marginLeft: '10px', padding: '5px' }}
                            />
                        </label>
                    </div>

                    <div style={{ marginBottom: '15px' }}>
                        <label>
                            Hours to Simulate (1-168):
                            <input 
                                type="number" 
                                value={hours} 
                                onChange={(e) => setHours(Math.min(168, Math.max(1, parseInt(e.target.value) || 1)))}
                                min="1"
                                max="168"
                                style={{ marginLeft: '10px', padding: '5px' }}
                            />
                        </label>
                    </div>

                    <button 
                        onClick={handleStart}
                        disabled={loading}
                        style={{
                            padding: '10px 20px',
                            backgroundColor: '#4CAF50',
                            color: 'white',
                            border: 'none',
                            borderRadius: '4px',
                            cursor: loading ? 'not-allowed' : 'pointer',
                            fontSize: '16px'
                        }}
                    >
                        {loading ? 'Starting...' : 'Start Simulation'}
                    </button>
                </>
            ) : (
                <>
                    <p style={{ color: 'green', fontWeight: 'bold' }}>✓ Simulation is running...</p>
                    <button 
                        onClick={handleStop}
                        disabled={loading}
                        style={{
                            padding: '10px 20px',
                            backgroundColor: '#f44336',
                            color: 'white',
                            border: 'none',
                            borderRadius: '4px',
                            cursor: loading ? 'not-allowed' : 'pointer',
                            fontSize: '16px'
                        }}
                    >
                        {loading ? 'Stopping...' : 'Stop Simulation'}
                    </button>
                </>
            )}
        </div>
    );
}