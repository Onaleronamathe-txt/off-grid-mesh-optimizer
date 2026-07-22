import axios from 'axios';

const API_BASE = 'http://localhost:8000/api';

const api = axios.create({
    baseURL: API_BASE,
    headers: {
        'Content-Type': 'application/json',
    },
});

// Simulation endpoints
export const simulationAPI = {
    // Start a new simulation
    start: async (numNodes = 5, hours = 24) => {
        try {
            const response = await api.post('/simulation/start', null, {
                params: { num_nodes: numNodes, hours: hours }
            });
            return response.data;
        } catch (error) {
            console.error('Failed to start simulation:', error);
            throw error;
        }
    },

    // Get current simulation status
    getStatus: async () => {
        try {
            const response = await api.get('/simulation/status');
            return response.data;
        } catch (error) {
            console.error('Failed to get simulation status:', error);
            throw error;
        }
    },

    // Get simulation report
    getReport: async () => {
        try {
            const response = await api.get('/simulation/report');
            return response.data;
        } catch (error) {
            console.error('Failed to get simulation report:', error);
            throw error;
        }
    },

    // Stop the simulation
    stop: async () => {
        try {
            const response = await api.post('/simulation/stop');
            return response.data;
        } catch (error) {
            console.error('Failed to stop simulation:', error);
            throw error;
        }
    },

    // Health check
    healthCheck: async () => {
        try {
            const response = await api.get('/health');
            return response.data;
        } catch (error) {
            console.error('Health check failed:', error);
            throw error;
        }
    }
};

export default api;