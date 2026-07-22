import { useState } from 'react';
import { useSimulationStore } from '../store/simulationStore';
import { useDeviceStore } from '../store/deviceStore';

export default function PowerOverride() {
    const { nodes } = useSimulationStore();
    const { selectedNode, manualPowerShed, loading, error } = useDeviceStore();
    const [shedWatts, setShedWatts] = useState(500);

    const handleManualShed = async () => {
        if (!selectedNode) {
            alert('Please select a node first');
            return;
        }
        try {
            await manualPowerShed(selectedNode, shedWatts);
            alert(`Successfully shed ${shedWatts}W from ${selectedNode}`);
        } catch (err) {
            alert(`Error: ${err.message}`);
        }
    };

    return (
        <div style={{ padding: '20px', backgroundColor: '#fff3e0', borderRadius: '8px', marginTop: '20px', borderLeft: '4px solid #ff9800' }}>
            <h3>⚡ Power Override (Manual Control)</h3>
            
            {!selectedNode && (
                <p style={{ color: '#e65100', fontWeight: 'bold' }}>
                    Select a node from Device Controls first
                </p>
            )}

            {selectedNode && (
                <div>
                    <p style={{ marginBottom: '15px' }}>
                        Manually shed power from <strong>{selectedNode}</strong>
                    </p>

                    <div style={{ marginBottom: '15px' }}>
                        <label style={{ fontWeight: 'bold', display: 'block', marginBottom: '5px' }}>
                            Watts to Shed: {shedWatts}W
                        </label>
                        <input
                            type="range"
                            min="50"
                            max="5000"
                            step="50"
                            value={shedWatts}
                            onChange={(e) => setShedWatts(parseInt(e.target.value))}
                            style={{ width: '100%' }}
                        />
                        <div style={{ fontSize: '12px', color: '#666', marginTop: '5px' }}>
                            Minimum: 50W | Maximum: 5000W
                        </div>
                    </div>

                    <button
                        onClick={handleManualShed}
                        disabled={loading}
                        style={{
                            padding: '10px 20px',
                            backgroundColor: '#ff6f00',
                            color: 'white',
                            border: 'none',
                            borderRadius: '4px',
                            cursor: loading ? 'not-allowed' : 'pointer',
                            fontSize: '14px',
                            fontWeight: 'bold'
                        }}
                    >
                        {loading ? 'Shedding...' : `Shed ${shedWatts}W`}
                    </button>

                    {error && (
                        <p style={{ color: '#d32f2f', marginTop: '10px' }}>Error: {error}</p>
                    )}

                    <p style={{ fontSize: '12px', color: '#666', marginTop: '10px' }}>
                        ⚠️ This will cut power to lowest priority devices until the target watts are shed.
                    </p>
                </div>
            )}
        </div>
    );
}