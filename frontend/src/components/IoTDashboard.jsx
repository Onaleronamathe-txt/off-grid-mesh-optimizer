/**
 * IoT Dashboard Component
 * Displays all registered devices with real-time monitoring
 * Features:
 * - Device list with status indicators
 * - Real-time battery/solar/load data
 * - Alert notifications
 * - Device registration form
 */

import React, { useEffect, useState } from 'react';
import iotService from '../services/iotService';
import './IoTDashboard.css';

const IoTDashboard = () => {
  const [devices, setDevices] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showRegisterForm, setShowRegisterForm] = useState(false);
  const [selectedDevice, setSelectedDevice] = useState(null);
  const [dashboardSummary, setDashboardSummary] = useState(null);

  // ============ FETCH DEVICES ============

  const fetchDevices = async () => {
    try {
      setIsLoading(true);
      const data = await iotService.getDevices();
      setDevices(data.devices || []);
      setError(null);
    } catch (err) {
      console.error('Error fetching devices:', err);
      setError('Failed to load IoT devices');
      setDevices([]);
    } finally {
      setIsLoading(false);
    }
  };

  // ============ FETCH DASHBOARD SUMMARY ============

  const fetchDashboardSummary = async () => {
    try {
      const data = await iotService.getDashboardSummary();
      setDashboardSummary(data);
    } catch (err) {
      console.error('Error fetching dashboard summary:', err);
    }
  };

  // ============ FETCH ALERTS ============

  const fetchAlerts = async () => {
    try {
      const data = await iotService.getActiveAlerts();
      setAlerts(data.alerts || []);
    } catch (err) {
      console.error('Error fetching alerts:', err);
    }
  };

  // ============ INITIALIZATION ============

  useEffect(() => {
    fetchDevices();
    fetchDashboardSummary();
    fetchAlerts();

    // Refresh every 30 seconds
    const interval = setInterval(() => {
      fetchDevices();
      fetchDashboardSummary();
      fetchAlerts();
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  // ============ RENDER FUNCTIONS ============

  const renderDeviceCard = (device) => {
    const reading = device.last_reading;

    return (
      <div
        key={device.device_id}
        className="iot-device-card"
        style={{
          borderLeftColor: getStatusColor(device.status),
        }}
      >
        {/* Header */}
        <div className="iot-device-header">
          <div>
            <h3 className="iot-device-name">{device.device_id}</h3>
            {device.location && (
              <p className="iot-device-location">{device.location}</p>
            )}
          </div>
          <div className="iot-status-badge">
            <div
              className="iot-status-dot"
              style={{
                backgroundColor: getStatusColor(device.status),
              }}
            />
            <span>{device.status}</span>
          </div>
        </div>

        {/* Data Display */}
        {reading ? (
          <div className="iot-device-data">
            {/* Battery Data */}
            {reading.battery && (
              <div className="iot-data-section">
                <h4 className="iot-data-title">🔋 Battery</h4>
                <div className="iot-data-grid">
                  <div className="iot-data-item">
                    <span className="iot-data-label">SoC:</span>
                    <span className="iot-data-value">{reading.battery.soc.toFixed(1)}%</span>
                    <div className="iot-progress-bar">
                      <div
                        className="iot-progress-fill"
                        style={{
                          width: `${reading.battery.soc}%`,
                          backgroundColor: getBatteryColor(reading.battery.soc),
                        }}
                      />
                    </div>
                  </div>
                  <div className="iot-data-item">
                    <span className="iot-data-label">Voltage:</span>
                    <span className="iot-data-value">{reading.battery.voltage.toFixed(1)}V</span>
                  </div>
                  <div className="iot-data-item">
                    <span className="iot-data-label">Current:</span>
                    <span className="iot-data-value">{reading.battery.current.toFixed(1)}A</span>
                  </div>
                  <div className="iot-data-item">
                    <span className="iot-data-label">Power:</span>
                    <span className="iot-data-value">{reading.battery.power.toFixed(1)}W</span>
                  </div>
                </div>
              </div>
            )}

            {/* Solar Data */}
            {reading.solar && (
              <div className="iot-data-section">
                <h4 className="iot-data-title">☀️ Solar</h4>
                <div className="iot-data-grid">
                  <div className="iot-data-item">
                    <span className="iot-data-label">Power:</span>
                    <span className="iot-data-value">{reading.solar.power.toFixed(1)}W</span>
                  </div>
                  <div className="iot-data-item">
                    <span className="iot-data-label">Voltage:</span>
                    <span className="iot-data-value">{reading.solar.voltage.toFixed(1)}V</span>
                  </div>
                  <div className="iot-data-item">
                    <span className="iot-data-label">Current:</span>
                    <span className="iot-data-value">{reading.solar.current.toFixed(1)}A</span>
                  </div>
                </div>
              </div>
            )}

            {/* Shelly Data */}
            {reading.shelly && (
              <div className="iot-data-section">
                <h4 className="iot-data-title">🔌 Shelly</h4>
                <div className="iot-data-grid">
                  <div className="iot-data-item">
                    <span className="iot-data-label">Device:</span>
                    <span className="iot-data-value">{reading.shelly.estimated_device}</span>
                  </div>
                  <div className="iot-data-item">
                    <span className="iot-data-label">Power:</span>
                    <span className="iot-data-value">{reading.shelly.power.toFixed(1)}W</span>
                  </div>
                  <div className="iot-data-item">
                    <span className="iot-data-label">Status:</span>
                    <span className="iot-data-value">{reading.shelly.output ? 'ON' : 'OFF'}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="iot-no-data">Waiting for data...</div>
        )}

        {/* Controls */}
        <div className="iot-device-controls">
          <button
            onClick={() => setSelectedDevice(device)}
            className="iot-btn iot-btn-secondary"
          >
            Details
          </button>
        </div>
      </div>
    );
  };

  const renderDashboardSummary = () => {
    if (!dashboardSummary) return null;

    return (
      <div className="iot-summary-grid">
        <div className="iot-summary-card">
          <div className="iot-summary-label">Total Devices</div>
          <div className="iot-summary-value">{dashboardSummary.devices.total}</div>
          <div className="iot-summary-subtext">
            {dashboardSummary.devices.online} online
          </div>
        </div>

        <div className="iot-summary-card">
          <div className="iot-summary-label">Avg Battery SoC</div>
          <div className="iot-summary-value">
            {dashboardSummary.energy.battery_avg_soc.toFixed(1)}%
          </div>
        </div>

        <div className="iot-summary-card">
          <div className="iot-summary-label">Solar Generation</div>
          <div className="iot-summary-value">
            {(dashboardSummary.energy.solar_generation_w / 1000).toFixed(1)}kW
          </div>
        </div>

        <div className="iot-summary-card">
          <div className="iot-summary-label">Total Load</div>
          <div className="iot-summary-value">
            {(dashboardSummary.energy.load_consumption_w / 1000).toFixed(1)}kW
          </div>
        </div>

        <div className="iot-summary-card">
          <div className="iot-summary-label">Active Alerts</div>
          <div className="iot-summary-value">{dashboardSummary.alerts.active}</div>
        </div>
      </div>
    );
  };

  const renderAlerts = () => {
    if (alerts.length === 0) {
      return <div className="iot-no-data">No active alerts</div>;
    }

    return (
      <div className="iot-alerts-list">
        {alerts.map((alert) => (
          <div
            key={alert.alert_id}
            className="iot-alert-item"
            style={{
              borderLeftColor: getSeverityColor(alert.severity),
            }}
          >
            <div className="iot-alert-header">
              <span className="iot-alert-severity">{alert.severity.toUpperCase()}</span>
              <span className="iot-alert-time">
                {new Date(alert.triggered_at).toLocaleTimeString()}
              </span>
            </div>
            <div className="iot-alert-message">{alert.message}</div>
            <div className="iot-alert-device">{alert.device_id}</div>
          </div>
        ))}
      </div>
    );
  };

  // ============ MAIN RENDER ============

  return (
    <div className="iot-dashboard-container">
      <div className="iot-dashboard-header">
        <h2 className="iot-dashboard-title">📊 IoT Devices</h2>
      </div>

      {error && <div className="iot-error-banner">{error}</div>}

      {isLoading && <div className="iot-loading-banner">Loading devices...</div>}

      {/* Dashboard Summary */}
      {renderDashboardSummary()}

      {/* Alerts Section */}
      {alerts.length > 0 && (
        <div className="iot-section">
          <h3 className="iot-section-title">⚠️ Active Alerts</h3>
          {renderAlerts()}
        </div>
      )}

      {/* Devices Section */}
      <div className="iot-section">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
          <h3 className="iot-section-title">Registered Devices</h3>
          <button
            onClick={() => setShowRegisterForm(!showRegisterForm)}
            className="iot-register-btn"
          >
            {showRegisterForm ? '✕ Hide' : '+ Register Device'}
          </button>
        </div>

        {showRegisterForm && (
          <RegisterDeviceForm
            onSuccess={() => {
              setShowRegisterForm(false);
              fetchDevices();
            }}
          />
        )}

        <div className="iot-devices-grid">
          {devices.length === 0 ? (
            <div className="iot-no-data">
              {isLoading ? 'Loading...' : 'No IoT devices registered'}
            </div>
          ) : (
            devices.map((device) => renderDeviceCard(device))
          )}
        </div>
      </div>

      {/* Device Details Modal */}
      {selectedDevice && (
        <DeviceDetailsModal
          device={selectedDevice}
          reading={selectedDevice.last_reading}
          onClose={() => setSelectedDevice(null)}
        />
      )}
    </div>
  );
};

// ============ UTILITY FUNCTIONS ============

const getStatusColor = (status) => {
  const colorMap = {
    online: '#4CAF50',
    offline: '#ff9800',
    error: '#f44336',
    initializing: '#2196F3',
  };
  return colorMap[status] || '#999';
};

const getSeverityColor = (severity) => {
  const colorMap = {
    info: '#2196F3',
    warning: '#ff9800',
    critical: '#f44336',
    emergency: '#8B0000',
  };
  return colorMap[severity] || '#999';
};

const getBatteryColor = (soc) => {
  if (soc > 70) return '#4CAF50';
  if (soc > 40) return '#ff9800';
  return '#f44336';
};

// ============ REGISTER DEVICE COMPONENT ============

const RegisterDeviceForm = ({ onSuccess }) => {
  const [deviceType, setDeviceType] = useState('victron_bmv');
  const [formData, setFormData] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setMessage('');

    try {
      let config;

      if (deviceType === 'victron_bmv') {
        config = {
          device_id: formData.device_id || `victron_bmv_${Date.now()}`,
          device_type: 'victron_bmv',
          enabled: true,
          location: formData.location || 'Unnamed',
          victron: {
            vrm_portal_id: formData.vrm_portal_id,
            vrm_auth_token: formData.vrm_auth_token,
            poll_interval: parseInt(formData.poll_interval) || 30,
          },
        };
      } else if (deviceType === 'solaredge_inverter') {
        config = {
          device_id: formData.device_id || `solaredge_${Date.now()}`,
          device_type: 'solaredge_inverter',
          enabled: true,
          location: formData.location || 'Unnamed',
          solaredge: {
            site_id: formData.site_id,
            api_key: formData.api_key,
            poll_interval: parseInt(formData.poll_interval) || 300,
          },
        };
      } else if (deviceType === 'shelly_relay') {
        config = {
          device_id: formData.device_id || `shelly_${Date.now()}`,
          device_type: 'shelly_relay',
          enabled: true,
          location: formData.location || 'Unnamed',
          shelly: {
            device_id: formData.device_id || `shelly_${Date.now()}`,
            ip_address: formData.ip_address,
            poll_interval: parseInt(formData.poll_interval) || 10,
          },
        };
      }

      await iotService.registerDevice(config);
      setMessage('✓ Device registered successfully!');
      setFormData({});
      setTimeout(() => onSuccess(), 1500);
    } catch (err) {
      setMessage(`✗ Error: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="iot-form">
      <h3>Register New IoT Device</h3>

      <select
        value={deviceType}
        onChange={(e) => setDeviceType(e.target.value)}
        className="iot-input"
        style={{ marginBottom: '10px' }}
      >
        <option value="victron_bmv">Victron BMV (Battery Monitor)</option>
        <option value="solaredge_inverter">SolarEdge Inverter</option>
        <option value="shelly_relay">Shelly Smart Relay</option>
      </select>

      <input
        type="text"
        placeholder="Location (e.g., Shack A)"
        value={formData.location || ''}
        onChange={(e) => setFormData({ ...formData, location: e.target.value })}
        className="iot-input"
      />

      {deviceType === 'victron_bmv' && (
        <>
          <input
            type="text"
            placeholder="VRM Portal ID"
            value={formData.vrm_portal_id || ''}
            onChange={(e) =>
              setFormData({ ...formData, vrm_portal_id: e.target.value })
            }
            className="iot-input"
            required
          />
          <input
            type="password"
            placeholder="VRM Auth Token"
            value={formData.vrm_auth_token || ''}
            onChange={(e) =>
              setFormData({ ...formData, vrm_auth_token: e.target.value })
            }
            className="iot-input"
            required
          />
          <input
            type="number"
            placeholder="Poll Interval (seconds)"
            value={formData.poll_interval || 30}
            onChange={(e) => setFormData({ ...formData, poll_interval: e.target.value })}
            className="iot-input"
            min="5"
            max="3600"
          />
        </>
      )}

      {deviceType === 'solaredge_inverter' && (
        <>
          <input
            type="text"
            placeholder="Site ID"
            value={formData.site_id || ''}
            onChange={(e) => setFormData({ ...formData, site_id: e.target.value })}
            className="iot-input"
            required
          />
          <input
            type="password"
            placeholder="API Key"
            value={formData.api_key || ''}
            onChange={(e) => setFormData({ ...formData, api_key: e.target.value })}
            className="iot-input"
            required
          />
        </>
      )}

      {deviceType === 'shelly_relay' && (
        <>
          <input
            type="text"
            placeholder="Shelly IP Address (e.g., 192.168.1.100)"
            value={formData.ip_address || ''}
            onChange={(e) => setFormData({ ...formData, ip_address: e.target.value })}
            className="iot-input"
            required
          />
          <input
            type="number"
            placeholder="Poll Interval (seconds)"
            value={formData.poll_interval || 10}
            onChange={(e) => setFormData({ ...formData, poll_interval: e.target.value })}
            className="iot-input"
            min="5"
            max="300"
          />
        </>
      )}

      <button
        type="submit"
        disabled={isSubmitting}
        className="iot-btn iot-btn-primary"
        style={{
          width: '100%',
          opacity: isSubmitting ? 0.5 : 1,
        }}
      >
        {isSubmitting ? 'Registering...' : 'Register Device'}
      </button>

      {message && (
        <div
          className="iot-message"
          style={{
            color: message.includes('Error') ? '#f44336' : '#4CAF50',
          }}
        >
          {message}
        </div>
      )}
    </form>
  );
};

// ============ DEVICE DETAILS MODAL ============

const DeviceDetailsModal = ({ device, reading, onClose }) => {
  return (
    <div className="iot-modal">
      <div className="iot-modal-content">
        <button onClick={onClose} className="iot-close-btn">
          ✕
        </button>

        <h2>{device.device_id}</h2>

        <div className="iot-details-grid">
          <div>
            <strong>Type:</strong> {device.device_type}
          </div>
          <div>
            <strong>Location:</strong> {device.location || 'N/A'}
          </div>
          <div>
            <strong>Status:</strong> {device.status}
          </div>
          <div>
            <strong>Last Update:</strong>{' '}
            {reading?.timestamp
              ? new Date(reading.timestamp).toLocaleString()
              : 'N/A'}
          </div>
        </div>

        {reading && (
          <div className="iot-raw-data-section">
            <h3>Raw Data (JSON)</h3>
            <pre className="iot-code-block">
              {JSON.stringify(reading, null, 2)}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
};

export default IoTDashboard;