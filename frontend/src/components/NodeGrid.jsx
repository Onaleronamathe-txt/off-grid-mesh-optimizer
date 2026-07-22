import { useSimulationStore } from '../store/simulationStore';

export default function NodeGrid() {
    const { nodes, currentHour } = useSimulationStore();

    if (!nodes || nodes.length === 0) {
        return (
            <div style={{ padding: '20px', backgroundColor: '#f5f5f5', borderRadius: '8px' }}>
                <h3>Nodes</h3>
                <p>No nodes active. Start a simulation to see nodes.</p>
            </div>
        );
    }

    return (
        <div style={{ padding: '20px', backgroundColor: '#f5f5f5', borderRadius: '8px' }}>
            <h3>Active Nodes (Hour {currentHour})</h3>
            <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))',
                gap: '15px',
                marginTop: '15px'
            }}>
                {nodes.map((node, idx) => (
                    <div 
                        key={idx}
                        style={{
                            padding: '15px',
                            backgroundColor: 'white',
                            borderRadius: '8px',
                            boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
                            border: `2px solid ${node.status === 'critical' ? '#f44336' : node.status === 'warning' ? '#ff9800' : '#4CAF50'}`
                        }}
                    >
                        <h4 style={{ margin: '0 0 10px 0' }}>Node {node.id}</h4>
                        
                        {/* Battery */}
                        <p style={{ margin: '5px 0', fontWeight: 'bold' }}>
                            <strong>Battery:</strong> {node.battery_pct?.toFixed(1) || 0}%
                        </p>
                        
                        {/* Power Mode Badge */}
                        {node.power_mode && (
                            <p style={{ 
                                margin: '5px 0',
                                padding: '3px 8px',
                                backgroundColor: 
                                    node.power_mode === 'critical' ? '#ffebee' :
                                    node.power_mode === 'warning' ? '#fff3e0' :
                                    '#e8f5e9',
                                borderRadius: '4px',
                                fontSize: '12px',
                                fontWeight: 'bold',
                                color:
                                    node.power_mode === 'critical' ? '#c62828' :
                                    node.power_mode === 'warning' ? '#e65100' :
                                    '#2e7d32'
                            }}>
                                Power: {node.power_mode?.toUpperCase()}
                            </p>
                        )}
                        
                        {/* Load */}
                        <p style={{ margin: '5px 0' }}>
                            <strong>Load:</strong> {node.current_load?.toFixed(0) || 0}W
                        </p>
                        
                        {/* Devices Status */}
                        <p style={{ margin: '5px 0' }}>
                            <strong>Devices:</strong> {node.devices_on || 0}/{node.total_devices || 0}
                        </p>
                        
                        {/* Status */}
                        <p style={{ margin: '5px 0' }}>
                            <strong>Status:</strong> <span style={{
                                color: node.status === 'critical' ? '#f44336' : 
                                       node.status === 'warning' ? '#ff9800' : '#4CAF50'
                            }}>{node.status}</span>
                        </p>
                        
                        {/* Shedding Alert */}
                        {node.shedding_active && (
                            <p style={{
                                margin: '8px 0 0 0',
                                padding: '5px',
                                backgroundColor: '#ffcdd2',
                                borderLeft: '3px solid #f44336',
                                fontSize: '12px',
                                color: '#c62828'
                            }}>
                                ⚠️ Power Shedding Active
                            </p>
                        )}
                    </div>
                ))}
            </div>
        </div>
    );
}