import axios from 'axios';

const API_BASE = 'http://localhost:8000/api';

const api = axios.create({
    baseURL: API_BASE,
    timeout: 10000,
    headers: {
        'Content-Type': 'application/json',
    }
});

export const simulationAPI = {
    start: async (numNodes = 9, hours = 24) => {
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

    getStatus: async () => {
        try {
            const response = await api.get('/simulation/status');
            return response.data;
        } catch (error) {
            console.error('Failed to get status:', error);
            throw error;
        }
    },

    pause: async () => {
        try {
            const response = await api.post('/simulation/pause');
            return response.data;
        } catch (error) {
            console.error('Failed to pause:', error);
            throw error;
        }
    },

    resume: async () => {
        try {
            const response = await api.post('/simulation/resume');
            return response.data;
        } catch (error) {
            console.error('Failed to resume:', error);
            throw error;
        }
    },

    stop: async () => {
        try {
            const response = await api.post('/simulation/stop');
            return response.data;
        } catch (error) {
            console.error('Failed to stop:', error);
            throw error;
        }
    }
};

export default api;