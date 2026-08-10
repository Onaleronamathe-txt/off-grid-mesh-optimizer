"""
IoT Device Models - Type-safe data structures for all IoT devices
Pydantic ensures data validation before storing/transmitting
"""

from pydantic import BaseModel, Field, validator
from typing import Optional, Dict, Any, List
from datetime import datetime
from enum import Enum


# ============ ENUMS ============

class DeviceType(str, Enum):
    """Supported IoT device types"""
    VICTRON_BMV = "victron_bmv"  # Battery Monitor
    VICTRON_MPPT = "victron_mppt"  # Solar Charger
    VICTRON_MULTIPLUS = "victron_multiplus"  # Inverter/Charger
    SOLAREDGE_INVERTER = "solaredge_inverter"
    SHELLY_RELAY = "shelly_relay"
    MODBUS_RTU = "modbus_rtu"
    MODBUS_TCP = "modbus_tcp"
    GENERIC_SENSOR = "generic_sensor"


class DeviceStatus(str, Enum):
    """Device connection status"""
    ONLINE = "online"
    OFFLINE = "offline"
    ERROR = "error"
    INITIALIZING = "initializing"


class AlertSeverity(str, Enum):
    """Alert severity levels"""
    INFO = "info"
    WARNING = "warning"
    CRITICAL = "critical"
    EMERGENCY = "emergency"


#  BATTERY DATA 

class BatteryReading(BaseModel):
    """Battery Monitor Data (e.g., Victron BMV)"""
    voltage: float = Field(..., ge=0, le=1000, description="Battery voltage (V)")
    current: float = Field(..., description="Battery current (A), negative = discharge")
    power: float = Field(..., description="Battery power (W)")
    soc: float = Field(..., ge=0, le=100, description="State of Charge (%)")
    temperature: Optional[float] = Field(None, description="Battery temperature (°C)")
    time_to_go: Optional[int] = Field(None, description="Time until discharge (seconds)")
    consumed_ah: Optional[float] = Field(None, description="Consumed Amp-hours")
    health: Optional[float] = Field(None, ge=0, le=100, description="Battery health (%)")
    
    class Config:
        example = {
            "voltage": 48.2,
            "current": -5.3,
            "power": -254.86,
            "soc": 85.5,
            "temperature": 32.1,
            "time_to_go": 14400,
            "consumed_ah": 150.2,
            "health": 95.0
        }


#  SOLAR DATA 

class SolarReading(BaseModel):
    """Solar Charger/Inverter Data (e.g., Victron MPPT, SolarEdge)"""
    voltage: float = Field(..., ge=0, description="Output voltage (V)")
    current: float = Field(..., ge=0, description="Output current (A)")
    power: float = Field(..., ge=0, description="Output power (W)")
    panel_voltage: Optional[float] = Field(None, ge=0, description="Panel voltage (V)")
    panel_power: Optional[float] = Field(None, ge=0, description="Panel power (W)")
    daily_yield: Optional[float] = Field(None, ge=0, description="Daily energy (kWh)")
    efficiency: Optional[float] = Field(None, ge=0, le=100, description="Efficiency (%)")
    
    class Config:
        example = {
            "voltage": 48.5,
            "current": 12.3,
            "power": 595.05,
            "panel_voltage": 65.2,
            "panel_power": 640.0,
            "daily_yield": 8.45,
            "efficiency": 92.8
        }


#  INVERTER DATA 

class InverterReading(BaseModel):
    """AC Inverter/Charger Data"""
    voltage: float = Field(..., ge=0, description="AC voltage (V)")
    current: float = Field(..., description="AC current (A)")
    power: float = Field(..., description="AC power (W)")
    frequency: Optional[float] = Field(None, ge=40, le=70, description="Frequency (Hz)")
    mode: Optional[str] = Field(None, description="Mode: Charger/Inverter/Off")
    temperature: Optional[float] = Field(None, description="Device temperature (°C)")
    efficiency: Optional[float] = Field(None, ge=0, le=100, description="Efficiency (%)")
    
    class Config:
        example = {
            "voltage": 230.5,
            "current": 8.2,
            "power": 1891.1,
            "frequency": 50.0,
            "mode": "Inverter",
            "temperature": 38.5,
            "efficiency": 92.5
        }


#  LOAD DATA 

class LoadReading(BaseModel):
    """AC Load/Consumption Data"""
    voltage: float = Field(..., ge=0, description="Voltage (V)")
    current: float = Field(..., ge=0, description="Current (A)")
    power: float = Field(..., ge=0, description="Active power (W)")
    power_factor: Optional[float] = Field(None, ge=0, le=1, description="Power factor")
    apparent_power: Optional[float] = Field(None, ge=0, description="Apparent power (VA)")
    reactive_power: Optional[float] = Field(None, description="Reactive power (VAR)")
    
    class Config:
        example = {
            "voltage": 230.0,
            "current": 4.5,
            "power": 950.0,
            "power_factor": 0.92,
            "apparent_power": 1032.6,
            "reactive_power": 380.0
        }


#  DEVICE-LEVEL DATA 

class ShellyDeviceReading(BaseModel):
    """Shelly Smart Relay Data"""
    device_id: str
    output: bool = Field(..., description="Relay on/off state")
    power: float = Field(..., ge=0, description="Active power (W)")
    voltage: float = Field(..., ge=0, description="Voltage (V)")
    current: float = Field(..., ge=0, description="Current (A)")
    power_factor: float = Field(..., ge=0, le=1, description="Power factor")
    temperature: float = Field(..., description="Device temperature (°C)")
    total_energy: float = Field(..., ge=0, description="Total energy (Wh)")
    total_returned: float = Field(..., ge=0, description="Energy returned (Wh)")
    load_type: str = Field(..., description="Inferred load type")
    estimated_device: str = Field(..., description="Estimated device (e.g., REFRIGERATOR)")
    
    class Config:
        example = {
            "device_id": "shellypm1-aabbccdd",
            "output": True,
            "power": 145.3,
            "voltage": 230.0,
            "current": 0.63,
            "power_factor": 0.98,
            "temperature": 35.2,
            "total_energy": 5240.0,
            "total_returned": 0.0,
            "load_type": "MEDIUM",
            "estimated_device": "REFRIGERATOR"
        }


#  MASTER DEVICE READING 

class DeviceReading(BaseModel):
    """Master structure for any IoT device reading"""
    device_id: str = Field(..., description="Unique device identifier")
    device_type: DeviceType
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    status: DeviceStatus = DeviceStatus.ONLINE
    
    # Optional sub-readings 
    battery: Optional[BatteryReading] = None
    solar: Optional[SolarReading] = None
    inverter: Optional[InverterReading] = None
    load: Optional[LoadReading] = None
    shelly: Optional[ShellyDeviceReading] = None
    
    # Metadata
    location: Optional[str] = Field(None, description="Physical location (e.g., 'Shack A')")
    mesh_node_id: Optional[str] = Field(None, description="Associated mesh node ID")
    raw_data: Optional[Dict[str, Any]] = Field(None, description="Raw API response for debugging")
    error_message: Optional[str] = Field(None, description="Error details if status=error")
    
    class Config:
        example = {
            "device_id": "victron_bmv_001",
            "device_type": "victron_bmv",
            "timestamp": "2026-08-10T14:30:00Z",
            "status": "online",
            "battery": {
                "voltage": 48.2,
                "current": -5.3,
                "power": -254.86,
                "soc": 85.5
            },
            "location": "Shack A",
            "mesh_node_id": "node_001"
        }


#  DEVICE CONFIGURATION 

class VictronConfig(BaseModel):
    """Victron VRM API Configuration"""
    vrm_portal_id: str = Field(..., description="VRM Portal ID")
    vrm_auth_token: str = Field(..., description="VRM Authentication Token")
    poll_interval: int = Field(default=30, ge=5, le=3600, description="Poll interval (seconds)")


class SolarEdgeConfig(BaseModel):
    """SolarEdge API Configuration"""
    site_id: str = Field(..., description="SolarEdge Site ID")
    api_key: str = Field(..., description="SolarEdge API Key")
    poll_interval: int = Field(default=300, ge=60, le=3600, description="Poll interval (seconds)")


class ShellyConfig(BaseModel):
    """Shelly Device Configuration"""
    device_id: str = Field(..., description="Shelly Device ID")
    ip_address: str = Field(..., description="Device IP address")
    username: Optional[str] = Field(None, description="Authentication username")
    password: Optional[str] = Field(None, description="Authentication password")
    poll_interval: int = Field(default=10, ge=5, le=300, description="Poll interval (seconds)")


class ModbusConfig(BaseModel):
    """MODBUS Configuration"""
    device_id: str
    address: str = Field(..., description="IP:Port or COM port")
    slave_id: int = Field(..., ge=1, le=247, description="MODBUS slave ID")
    registers: List[int] = Field(..., description="Register addresses to read")
    poll_interval: int = Field(default=30, ge=5, le=3600)


class DeviceConfig(BaseModel):
    """Master device configuration"""
    device_id: str = Field(..., description="Unique device ID")
    device_type: DeviceType
    enabled: bool = Field(default=True)
    location: Optional[str] = None
    mesh_node_id: Optional[str] = None
    
    # config
    victron: Optional[VictronConfig] = None
    solaredge: Optional[SolarEdgeConfig] = None
    shelly: Optional[ShellyConfig] = None
    modbus: Optional[ModbusConfig] = None
    
    # Global settings
    retry_attempts: int = Field(default=3, ge=1, le=10)
    retry_delay: int = Field(default=5, ge=1, le=60, description="Retry delay (seconds)")
    timeout: int = Field(default=10, ge=5, le=60, description="Request timeout (seconds)")
    
    class Config:
        example = {
            "device_id": "victron_bmv_001",
            "device_type": "victron_bmv",
            "enabled": True,
            "location": "Shack A",
            "mesh_node_id": "node_001",
            "victron": {
                "vrm_portal_id": "12345",
                "vrm_auth_token": "abc123...",
                "poll_interval": 30
            }
        }


# ============ ALERTS ============

class AlertRule(BaseModel):
    """Define alert conditions"""
    rule_id: str
    device_id: str
    condition: str = Field(..., description="Python expression: e.g., 'soc < 20' or 'power > 3000'")
    severity: AlertSeverity
    message: str = Field(..., description="Alert message to display")
    enabled: bool = Field(default=True)


class Alert(BaseModel):
    """Generated alert instance"""
    alert_id: str
    rule_id: str
    device_id: str
    severity: AlertSeverity
    message: str
    triggered_at: datetime = Field(default_factory=datetime.utcnow)
    resolved_at: Optional[datetime] = None
    acknowledged: bool = False
    acknowledged_by: Optional[str] = None
    
    class Config:
        example = {
            "alert_id": "alert_001",
            "rule_id": "rule_low_battery",
            "device_id": "victron_bmv_001",
            "severity": "critical",
            "message": "Battery SoC critically low: 8%",
            "triggered_at": "2026-08-10T14:35:00Z",
            "acknowledged": False
        }