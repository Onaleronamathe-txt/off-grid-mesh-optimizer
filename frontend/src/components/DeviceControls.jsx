import { useState, useEffect } from 'react';
import { useSimulationStore } from '../store/simulationStore';
import { useDeviceStore } from '../store/deviceStore';

export default function DeviceControls() {
    const { nodes } = useSimulationStore();
    const { 
        selectedNode, 
        setSelectedNode, 
        devices, 
        loading, 
        error,
        fetchNodeDevices,
        toggleDevice 
    } = useDeviceStore();

    const [expandedDevice, setExpandedDevice] = useState(null);

    // Fetch devices when node is selected
    useEffect(() => {
        if (selectedNode) {
            fetchNodeDevices(selectedNode);
        }
    }, [selectedNode, fetchNodeDevices]);

    if (!nodes || nodes.length === 0) {
        return (
            <div style={{ padding: '20px', backgroundColor: '#f5f5f5', borderRadius: '8px' }}>
                <h3>Device Controls</h3>
                <p>No nodes active. Start a simulation to see devices.</p>
            </div>
        );
    }

    const currentDevices = selectedNode ? devices[selectedNode] || [] : [];

    const getPriorityColor = (priority) => {
        switch (priority) {
            case 3:
            case 'CRITICAL':
                return '#d32f2f';
            case 2:
            case 'HIGH':
                return '#f57c00';
            case 1:
            case 'NORMAL':
                return '#fbc02d';
            case 0:
            case 'LOW':
                return '#7cb342';
            default:
                return '#999';
        }
    };

    const getPriorityLabel = (priority) => {
        if (typeof priority === 'string') return priority;
        switch (priority) {
            case 3: return 'CRITICAL';
            case 2: return 'HIGH';
            case 1: return 'NORMAL';
            case 0: return 'LOW';
            default: return 'UNKNOWN';
        }
    };

    return (
        <div style={{ padding: '20px', backgroundColor: '#f5f5f5', borderRadius: '8px', marginTop: '20px' }}>
            <h3>Device Controls</h3>

            {error && (
                <div style={{
                    padding: '10px',
                    backgroundColor: '#ffebee',
                    borderLeft: '4px solid #f44336',
                    marginBottom: '15px',
                    borderRadius: '4px',
                    color: '#c62828'
                }}>
                    {error}
                </div>
            )}

            {/* Node Selector */}
            <div style={{ marginBottom: '20px' }}>
                <label style={{ fontWeight: 'bold', marginRight: '10px' }}>
                    Select Node:
                </label>
                <select
                    value={selectedNode || ''}
                    onChange={(e) => setSelectedNode(e.target.value)}
                    style={{
                        padding: '8px 12px',
                        borderRadius: '4px',
                        border: '1px solid #ccc',
                        fontSize: '14px',
                        cursor: 'pointer'
                    }}
                >
                    <option value="">-- Choose a node --</option>
                    {nodes.map((node) => (
                        <option key={node.id} value={node.id}>
                            {node.id} (Battery: {node.battery_pct?.toFixed(0)}%)
                        </option>
                    ))}
                </select>
            </div>

            {/* Devices List */}
            {selectedNode && (
                <div>
                    <h4>Devices on {selectedNode}</h4>
                    {loading ? (
                        <p>Loading devices...</p>
                    ) : currentDevices.length === 0 ? (
                        <p>No devices found.</p>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                            {currentDevices.map((device) => (
                                <div
                                    key={device.id}
                                    style={{
                                        padding: '12px',
                                        backgroundColor: 'white',
                                        borderRadius: '6px',
                                        border: `2px solid ${getPriorityColor(device.priority)}`,
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        alignItems: 'center'
                                    }}
                                >
                                    <div style={{ flex: 1 }}>
                                        <div style={{ fontWeight: 'bold' }}>
                                            {device.name}
                                        </div>
                                        <div style={{ fontSize: '12px', color: '#666', marginTop: '4px' }}>
                                            <span style={{
                                                display: 'inline-block',
                                                padding: '2px 8px',
                                                backgroundColor: getPriorityColor(device.priority),
                                                color: 'white',
                                                borderRadius: '3px',
                                                marginRight: '8px',
                                                fontSize: '11px'
                                            }}>
                                                {getPriorityLabel(device.priority)}
                                            </span>
                                            <span>{device.current_load}W</span>
                                        </div>
                                    </div>

                                    {/* Toggle Button */}
                                    <button
                                        onClick={() => toggleDevice(selectedNode, device.id)}
                                        disabled={!device.is_controllable || loading}
                                        style={{
                                            padding: '8px 16px',
                                            marginRight: '10px',
                                            backgroundColor: device.is_on ? '#4CAF50' : '#ccc',
                                            color: 'white',
                                            border: 'none',
                                            borderRadius: '4px',
                                            cursor: device.is_controllable ? 'pointer' : 'not-allowed',
                                            fontSize: '12px',
                                            fontWeight: 'bold',
                                            opacity: device.is_controllable ? 1 : 0.5
                                        }}
                                    >
                                        {device.is_on ? 'ON' : 'OFF'}
                                    </button>

                                    {/* Status Indicator */}
                                    {!device.is_controllable && (
                                        <span style={{
                                            fontSize: '11px',
                                            color: '#d32f2f',
                                            fontWeight: 'bold'
                                        }}>
                                            🔒 Protected
                                        </span>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}