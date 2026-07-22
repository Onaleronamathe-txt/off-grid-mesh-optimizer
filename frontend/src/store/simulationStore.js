import { create } from 'zustand';
import { simulationAPI } from '../services/api';

export const useSimulationStore = create((set, get) => ({
    // State
    isRunning: false,
    nodes: [],
    currentHour: 0,
    numNodes: 5,
    totalHours: 24,
    error: null,
    loading: false,

    // Actions
    setLoading: (loading) => set({ loading }),
    setError: (error) => set({ error }),
    setNodes: (nodes) => set({ nodes }),
    setIsRunning: (isRunning) => set({ isRunning }),
    setCurrentHour: (hour) => set({ currentHour: hour }),

    // Start simulation
    startSimulation: async (numNodes = 5, hours = 24) => {
        set({ loading: true, error: null });
        try {
            const result = await simulationAPI.start(numNodes, hours);
            set({
                isRunning: true,
                nodes: result.nodes || [],
                numNodes: numNodes,
                totalHours: hours,
                error: null,
                loading: false
            });
            return result;
        } catch (error) {
            set({ 
                error: error.message || 'Failed to start simulation',
                loading: false 
            });
            throw error;
        }
    },

    // Update status (poll from backend)
    updateStatus: async () => {
        try {
            const result = await simulationAPI.getStatus();
            if (result.status === 'running') {
                set({
                    nodes: result.nodes || [],
                    currentHour: result.current_hour || 0,
                    isRunning: true
                });
            } else if (result.status === 'not_running') {
                set({ isRunning: false });
            }
            return result;
        } catch (error) {
            set({ error: error.message });
            throw error;
        }
    },

    // Stop simulation
    stopSimulation: async () => {
        set({ loading: true });
        try {
            await simulationAPI.stop();
            set({ 
                isRunning: false, 
                nodes: [], 
                currentHour: 0,
                loading: false
            });
        } catch (error) {
            set({ 
                error: error.message || 'Failed to stop simulation',
                loading: false
            });
            throw error;
        }
    },

    // Reset state
    reset: () => set({
        isRunning: false,
        nodes: [],
        currentHour: 0,
        error: null,
        loading: false
    })
}));