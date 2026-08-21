"""
Off-Grid Mesh Optimizer - Backend
FastAPI server for simulation, IoT monitoring, and mesh optimization
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import os
from dotenv import load_dotenv
import logging
from contextlib import asynccontextmanager

# Load environment variables
load_dotenv()

# Configure logging
logging.basicConfig(level=os.getenv("LOG_LEVEL", "INFO"))
logger = logging.getLogger(__name__)

# ============ ENVIRONMENT VARIABLES ============

API_HOST = os.getenv("API_HOST", "0.0.0.0")
API_PORT = int(os.getenv("API_PORT", 8000))
DEBUG = os.getenv("DEBUG", "False") == "True"
CORS_ORIGINS = os.getenv("CORS_ORIGINS", '["http://localhost:5173", "http://localhost:5174", "http://localhost:3000"]')

# ============ LIFESPAN HANDLER ============

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup and shutdown events"""
    logger.info("✓ Backend starting up...")
    yield
    logger.info("✓ Backend shutting down...")

# ============ CREATE FASTAPI APP ============

app = FastAPI(
    title="Off-Grid Mesh Optimizer",
    description="Smart grid simulation and IoT monitoring for off-grid communities",
    version="1.0.0",
    lifespan=lifespan,
    debug=DEBUG
)

# ============ CORS CONFIGURATION ============

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://localhost:5174",
        "http://localhost:3000",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:5174",
        "http://127.0.0.1:3000"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ============ IOT SERVICE IMPORTS & SETUP ============

import asyncio
from datetime import datetime
from typing import Dict, Optional, List
from pydantic import BaseModel, Field, validator
from enum import Enum
import aiohttp

# ============ IOT DATA MODELS ============

class DeviceType(str, Enum):
    """Supported IoT device types"""
    VICTRON_BMV = "victron_bmv"
    VICTRON_MPPT = "victron_mppt"
    VICTRON_MULTIPLUS = "victron_multiplus"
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

class BatteryReading(BaseModel):
    """Battery Monitor Data"""
    voltage: float = Field(..., ge=0, le=1000)
    current: float
    power: float
    soc: float = Field(..., ge=0, le=100)
    temperature: Optional[float] = None
    time_to_go: Optional[int] = None
    consumed_ah: Optional[float] = None
    health: Optional[float] = None

class SolarReading(BaseModel):
    """Solar Charger/Inverter Data"""
    voltage: float = Field(..., ge=0)
    current: float = Field(..., ge=0)
    power: float = Field(..., ge=0)
    panel_voltage: Optional[float] = None
    panel_power: Optional[float] = None
    daily_yield: Optional[float] = None
    efficiency: Optional[float] = None

class LoadReading(BaseModel):
    """AC Load/Consumption Data"""
    voltage: float = Field(..., ge=0)
    current: float = Field(..., ge=0)
    power: float = Field(..., ge=0)
    power_factor: Optional[float] = None
    apparent_power: Optional[float] = None
    reactive_power: Optional[float] = None

class ShellyDeviceReading(BaseModel):
    """Shelly Smart Relay Data"""
    device_id: str
    output: bool
    power: float = Field(..., ge=0)
    voltage: float = Field(..., ge=0)
    current: float = Field(..., ge=0)
    power_factor: float = Field(..., ge=0, le=1)
    temperature: float
    total_energy: float = Field(..., ge=0)
    total_returned: float = Field(..., ge=0)
    load_type: str
    estimated_device: str

class DeviceReading(BaseModel):
    """Master structure for any IoT device reading"""
    device_id: str
    device_type: DeviceType
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    status: DeviceStatus = DeviceStatus.ONLINE
    battery: Optional[BatteryReading] = None
    solar: Optional[SolarReading] = None
    inverter: Optional[dict] = None
    load: Optional[LoadReading] = None
    shelly: Optional[ShellyDeviceReading] = None
    location: Optional[str] = None
    mesh_node_id: Optional[str] = None
    raw_data: Optional[Dict] = None
    error_message: Optional[str] = None

class VictronConfig(BaseModel):
    """Victron VRM API Configuration"""
    vrm_portal_id: str
    vrm_auth_token: str
    poll_interval: int = Field(default=30, ge=5, le=3600)

class SolarEdgeConfig(BaseModel):
    """SolarEdge API Configuration"""
    site_id: str
    api_key: str
    poll_interval: int = Field(default=300, ge=60, le=3600)

class ShellyConfig(BaseModel):
    """Shelly Device Configuration"""
    device_id: str
    ip_address: str
    username: Optional[str] = None
    password: Optional[str] = None
    poll_interval: int = Field(default=10, ge=5, le=300)

class DeviceConfig(BaseModel):
    """Master device configuration"""
    device_id: str
    device_type: DeviceType
    enabled: bool = Field(default=True)
    location: Optional[str] = None
    mesh_node_id: Optional[str] = None
    victron: Optional[VictronConfig] = None
    solaredge: Optional[SolarEdgeConfig] = None
    shelly: Optional[ShellyConfig] = None
    retry_attempts: int = Field(default=3, ge=1, le=10)
    retry_delay: int = Field(default=5, ge=1, le=60)
    timeout: int = Field(default=10, ge=5, le=60)

class AlertRule(BaseModel):
    """Define alert conditions"""
    rule_id: str
    device_id: str
    condition: str
    severity: AlertSeverity
    message: str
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

# ============ IOT SERVICE MANAGER ============

class IoTServiceManager:
    """Central manager for all IoT devices"""
    
    def __init__(self):
        self.devices: Dict = {}
        self.readings: Dict = {}
        self.alerts: List[Alert] = []
        self.alert_rules: List[AlertRule] = []
        self.polling_tasks: Dict = {}
    
    async def register_device(self, config: DeviceConfig) -> None:
        """Register a new IoT device"""
        device_id = config.device_id
        self.devices[device_id] = config
        logger.info(f"Device registered: {device_id}")
    
    async def start_polling(self, device_id: str) -> None:
        """Start polling a device"""
        if device_id not in self.devices:
            raise ValueError(f"Device not registered: {device_id}")
        
        if device_id in self.polling_tasks:
            logger.warning(f"Polling already running for {device_id}")
            return
        
        logger.info(f"Polling started for {device_id}")
    
    async def stop_polling(self, device_id: str) -> None:
        """Stop polling a device"""
        if device_id in self.polling_tasks:
            del self.polling_tasks[device_id]
            logger.info(f"Polling stopped for {device_id}")
    
    def get_latest_readings(self) -> Dict:
        """Get latest readings for all devices"""
        return self.readings.copy()
    
    async def shutdown(self) -> None:
        """Cleanup all resources"""
        for device_id in list(self.polling_tasks.keys()):
            await self.stop_polling(device_id)
        logger.info("IoT Service Manager shutdown complete")

# Global IoT manager instance
iot_manager = IoTServiceManager()

# ============ HEALTH CHECK ENDPOINTS ============

@app.get("/health")
async def health_check():
    """Basic health check"""
    return {
        "status": "online",
        "service": "off-grid-optimizer",
        "version": "1.0.0"
    }

@app.get("/api/health")
async def api_health():
    """API health check"""
    return {
        "status": "online",
        "service": "api",
        "components": {
            "simulation": "ready",
            "iot": "ready",
            "weather": "ready"
        }
    }

# ============ SIMULATION ENDPOINTS ============

@app.get("/api/simulation/status")
async def get_simulation_status():
    """Get current simulation status"""
    return {
        "is_running": False,
        "current_tick": 0,
        "total_ticks": 1000,
        "nodes": []
    }

@app.post("/api/simulation/start")
async def start_simulation(node_count: int = 8, duration: int = 24):
    """Start a new simulation"""
    return {
        "status": "started",
        "node_count": node_count,
        "duration": duration,
        "message": "Simulation initialized"
    }

@app.post("/api/simulation/pause")
async def pause_simulation():
    """Pause the simulation"""
    return {"status": "paused"}

@app.post("/api/simulation/resume")
async def resume_simulation():
    """Resume the simulation"""
    return {"status": "resumed"}

@app.post("/api/simulation/stop")
async def stop_simulation():
    """Stop the simulation"""
    return {"status": "stopped"}

@app.post("/api/simulation/reset")
async def reset_simulation():
    """Reset the simulation"""
    return {"status": "reset"}

# ============ IOT DEVICE ENDPOINTS ============

@app.get("/api/iot/devices/list")
async def list_iot_devices():
    """Get list of all registered IoT devices"""
    devices_info = []
    for device_id, config in iot_manager.devices.items():
        latest_reading = iot_manager.readings.get(device_id)
        devices_info.append({
            "device_id": device_id,
            "device_type": config.device_type,
            "location": config.location,
            "enabled": config.enabled,
            "status": latest_reading.status if latest_reading else "unknown",
            "last_reading": latest_reading.dict() if latest_reading else None
        })
    
    return {
        "total_devices": len(devices_info),
        "devices": devices_info
    }

@app.post("/api/iot/devices/register")
async def register_iot_device(config: DeviceConfig):
    """Register a new IoT device"""
    try:
        await iot_manager.register_device(config)
        
        if config.enabled:
            await iot_manager.start_polling(config.device_id)
        
        return {
            "status": "registered",
            "device_id": config.device_id,
            "device_type": config.device_type,
            "polling_enabled": config.enabled
        }
    except Exception as e:
        logger.error(f"Device registration error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/iot/devices/{device_id}")
async def get_device_reading(device_id: str):
    """Get latest reading for a device"""
    if device_id not in iot_manager.devices:
        raise HTTPException(status_code=404, detail="Device not found")
    
    reading = iot_manager.readings.get(device_id)
    if not reading:
        raise HTTPException(status_code=404, detail="No reading available yet")
    
    return reading

@app.post("/api/iot/devices/{device_id}/polling/start")
async def start_device_polling(device_id: str):
    """Start polling a device"""
    try:
        if device_id not in iot_manager.devices:
            raise HTTPException(status_code=404, detail="Device not found")
        
        await iot_manager.start_polling(device_id)
        return {"status": "polling_started", "device_id": device_id}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/iot/devices/{device_id}/polling/stop")
async def stop_device_polling(device_id: str):
    """Stop polling a device"""
    try:
        if device_id not in iot_manager.devices:
            raise HTTPException(status_code=404, detail="Device not found")
        
        await iot_manager.stop_polling(device_id)
        return {"status": "polling_stopped", "device_id": device_id}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# ============ ALERT ENDPOINTS ============

@app.get("/api/iot/alerts/active")
async def get_active_alerts():
    """Get all active (unresolved) alerts"""
    active_alerts = [a for a in iot_manager.alerts if not a.resolved_at]
    return {
        "total_active": len(active_alerts),
        "alerts": [alert.dict() for alert in active_alerts]
    }

@app.post("/api/iot/alerts/rules")
async def create_alert_rule(rule: AlertRule):
    """Create an alert rule"""
    try:
        iot_manager.alert_rules.append(rule)
        logger.info(f"Alert rule added: {rule.rule_id}")
        return {"status": "rule_created", "rule_id": rule.rule_id}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/iot/alerts/{alert_id}/acknowledge")
async def acknowledge_alert(alert_id: str, acknowledged_by: str = "system"):
    """Acknowledge an alert"""
    for alert in iot_manager.alerts:
        if alert.alert_id == alert_id:
            alert.acknowledged = True
            alert.acknowledged_by = acknowledged_by
            return {"status": "acknowledged", "alert_id": alert_id}
    
    raise HTTPException(status_code=404, detail="Alert not found")

# ============ ANALYTICS ENDPOINTS ============

@app.get("/api/iot/analytics/device/{device_id}/summary")
async def get_device_summary(device_id: str):
    """Get device summary and statistics"""
    if device_id not in iot_manager.devices:
        raise HTTPException(status_code=404, detail="Device not found")
    
    config = iot_manager.devices[device_id]
    reading = iot_manager.readings.get(device_id)
    
    if not reading:
        raise HTTPException(status_code=404, detail="No data available")
    
    return {
        "device_id": device_id,
        "device_type": config.device_type,
        "status": reading.status,
        "last_update": reading.timestamp,
        "latest_reading": reading.dict()
    }

@app.get("/api/iot/analytics/all/dashboard")
async def get_dashboard_summary():
    """Get overview of all devices for dashboard"""
    total_devices = len(iot_manager.devices)
    online_count = 0
    offline_count = 0
    error_count = 0
    
    battery_avg_soc = 0
    solar_total_power = 0
    load_total_power = 0
    
    battery_count = 0
    solar_count = 0
    load_count = 0
    
    for reading in iot_manager.readings.values():
        if reading.status == DeviceStatus.ONLINE:
            online_count += 1
        elif reading.status == DeviceStatus.OFFLINE:
            offline_count += 1
        else:
            error_count += 1
        
        if reading.battery:
            battery_avg_soc += reading.battery.soc
            battery_count += 1
        
        if reading.solar:
            solar_total_power += reading.solar.power
            solar_count += 1
        
        if reading.load:
            load_total_power += reading.load.power
            load_count += 1
    
    return {
        "timestamp": datetime.utcnow(),
        "devices": {
            "total": total_devices,
            "online": online_count,
            "offline": offline_count,
            "error": error_count
        },
        "energy": {
            "battery_avg_soc": battery_avg_soc / battery_count if battery_count > 0 else 0,
            "solar_generation_w": solar_total_power,
            "load_consumption_w": load_total_power,
            "net_power_w": solar_total_power - load_total_power
        },
        "alerts": {
            "active": len([a for a in iot_manager.alerts if not a.resolved_at]),
            "total": len(iot_manager.alerts)
        }
    }

# ============ MESH ROUTING ENDPOINTS ============

@app.get("/api/mesh/topology")
async def get_mesh_topology():
    """Get current mesh network topology"""
    return {
        "nodes": [],
        "transfers": [],
        "signal_strength": []
    }

@app.get("/api/mesh/transfers")
async def get_active_transfers():
    """Get active power transfers in mesh"""
    return {
        "transfers": [],
        "total_power": 0,
        "efficiency": 0
    }

# ============ WEATHER ENDPOINTS ============

@app.get("/api/weather/current")
async def get_current_weather(latitude: float, longitude: float):
    """Get current weather data"""
    return {
        "latitude": latitude,
        "longitude": longitude,
        "temperature": None,
        "cloud_cover": None,
        "solar_irradiance": None
    }

@app.get("/api/weather/forecast")
async def get_weather_forecast(latitude: float, longitude: float, days: int = 7):
    """Get weather forecast"""
    return {
        "latitude": latitude,
        "longitude": longitude,
        "days": days,
        "forecast": []
    }

# ============ NILM ENDPOINTS ============

@app.get("/api/nilm/appliances")
async def get_identified_appliances(node_id: str):
    """Get appliances identified by NILM for a node"""
    return {
        "node_id": node_id,
        "appliances": [],
        "confidence": 0
    }

@app.get("/api/nilm/breakdown")
async def get_consumption_breakdown(node_id: str):
    """Get power consumption breakdown by device"""
    return {
        "node_id": node_id,
        "breakdown": {},
        "total_power": 0
    }

# ============ POWER SHEDDING ENDPOINTS ============

@app.get("/api/shedding/status")
async def get_shedding_status():
    """Get current power shedding status"""
    return {
        "active": False,
        "level": "normal",
        "affected_nodes": [],
        "power_reduced": 0
    }

@app.post("/api/shedding/manual")
async def manual_power_shedding(node_id: str, power_to_shed: int):
    """Manually trigger power shedding on a node"""
    return {
        "node_id": node_id,
        "power_shed": power_to_shed,
        "status": "executed"
    }

# ============ CONFIGURATION ENDPOINTS ============

@app.get("/api/config")
async def get_configuration():
    """Get current system configuration"""
    return {
        "max_nodes": int(os.getenv("MAX_NODES", 100)),
        "max_battery_capacity": int(os.getenv("MAX_BATTERY_CAPACITY", 500)),
        "iot_poll_interval": int(os.getenv("IOT_POLL_INTERVAL", 30)),
        "iot_retry_attempts": int(os.getenv("IOT_RETRY_ATTEMPTS", 3))
    }

# ============ ERROR HANDLERS ============

@app.exception_handler(HTTPException)
async def http_exception_handler(request, exc):
    """Handle HTTP exceptions"""
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "error": exc.detail,
            "status_code": exc.status_code
        }
    )

@app.exception_handler(Exception)
async def general_exception_handler(request, exc):
    """Handle general exceptions"""
    logger.error(f"Unhandled exception: {exc}")
    return JSONResponse(
        status_code=500,
        content={
            "error": "Internal server error",
            "message": str(exc) if DEBUG else "An error occurred"
        }
    )

# ============ ROOT ENDPOINT ============

@app.get("/")
async def root():
    """Root endpoint"""
    return {
        "service": "Off-Grid Mesh Optimizer",
        "version": "1.0.0",
        "status": "running",
        "endpoints": {
            "health": "/health",
            "api_docs": "/docs",
            "api_redoc": "/redoc",
            "openapi": "/openapi.json"
        }
    }

# ============ STARTUP MESSAGE ============

if __name__ == "__main__":
    import uvicorn
    
    logger.info(f"🚀 Starting Off-Grid Mesh Optimizer")
    logger.info(f"🖥 Host: {API_HOST}:{API_PORT}")
    logger.info(f"🔧 Debug: {DEBUG}")
    logger.info(f"📚 API Docs: http://{API_HOST}:{API_PORT}/docs")
    
    uvicorn.run(
        "main:app",
        host=API_HOST,
        port=API_PORT,
        reload=DEBUG,
        log_level=os.getenv("LOG_LEVEL", "info").lower()
    )