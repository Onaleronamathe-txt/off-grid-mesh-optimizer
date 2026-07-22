import { create } from 'zustand';
import { simulationAPI } from '../services/api';

export const useDeviceStore = create((set, get) => ({
    // State
    devices: {},  // {nodeId: {deviceId: deviceData}}
    selectedNode: null,
    loading: false,
    error: null,

    // Actions
    setSelectedNode: (nodeId) => set({ selectedNode: nodeId }),
    setLoading: (loading) => set({ loading }),
    setError: (error) => set({ error }),

    // Fetch devices for a node
    fetchNodeDevices: async (nodeId) => {
        set({ loading: true, error: null });
        try {
            const response = await fetch(`http://localhost:8000/api/node/${nodeId}/devices`);
            const data = await response.json();
            
            if (data.error) {
                throw new Error(data.error);
            }
            
            set(state => ({
                devices: {
                    ...state.devices,
                    [nodeId]: data.devices
                },
                loading: false
            }));
            
            return data;
        } catch (error) {
            set({ error: error.message, loading: false });
            throw error;
        }
    },

    // Toggle device on/off
    toggleDevice: async (nodeId, deviceId) => {
        set({ loading: true, error: null });
        try {
            const response = await fetch(
                `http://localhost:8000/api/node/${nodeId}/device/${deviceId}/toggle`,
                { method: 'POST' }
            );
            const data = await response.json();
            
            if (data.error) {
                throw new Error(data.error);
            }
            
            // Refresh devices
            await get().fetchNodeDevices(nodeId);
            
            return data;
        } catch (error) {
            set({ error: error.message, loading: false });
            throw error;
        }
    },

    // Set device priority
    setDevicePriority: async (nodeId, deviceId, priority) => {
        set({ loading: true, error: null });
        try {
            const response = await fetch(
                `http://localhost:8000/api/node/${nodeId}/device/${deviceId}/priority`,
                {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ priority })
                }
            );
            const data = await response.json();
            
            if (data.error) {
                throw new Error(data.error);
            }
            
            // Refresh devices
            await get().fetchNodeDevices(nodeId);
            
            return data;
        } catch (error) {
            set({ error: error.message, loading: false });
            throw error;
        }
    },

    // Manual power shed
    manualPowerShed: async (nodeId, watts) => {
        set({ loading: true, error: null });
        try {
            const response = await fetch(
                `http://localhost:8000/api/node/${nodeId}/manual-shed`,
                {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ watts })
                }
            );
            const data = await response.json();
            
            if (data.error) {
                throw new Error(data.error);
            }
            
            // Refresh devices
            await get().fetchNodeDevices(nodeId);
            
            return data;
        } catch (error) {
            set({ error: error.message, loading: false });
            throw error;
        }
    },

    // Get device status for a node
    getNodeDevices: (nodeId) => {
        return get().devices[nodeId] || [];
    }
}));