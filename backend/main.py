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
CORS_ORIGINS = os.getenv("CORS_ORIGINS", '["http://localhost:5173", "http://localhost:3000"]')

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
    allow_origins=["http://localhost:5173", "http://localhost:3000", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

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
    return {
        "devices": [],
        "total": 0,
        "message": "No devices registered yet"
    }

@app.post("/api/iot/devices/register")
async def register_iot_device(device_config: dict):
    """Register a new IoT device"""
    return {
        "status": "success",
        "device_id": device_config.get("device_id"),
        "message": "Device registered successfully"
    }

@app.get("/api/iot/devices/{device_id}")
async def get_device_config(device_id: str):
    """Get configuration for a specific device"""
    return {
        "device_id": device_id,
        "status": "not_found",
        "message": f"Device {device_id} not found"
    }

@app.put("/api/iot/devices/{device_id}")
async def update_device_config(device_id: str, config: dict):
    """Update device configuration"""
    return {
        "device_id": device_id,
        "status": "updated",
        "message": "Device configuration updated"
    }

@app.delete("/api/iot/devices/{device_id}")
async def delete_device(device_id: str):
    """Delete an IoT device"""
    return {
        "device_id": device_id,
        "status": "deleted",
        "message": "Device deleted successfully"
    }

@app.get("/api/iot/devices/{device_id}/reading")
async def get_device_reading(device_id: str):
    """Get latest reading from a device"""
    return {
        "device_id": device_id,
        "timestamp": None,
        "status": "no_data",
        "message": "No recent data for this device"
    }

@app.get("/api/iot/devices/{device_id}/history")
async def get_device_history(device_id: str, limit: int = 100):
    """Get historical data from a device"""
    return {
        "device_id": device_id,
        "limit": limit,
        "readings": [],
        "total": 0
    }

# ============ ALERT ENDPOINTS ============

@app.get("/api/iot/alerts")
async def get_alerts():
    """Get all active alerts"""
    return {
        "alerts": [],
        "total": 0,
        "critical": 0,
        "warning": 0
    }

@app.post("/api/iot/alerts/rules")
async def create_alert_rule(rule: dict):
    """Create a new alert rule"""
    return {
        "rule_id": rule.get("rule_id"),
        "status": "created",
        "message": "Alert rule created successfully"
    }

@app.post("/api/iot/alerts/{alert_id}/acknowledge")
async def acknowledge_alert(alert_id: str, acknowledged_by: str):
    """Acknowledge an alert"""
    return {
        "alert_id": alert_id,
        "acknowledged": True,
        "acknowledged_by": acknowledged_by
    }

# ============ STATISTICS ENDPOINTS ============

@app.get("/api/iot/devices/{device_id}/stats")
async def get_device_stats(device_id: str, time_range: str = "24h"):
    """Get statistics for a device"""
    return {
        "device_id": device_id,
        "time_range": time_range,
        "total_power": 0,
        "average_power": 0,
        "peak_power": 0,
        "daily_yield": 0
    }

@app.get("/api/iot/stats/aggregated")
async def get_aggregated_stats(time_range: str = "24h"):
    """Get aggregated statistics across all devices"""
    return {
        "time_range": time_range,
        "total_generation": 0,
        "total_demand": 0,
        "battery_status": "unknown",
        "system_health": "unknown"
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
    logger.info(f"📍 Host: {API_HOST}:{API_PORT}")
    logger.info(f"🔧 Debug: {DEBUG}")
    logger.info(f"📚 API Docs: http://{API_HOST}:{API_PORT}/docs")
    
    uvicorn.run(
        "main:app",
        host=API_HOST,
        port=API_PORT,
        reload=DEBUG,
        log_level=os.getenv("LOG_LEVEL", "info").lower()
    )