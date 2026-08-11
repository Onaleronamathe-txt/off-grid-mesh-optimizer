import React, { useEffect, useState } from 'react';
import { useIoTDevices } from '../hooks/useIoTDevices';
import iotService from '../services/iotService';
import './IoTDashboard.css';

const IoTDashboard = () => {
  const {
    devices,
    readings,
    alerts,
    isConnected,
    isLoading,
    error,
    subscribeToDevice,
    startPolling,
    stopPolling,
    acknowledgeAlert,
    getDashboardSummary,
  } = useIoTDevices();

  const [dashboardSummary, setDashboardSummary] = useState(null);
  const [selectedDevice, setSelectedDevice] = useState(null);
  const [showRegisterForm, setShowRegisterForm] = useState(false);

  // ============ FETCH DASHBOARD SUMMARY ============

  useEffect(() => {
    const fetchSummary = async () => {
      try {
        const summary = await getDashboardSummary();
        setDashboardSummary(summary);
      } catch (err) {
        console.error('Failed to fetch dashboard summary:', err);
      }
    };

    // Fetch immediately and then every 30 seconds
    fetchSummary();
    const interval = setInterval(fetchSummary, 30000);

    return () => clearInterval(interval);
  }, [getDashboardSummary]);

  // ============ SUBSCRIBE TO DEVICES ============

  useEffect(() => {
    devices.forEach((device) => {
      subscribeToDevice(device.device_id);
    });
  }, [devices, subscribeToDevice]);

  // ============ RENDER FUNCTIONS ============

  const renderConnectionStatus = () => {
    return (
      <div className="iot-status-bar">
        <div
          className="iot-status-indicator"
          style={{
            backgroundColor: isConnected ? '#4CAF50' : '#f44336',
          }}
        />
        <span className="iot-status-text">
          {isConnected ? 'Connected' : 'Disconnected'}
        </span>
      </div>
    );
  };

  const renderAlerts = () => {
    const unacknowledgedAlerts = alerts.filter((a) => !a.acknowledged);

    if (unacknowledgedAlerts.length === 0) {
      return <div className="iot-no-data">No active alerts</div>;
    }

    return (
      <div className="iot-alerts-list">
        {unacknowledgedAlerts.map((alert) => (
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
            <button
              onClick={() => acknowledgeAlert(alert.alert_id)}
              className="iot-acknowledge-btn"
            >
              Acknowledge
            </button>
          </div>
        ))}
      </div>
    );
  };

  const renderDeviceCard = (device) => {
    const reading = readings[device.device_id];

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
            {reading.battery && renderBatteryData(reading.battery)}

            {/* Solar Data */}
            {reading.solar && renderSolarData(reading.solar)}

            {/* Load Data */}
            {reading.load && renderLoadData(reading.load)}

            {/* Shelly Data */}
            {reading.shelly && renderShellyData(reading.shelly)}
          </div>
        ) : (
          <div className="iot-no-data">Waiting for data...</div>
        )}

        {/* Error Display */}
        {reading?.status === 'error' && reading.error_message && (
          <div className="iot-error-message">{reading.error_message}</div>
        )}

        {/* Controls */}
        <div className="iot-device-controls">
          <button
            onClick={() => startPolling(device.device_id)}
            className="iot-btn iot-btn-primary"
          >
            Start Polling
          </button>
          <button
            onClick={() => stopPolling(device.device_id)}
            className="iot-btn iot-btn-danger"
          >
            Stop Polling
          </button>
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

  const renderBatteryData = (battery) => (
    <div className="iot-data-section">
      <h4 className="iot-data-title">🔋 Battery</h4>
      <div className="iot-data-grid">
        <div className="iot-data-item">
          <span className="iot-data-label">SoC:</span>
          <span className="iot-data-value">{battery.soc.toFixed(1)}%</span>
          <div className="iot-progress-bar">
            <div
              className="iot-progress-fill"
              style={{
                width: `${battery.soc}%`,
                backgroundColor: getBatteryColor(battery.soc),
              }}
            />
          </div>
        </div>
        <div className="iot-data-item">
          <span className="iot-data-label">Voltage:</span>
          <span className="iot-data-value">{battery.voltage.toFixed(1)}V</span>
        </div>
        <div className="iot-data-item">
          <span className="iot-data-label">Current:</span>
          <span className="iot-data-value">{battery.current.toFixed(1)}A</span>
        </div>
        <div className="iot-data-item">
          <span className="iot-data-label">Power:</span>
          <span className="iot-data-value">{battery.power.toFixed(1)}W</span>
        </div>
        {battery.temperature && (
          <div className="iot-data-item">
            <span className="iot-data-label">Temp:</span>
            <span className="iot-data-value">{battery.temperature.toFixed(1)}°C</span>
          </div>
        )}
      </div>
    </div>
  );

  const renderSolarData = (solar) => (
    <div className="iot-data-section">
      <h4 className="iot-data-title">☀️ Solar</h4>
      <div className="iot-data-grid">
        <div className="iot-data-item">
          <span className="iot-data-label">Power:</span>
          <span className="iot-data-value">{solar.power.toFixed(1)}W</span>
        </div>
        <div className="iot-data-item">
          <span className="iot-data-label">Voltage:</span>
          <span className="iot-data-value">{solar.voltage.toFixed(1)}V</span>
        </div>
        <div className="iot-data-item">
          <span className="iot-data-label">Current:</span>
          <span className="iot-data-value">{solar.current.toFixed(1)}A</span>
        </div>
        {solar.panel_power && (
          <div className="iot-data-item">
            <span className="iot-data-label">Panel Power:</span>
            <span className="iot-data-value">{solar.panel_power.toFixed(1)}W</span>
          </div>
        )}
        {solar.daily_yield && (
          <div className="iot-data-item">
            <span className="iot-data-label">Daily Yield:</span>
            <span className="iot-data-value">{solar.daily_yield.toFixed(2)}kWh</span>
          </div>
        )}
      </div>
    </div>
  );

  const renderLoadData = (load) => (
    <div className="iot-data-section">
      <h4 className="iot-data-title">⚡ Load</h4>
      <div className="iot-data-grid">
        <div className="iot-data-item">
          <span className="iot-data-label">Power:</span>
          <span className="iot-data-value">{load.power.toFixed(1)}W</span>
        </div>
        <div className="iot-data-item">
          <span className="iot-data-label">Voltage:</span>
          <span className="iot-data-value">{load.voltage.toFixed(1)}V</span>
        </div>
        <div className="iot-data-item">
          <span className="iot-data-label">Current:</span>
          <span className="iot-data-value">{load.current.toFixed(1)}A</span>
        </div>
        {load.power_factor && (
          <div className="iot-data-item">
            <span className="iot-data-label">PF:</span>
            <span className="iot-data-value">{load.power_factor.toFixed(2)}</span>
          </div>
        )}
      </div>
    </div>
  );

  const renderShellyData = (shelly) => (
    <div className="iot-data-section">
      <h4 className="iot-data-title">🔌 Shelly Device</h4>
      <div className="iot-data-grid">
        <div className="iot-data-item">
          <span className="iot-data-label">Device:</span>
          <span className="iot-data-value">{shelly.estimated_device}</span>
        </div>
        <div className="iot-data-item">
          <span className="iot-data-label">Power:</span>
          <span className="iot-data-value">{shelly.power.toFixed(1)}W</span>
        </div>
        <div className="iot-data-item">
          <span className="iot-data-label">Status:</span>
          <span className="iot-data-value">{shelly.output ? 'ON' : 'OFF'}</span>
        </div>
        <div className="iot-data-item">
          <span className="iot-data-label">Temperature:</span>
          <span className="iot-data-value">{shelly.temperature.toFixed(1)}°C</span>
        </div>
      </div>
    </div>
  );

  const renderDashboardSummary = () => {
    if (!dashboardSummary) return null;

    return (
      <div className="iot-summary-grid">
        <div className="iot-summary-card">
          <div className="iot-summary-label">Total Devices</div>
          <div className="iot-summary-value">{dashboardSummary.devices.total}</div>
          <div className="iot-summary-subtext">
            {dashboardSummary.devices.online} online,{' '}
            {dashboardSummary.devices.offline} offline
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
          <div className="iot-summary-label">Avg Battery SoC</div>
          <div className="iot-summary-value">
            {dashboardSummary.energy.battery_avg_soc.toFixed(1)}%
          </div>
        </div>

        <div className="iot-summary-card">
          <div className="iot-summary-label">Active Alerts</div>
          <div className="iot-summary-value">{dashboardSummary.alerts.active}</div>
        </div>
      </div>
    );
  };

  // ============ MAIN RENDER ============

  return (
    <div className="iot-dashboard-container">
      <div className="iot-dashboard-header">
        <h1 className="iot-dashboard-title">Real-Time IoT Monitoring Dashboard</h1>
        {renderConnectionStatus()}
      </div>

      {error && <div className="iot-error-banner">{error}</div>}

      {isLoading && <div className="iot-loading-banner">Loading...</div>}

      {/* Dashboard Summary */}
      {renderDashboardSummary()}

      {/* Alerts Section */}
      <div className="iot-section">
        <h2 className="iot-section-title">⚠️ Alerts</h2>
        {renderAlerts()}
      </div>

      {/* Devices Section */}
      <div className="iot-section">
        <h2 className="iot-section-title">📊 Devices</h2>
        <div className="iot-devices-grid">
          {devices.length === 0 ? (
            <div className="iot-no-data">No devices registered</div>
          ) : (
            devices.map((device) => renderDeviceCard(device))
          )}
        </div>
      </div>

      {/* Register Button */}
      <button
        onClick={() => setShowRegisterForm(!showRegisterForm)}
        className="iot-register-btn"
      >
        {showRegisterForm ? 'Hide Form' : '+ Register Device'}
      </button>

      {showRegisterForm && (
        <RegisterDeviceForm onSuccess={() => setShowRegisterForm(false)} />
      )}

      {/* Device Details Modal */}
      {selectedDevice && (
        <DeviceDetailsModal
          device={selectedDevice}
          reading={readings[selectedDevice.device_id]}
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

    try {
      let config;

      if (deviceType === 'victron_bmv') {
        config = {
          device_id: formData.device_id || `victron_bmv_${Date.now()}`,
          device_type: 'victron_bmv',
          enabled: true,
          location: formData.location,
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
          location: formData.location,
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
          location: formData.location,
          shelly: {
            device_id: formData.device_id || `shelly_${Date.now()}`,
            ip_address: formData.ip_address,
            poll_interval: parseInt(formData.poll_interval) || 10,
          },
        };
      }

      await iotService.registerDevice(config);
      setMessage('Device registered successfully!');
      setTimeout(() => onSuccess(), 1500);
    } catch (err) {
      setMessage(`Error: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="iot-form">
      <h3>Register New Device</h3>

      <select
        value={deviceType}
        onChange={(e) => setDeviceType(e.target.value)}
        className="iot-input"
      >
        <option value="victron_bmv">Victron BMV (Battery Monitor)</option>
        <option value="solaredge_inverter">SolarEdge Inverter</option>
        <option value="shelly_relay">Shelly Relay</option>
      </select>

      <input
        type="text"
        placeholder="Location (e.g., Shack A)"
        value={formData.location || ''}
        onChange={(e) =>
          setFormData({ ...formData, location: e.target.value })
        }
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
            onChange={(e) =>
              setFormData({ ...formData, poll_interval: e.target.value })
            }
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
            onChange={(e) =>
              setFormData({ ...formData, site_id: e.target.value })
            }
            className="iot-input"
            required
          />
          <input
            type="password"
            placeholder="API Key"
            value={formData.api_key || ''}
            onChange={(e) =>
              setFormData({ ...formData, api_key: e.target.value })
            }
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
            onChange={(e) =>
              setFormData({ ...formData, ip_address: e.target.value })
            }
            className="iot-input"
            required
          />
          <input
            type="number"
            placeholder="Poll Interval (seconds)"
            value={formData.poll_interval || 10}
            onChange={(e) =>
              setFormData({ ...formData, poll_interval: e.target.value })
            }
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
          opacity: isSubmitting ? 0.5 : 1,
          width: '100%',
        }}
      >
        {isSubmitting ? 'Registering...' : 'Register Device'}
      </button>

      {message && <div className="iot-message">{message}</div>}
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
          {device.consecutive_failures > 0 && (
            <div>
              <strong>Consecutive Failures:</strong> {device.consecutive_failures}
            </div>
          )}
          {device.last_error && (
            <div>
              <strong>Last Error:</strong> {device.last_error}
            </div>
          )}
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