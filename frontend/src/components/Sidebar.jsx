import { useState } from 'react';
import { useSimulationStore } from '../store/simulationStore';

export default function Sidebar({ nodes }) {
    const { isRunning, currentHour } = useSimulationStore();
    const [expandedNode, setExpandedNode] = useState(null);

    const stats = {
        critical: nodes?.filter(n => n.battery_pct < 10).length || 0,
        warning: nodes?.filter(n => n.battery_pct >= 10 && n.battery_pct < 30).length || 0,
        healthy: nodes?.filter(n => n.battery_pct >= 30).length || 0,
        avg: nodes && nodes.length > 0 
            ? (nodes.reduce((sum, n) => sum + (n.battery_pct || 0), 0) / nodes.length).toFixed(1)
            : 0
    };

    return (
        <div>
            {/* Header */}
            <h2 style={{ 
                fontSize: '24px', 
                marginBottom: '20px', 
                color: '#ffd700',
                textAlign: 'center',
                textShadow: '0 0 10px rgba(255, 215, 0, 0.3)'
            }}>
                ⚡ GRID CONTROL
            </h2>

            {/* Simulation Status */}
            <div style={{ 
                backgroundColor: '#1a1a1a', 
                padding: '15px', 
                borderRadius: '8px',
                marginBottom: '15px',
                borderLeft: '4px solid #ffd700'
            }}>
                <div style={{ marginBottom: '10px', fontSize: '14px' }}>
                    <strong>Status:</strong> <span style={{ 
                        color: isRunning ? '#00ff00' : '#ff6666',
                        marginLeft: '10px',
                        fontWeight: 'bold'
                    }}>
                        {isRunning ? '▶ RUNNING' : '⏸ STOPPED'}
                    </span>
                </div>
                <div style={{ fontSize: '14px' }}>
                    <strong>Hour:</strong> <span style={{ marginLeft: '10px', color: '#aaaaaa' }}>
                        {currentHour}/24
                    </span>
                </div>
            </div>

            {/* System Statistics */}
            <div style={{ 
                backgroundColor: '#1a1a1a', 
                padding: '15px', 
                borderRadius: '8px',
                marginBottom: '15px'
            }}>
                <h3 style={{ marginTop: 0, marginBottom: '15px', color: '#ffd700', fontSize: '16px' }}>
                    📊 STATISTICS
                </h3>
                
                <div style={{ marginBottom: '12px', display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                    <span>Total Nodes:</span>
                    <span style={{ fontWeight: 'bold', color: '#ffffff' }}>{nodes?.length || 0}</span>
                </div>

                <div style={{ marginBottom: '12px', display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                    <span>🔴 Critical:</span>
                    <span style={{ fontWeight: 'bold', color: '#ff4444' }}>{stats.critical}</span>
                </div>

                <div style={{ marginBottom: '12px', display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                    <span>🟡 Warning:</span>
                    <span style={{ fontWeight: 'bold', color: '#ffff44' }}>{stats.warning}</span>
                </div>

                <div style={{ marginBottom: '12px', display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                    <span>🟢 Healthy:</span>
                    <span style={{ fontWeight: 'bold', color: '#44ff44' }}>{stats.healthy}</span>
                </div>

                <div style={{ 
                    marginTop: '15px', 
                    paddingTop: '15px', 
                    borderTop: '1px solid #444444',
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '13px'
                }}>
                    <span>Avg Battery:</span>
                    <span style={{ fontWeight: 'bold', color: '#ffd700' }}>{stats.avg}%</span>
                </div>
            </div>

            {/* House List */}
            <div style={{ 
                backgroundColor: '#1a1a1a', 
                padding: '15px', 
                borderRadius: '8px'
            }}>
                <h3 style={{ marginTop: 0, marginBottom: '12px', color: '#ffd700', fontSize: '16px' }}>
                    🏠 HOUSES
                </h3>
                {nodes && nodes.length > 0 ? (
                    <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
                        {nodes.map((node) => (
                            <div
                                key={node.id}
                                onClick={() => setExpandedNode(expandedNode === node.id ? null : node.id)}
                                style={{
                                    padding: '12px',
                                    backgroundColor: '#0f0f0f',
                                    borderRadius: '4px',
                                    marginBottom: '8px',
                                    cursor: 'pointer',
                                    borderLeft: `3px solid ${
                                        node.battery_pct > 50 ? '#44ff44' :
                                        node.battery_pct > 20 ? '#ffff44' : '#ff4444'
                                    }`,
                                    transition: 'all 0.2s ease',
                                    userSelect: 'none'
                                }}
                                onMouseEnter={(e) => {
                                    e.currentTarget.style.backgroundColor = '#1a1a1a';
                                }}
                                onMouseLeave={(e) => {
                                    e.currentTarget.style.backgroundColor = '#0f0f0f';
                                }}
                            >
                                <div style={{ fontWeight: 'bold', fontSize: '14px', marginBottom: '5px' }}>
                                    {node.id}
                                </div>
                                <div style={{ fontSize: '12px', color: '#aaaaaa' }}>
                                    🔋 {node.battery_pct?.toFixed(1) || 0}% | 
                                    ⚡ {node.current_load || 0}W
                                </div>

                                {/* Expanded Details */}
                                {expandedNode === node.id && (
                                    <div style={{ 
                                        marginTop: '10px', 
                                        paddingTop: '10px', 
                                        borderTop: '1px solid #333333',
                                        fontSize: '12px',
                                        color: '#cccccc'
                                    }}>
                                        <div style={{ marginBottom: '5px' }}>
                                            <strong>Status:</strong> {node.status}
                                        </div>
                                        <div style={{ marginBottom: '5px' }}>
                                            <strong>Solar:</strong> {node.generation?.toFixed(1) || 0}W
                                        </div>
                                        <div style={{ marginBottom: '5px' }}>
                                            <strong>Demand:</strong> {node.demand?.toFixed(1) || 0}W
                                        </div>
                                        <div style={{ marginBottom: '5px' }}>
                                            <strong>Devices:</strong> {node.devices_on || 0}/{node.total_devices || 0}
                                        </div>
                                        <div style={{ marginBottom: '5px' }}>
                                            <strong>Mode:</strong> {node.power_mode?.toUpperCase()}
                                        </div>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                ) : (
                    <p style={{ color: '#666666', fontSize: '13px' }}>No houses - start simulation</p>
                )}
            </div>
        </div>
    );
}