/**
 * IoT Service - Frontend API client for IoT operations
 * Handles device registration, configuration, and data fetching
 * 
 * FIXED: Using import.meta.env for Vite compatibility
 * COMPLETE: All methods included
 */
import axios from 'axios';

// FIX: Use import.meta.env instead of process.env (Vite requirement)
const API_BASE = import.meta.env.VITE_REACT_APP_API_URL || 'http://localhost:8000';

/**
 * Victron Energy device configuration builder
 * @param {Object} options - Configuration options
 * @returns {Object} Victron device config
 */
export const createVictronConfig = (options = {}) => ({
  device_id: options.device_id || `victron_bmv_${Date.now()}`,
  device_type: 'victron_bmv',
  enabled: options.enabled !== false,
  location: options.location || 'Unnamed Location',
  mesh_node_id: options.mesh_node_id || null,
  retry_attempts: options.retry_attempts || 3,
  retry_delay: options.retry_delay || 5,
  timeout: options.timeout || 10,
  victron: {
    vrm_portal_id: options.vrm_portal_id,
    vrm_auth_token: options.vrm_auth_token,
    poll_interval: options.poll_interval || 30,
  },
});

/**
 * SolarEdge device configuration builder
 */
export const createSolarEdgeConfig = (options = {}) => ({
  device_id: options.device_id || `solaredge_inv_${Date.now()}`,
  device_type: 'solaredge_inverter',
  enabled: options.enabled !== false,
  location: options.location || 'Unnamed Location',
  mesh_node_id: options.mesh_node_id || null,
  retry_attempts: options.retry_attempts || 3,
  retry_delay: options.retry_delay || 5,
  timeout: options.timeout || 10,
  solaredge: {
    site_id: options.site_id,
    api_key: options.api_key,
    poll_interval: options.poll_interval || 300,
  },
});

/**
 * Shelly device configuration builder
 */
export const createShellyConfig = (options = {}) => ({
  device_id: options.device_id || `shelly_${options.ip_address || 'unknown'}`,
  device_type: 'shelly_relay',
  enabled: options.enabled !== false,
  location: options.location || 'Unnamed Location',
  mesh_node_id: options.mesh_node_id || null,
  retry_attempts: options.retry_attempts || 3,
  retry_delay: options.retry_delay || 5,
  timeout: options.timeout || 10,
  shelly: {
    device_id: options.device_id || `shelly_${Date.now()}`,
    ip_address: options.ip_address,
    username: options.username || null,
    password: options.password || null,
    poll_interval: options.poll_interval || 10,
  },
});

/**
 * Alert rule configuration builder
 */
export const createAlertRule = (options = {}) => ({
  rule_id: options.rule_id || `rule_${Date.now()}`,
  device_id: options.device_id,
  condition: options.condition,
  severity: options.severity || 'warning',
  message: options.message,
  enabled: options.enabled !== false,
});

// ============ API CALLS ============

const iotService = {
  /**
   * Get list of all registered devices
   * REQUIRED METHOD
   */
  async getDevices() {
    try {
      console.log('[iotService] Fetching devices...');
      const response = await axios.get(`${API_BASE}/api/iot/devices/list`);
      console.log('[iotService] Devices fetched:', response.data.total_devices);
      return response.data;
    } catch (error) {
      console.error('[iotService] getDevices error:', error);
      throw new Error(
        error.response?.data?.detail ||
        error.message ||
        'Failed to fetch devices'
      );
    }
  },

  /**
   * Alias for getDevices for backwards compatibility
   */
  async listDevices() {
    return this.getDevices();
  },

  /**
   * Register a new device with the backend
   * @param {Object} config - Device configuration object
   * @returns {Promise} Registration response
   */
  async registerDevice(config) {
    try {
      console.log('[iotService] Registering device:', config.device_id);
      
      const response = await axios.post(
        `${API_BASE}/api/iot/devices/register`,
        config
      );
      
      console.log('[iotService] Device registered:', response.data);
      return response.data;
    } catch (error) {
      console.error('[iotService] Register error:', error);
      throw new Error(
        error.response?.data?.detail ||
        error.message ||
        'Failed to register device'
      );
    }
  },

  /**
   * Get latest reading for a specific device
   * @param {string} deviceId - Device ID
   * @returns {Promise} Latest device reading
   */
  async getDeviceReading(deviceId) {
    try {
      const response = await axios.get(
        `${API_BASE}/api/iot/devices/${deviceId}`
      );
      return response.data;
    } catch (error) {
      console.error(`[iotService] Get device error (${deviceId}):`, error);
      throw new Error(
        error.response?.data?.detail ||
        error.message ||
        'Failed to get device reading'
      );
    }
  },

  /**
   * Start polling a device
   * @param {string} deviceId - Device ID to start polling
   * @returns {Promise}
   */
  async startPolling(deviceId) {
    try {
      console.log(`[iotService] Starting polling: ${deviceId}`);
      
      const response = await axios.post(
        `${API_BASE}/api/iot/devices/${deviceId}/polling/start`
      );
      
      return response.data;
    } catch (error) {
      console.error(`[iotService] Start polling error (${deviceId}):`, error);
      throw new Error(
        error.response?.data?.detail ||
        error.message ||
        'Failed to start polling'
      );
    }
  },

  /**
   * Stop polling a device
   * @param {string} deviceId - Device ID to stop polling
   * @returns {Promise}
   */
  async stopPolling(deviceId) {
    try {
      console.log(`[iotService] Stopping polling: ${deviceId}`);
      
      const response = await axios.post(
        `${API_BASE}/api/iot/devices/${deviceId}/polling/stop`
      );
      
      return response.data;
    } catch (error) {
      console.error(`[iotService] Stop polling error (${deviceId}):`, error);
      throw new Error(
        error.response?.data?.detail ||
        error.message ||
        'Failed to stop polling'
      );
    }
  },

  /**
   * Create an alert rule
   * @param {Object} rule - Alert rule configuration
   * @returns {Promise}
   */
  async createAlertRule(rule) {
    try {
      console.log('[iotService] Creating alert rule:', rule.rule_id);
      
      const response = await axios.post(
        `${API_BASE}/api/iot/alerts/rules`,
        rule
      );
      
      return response.data;
    } catch (error) {
      console.error('[iotService] Create alert rule error:', error);
      throw new Error(
        error.response?.data?.detail ||
        error.message ||
        'Failed to create alert rule'
      );
    }
  },

  /**
   * Get active alerts
   * @returns {Promise} List of active alerts
   */
  async getActiveAlerts() {
    try {
      const response = await axios.get(`${API_BASE}/api/iot/alerts/active`);
      return response.data;
    } catch (error) {
      console.error('[iotService] Get alerts error:', error);
      throw new Error(
        error.response?.data?.detail ||
        error.message ||
        'Failed to fetch alerts'
      );
    }
  },

  /**
   * Acknowledge an alert
   * @param {string} alertId - Alert ID to acknowledge
   * @param {string} acknowledgedBy - User identifier
   * @returns {Promise}
   */
  async acknowledgeAlert(alertId, acknowledgedBy = 'user') {
    try {
      const response = await axios.post(
        `${API_BASE}/api/iot/alerts/${alertId}/acknowledge`,
        { acknowledged_by: acknowledgedBy }
      );
      
      return response.data;
    } catch (error) {
      console.error(`[iotService] Acknowledge alert error (${alertId}):`, error);
      throw new Error(
        error.response?.data?.detail ||
        error.message ||
        'Failed to acknowledge alert'
      );
    }
  },

  /**
   * Get device summary and statistics
   * @param {string} deviceId - Device ID
   * @returns {Promise} Device summary with stats
   */
  async getDeviceSummary(deviceId) {
    try {
      const response = await axios.get(
        `${API_BASE}/api/iot/analytics/device/${deviceId}/summary`
      );
      
      return response.data;
    } catch (error) {
      console.error('[iotService] Get device summary error:', error);
      throw new Error(
        error.response?.data?.detail ||
        error.message ||
        'Failed to get device summary'
      );
    }
  },

  /**
   * Get dashboard summary (all devices)
   * @returns {Promise} Overall system statistics
   */
  async getDashboardSummary() {
    try {
      const response = await axios.get(
        `${API_BASE}/api/iot/analytics/all/dashboard`
      );
      
      return response.data;
    } catch (error) {
      console.error('[iotService] Get dashboard error:', error);
      throw new Error(
        error.response?.data?.detail ||
        error.message ||
        'Failed to get dashboard summary'
      );
    }
  },

  /**
   * Validate Victron credentials by attempting connection
   * @param {string} vrmPortalId - VRM Portal ID
   * @param {string} vrmAuthToken - VRM Auth Token
   * @returns {Promise<boolean>} True if connection successful
   */
  async validateVictronCredentials(vrmPortalId, vrmAuthToken) {
    try {
      const testConfig = createVictronConfig({
        device_id: 'test_victron_validation',
        vrm_portal_id: vrmPortalId,
        vrm_auth_token: vrmAuthToken,
        poll_interval: 10,
      });

      await this.registerDevice(testConfig);
      return true;
    } catch (error) {
      console.warn('[iotService] Victron validation failed:', error.message);
      return false;
    }
  },

  /**
   * Validate SolarEdge credentials
   */
  async validateSolarEdgeCredentials(siteId, apiKey) {
    try {
      const testConfig = createSolarEdgeConfig({
        device_id: 'test_solaredge_validation',
        site_id: siteId,
        api_key: apiKey,
        poll_interval: 300,
      });

      await this.registerDevice(testConfig);
      return true;
    } catch (error) {
      console.warn('[iotService] SolarEdge validation failed:', error.message);
      return false;
    }
  },

  /**
   * Validate Shelly device by IP
   */
  async validateShellyDevice(ipAddress) {
    try {
      const testConfig = createShellyConfig({
        ip_address: ipAddress,
        poll_interval: 10,
      });

      await this.registerDevice(testConfig);
      return true;
    } catch (error) {
      console.warn(`[iotService] Shelly validation failed (${ipAddress}):`, error.message);
      return false;
    }
  },

  /**
   * Health check functions for backend connection
   */
  async healthCheck() {
    try {
      const response = await axios.get(`${API_BASE}/health`);
      return response.data;
    } catch (error) {
      console.error('[iotService] Health check failed:', error);
      return { status: 'offline' };
    }
  },

  async iotHealthCheck() {
    try {
      const response = await axios.get(`${API_BASE}/api/health`);
      return response.data;
    } catch (error) {
      console.error('[iotService] IoT health check failed:', error);
      return { status: 'offline', message: error.message };
    }
  },
};

export default iotService;