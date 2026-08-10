"""
FastAPI routes for IoT device management
Endpoints: Register devices,readings, manage alerts
"""

from fastapi import APIRouter, HTTPException, WebSocket, BackgroundTasks
from fastapi.responses import StreamingResponse
import json
import asyncio
import logging
from typing import List, Dict

from backend.models.iot_models import DeviceConfig, DeviceReading, AlertRule, Alert, DeviceType
from backend.services.iot_service import iot_manager

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/iot", tags=["iot"])


# ============ DEVICE MANAGEMENT ============

@router.post("/devices/register")
async def register_device(config: DeviceConfig, background_tasks: BackgroundTasks):
    """
    Register a new IoT device and start polling
    
    Args:
        config: Device configuration with credentials
    
    Returns:
        {"status": "registered", "device_id": "...", "type": "..."}
    """
    try:
        # Validate device configuration
        if config.device_type == DeviceType.VICTRON_BMV and not config.victron:
            raise ValueError("Victron config required for Victron BMV")
        
        if config.device_type == DeviceType.SOLAREDGE_INVERTER and not config.solaredge:
            raise ValueError("SolarEdge config required for SolarEdge inverter")
        
        if config.device_type == DeviceType.SHELLY_RELAY and not config.shelly:
            raise ValueError("Shelly config required for Shelly relay")
        
        # Register device
        await iot_manager.register_device(config)
        
        # Start polling in background
        if config.enabled:
            background_tasks.add_task(iot_manager.start_polling, config.device_id)
        
        return {
            "status": "registered",
            "device_id": config.device_id,
            "device_type": config.device_type,
            "polling_enabled": config.enabled
        }
    
    except ValueError as e:
        logger.error(f"Validation error: {str(e)}")
        raise HTTPException(status_code=400, detail=str(e))
    
    except Exception as e:
        logger.error(f"Device registration error: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to register device")


@router.get("/devices/list")
async def list_devices() -> Dict:
    """
    Get all registered devices and their latest readings
    
    Returns:
        {"devices": [{"device_id": "...", "status": "...", "reading": {...}}]}
    """
    try:
        devices_info = []
        
        for device_id, adapter in iot_manager.devices.items():
            latest_reading = iot_manager.readings.get(device_id)
            
            devices_info.append({
                "device_id": device_id,
                "device_type": adapter.device_type,
                "location": adapter.config.location,
                "mesh_node_id": adapter.config.mesh_node_id,
                "status": latest_reading.status if latest_reading else "unknown",
                "last_reading": latest_reading.dict() if latest_reading else None,
                "consecutive_failures": adapter.consecutive_failures,
                "last_error": adapter.last_error
            })
        
        return {
            "total_devices": len(devices_info),
            "devices": devices_info
        }
    
    except Exception as e:
        logger.error(f"List devices error: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to list devices")


@router.get("/devices/{device_id}")
async def get_device_reading(device_id: str) -> DeviceReading:
    """
    Get latest reading for a specific device
    
    Args:
        device_id: Device ID to query
    
    Returns:
        Latest DeviceReading with all sensor data
    """
    try:
        if device_id not in iot_manager.devices:
            raise HTTPException(status_code=404, detail="Device not found")
        
        reading = iot_manager.readings.get(device_id)
        
        if not reading:
            raise HTTPException(status_code=404, detail="No reading available yet")
        
        return reading
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Get device error: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to fetch device data")


@router.post("/devices/{device_id}/polling/start")
async def start_device_polling(device_id: str, background_tasks: BackgroundTasks):
    """Start polling a device"""
    try:
        if device_id not in iot_manager.devices:
            raise HTTPException(status_code=404, detail="Device not found")
        
        background_tasks.add_task(iot_manager.start_polling, device_id)
        
        return {"status": "polling_started", "device_id": device_id}
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Start polling error: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to start polling")


@router.post("/devices/{device_id}/polling/stop")
async def stop_device_polling(device_id: str):
    """Stop polling a device"""
    try:
        if device_id not in iot_manager.devices:
            raise HTTPException(status_code=404, detail="Device not found")
        
        await iot_manager.stop_polling(device_id)
        
        return {"status": "polling_stopped", "device_id": device_id}
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Stop polling error: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to stop polling")


# ============ REAL-TIME DATA STREAMING ============

@router.websocket("/ws/devices")
async def websocket_device_updates(websocket: WebSocket):
    """
    WebSocket for real-time device updates
    
    Client sends: {"action": "subscribe", "devices": ["device_id_1", "device_id_2"]}
    Server sends: Updated DeviceReading whenever data changes
    """
    await websocket.accept()
    subscribed_devices = set()
    
    try:
        # Handle subscription messages
        while True:
            data = await websocket.receive_text()
            message = json.loads(data)
            
            if message.get("action") == "subscribe":
                subscribed_devices = set(message.get("devices", []))
                logger.info(f"WebSocket subscribed to: {subscribed_devices}")
                
                # Send current readings
                for device_id in subscribed_devices:
                    if device_id in iot_manager.readings:
                        reading = iot_manager.readings[device_id]
                        await websocket.send_json({
                            "type": "reading",
                            "data": reading.dict()
                        })
            
            elif message.get("action") == "unsubscribe":
                subscribed_devices.clear()
                logger.info("WebSocket unsubscribed from all devices")
    
    except Exception as e:
        logger.error(f"WebSocket error: {str(e)}")
    
    finally:
        await websocket.close()


@router.get("/devices/stream/{device_id}")
async def stream_device_data(device_id: str):
    """
    Server-Sent Events (SSE) for real-time device updates
    Alternative to WebSocket for simpler clients
    """
    if device_id not in iot_manager.devices:
        raise HTTPException(status_code=404, detail="Device not found")
    
    async def event_generator():
        last_timestamp = None
        
        while True:
            try:
                reading = iot_manager.readings.get(device_id)
                
                if reading and reading.timestamp != last_timestamp:
                    last_timestamp = reading.timestamp
                    yield f"data: {reading.json()}\n\n"
                
                await asyncio.sleep(1)
            
            except Exception as e:
                logger.error(f"Stream error: {str(e)}")
                break
    
    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
        }
    )


# ============ ALERT MANAGEMENT ============

@router.post("/alerts/rules")
async def create_alert_rule(rule: AlertRule):
    """
    Create an alert rule
    
    Example:
        {
            "rule_id": "low_battery_alert",
            "device_id": "victron_bmv_001",
            "condition": "soc < 20",
            "severity": "critical",
            "message": "Battery critically low"
        }
    """
    try:
        iot_manager.add_alert_rule(rule)
        return {"status": "rule_created", "rule_id": rule.rule_id}
    
    except Exception as e:
        logger.error(f"Create alert rule error: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to create alert rule")


@router.get("/alerts/active")
async def get_active_alerts() -> Dict:
    """Get all active (unresolved) alerts"""
    try:
        active_alerts = [a for a in iot_manager.alerts if not a.resolved_at]
        
        return {
            "total_active": len(active_alerts),
            "alerts": [alert.dict() for alert in active_alerts]
        }
    
    except Exception as e:
        logger.error(f"Get alerts error: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to fetch alerts")


@router.post("/alerts/{alert_id}/acknowledge")
async def acknowledge_alert(alert_id: str, acknowledged_by: str = "system"):
    """Acknowledge an alert"""
    try:
        for alert in iot_manager.alerts:
            if alert.alert_id == alert_id:
                alert.acknowledged = True
                alert.acknowledged_by = acknowledged_by
                return {"status": "acknowledged", "alert_id": alert_id}
        
        raise HTTPException(status_code=404, detail="Alert not found")
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Acknowledge alert error: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to acknowledge alert")


# ============ ANALYTICS ============

@router.get("/analytics/device/{device_id}/summary")
async def get_device_summary(device_id: str) -> Dict:
    """
    Get summary statistics for a device
    (uptime, average values, etc.)
    """
    try:
        if device_id not in iot_manager.devices:
            raise HTTPException(status_code=404, detail="Device not found")
        
        adapter = iot_manager.devices[device_id]
        reading = iot_manager.readings.get(device_id)
        
        if not reading:
            raise HTTPException(status_code=404, detail="No data available")
        
        return {
            "device_id": device_id,
            "device_type": adapter.device_type,
            "status": reading.status,
            "uptime_percentage": 100 - (adapter.consecutive_failures * 5),
            "last_update": reading.timestamp,
            "latest_reading": reading.dict()
        }
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Get summary error: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to fetch summary")


@router.get("/analytics/all/dashboard")
async def get_dashboard_summary() -> Dict:
    """
    Get overview of all devices for dashboard
    """
    try:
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
            if reading.status == "online":
                online_count += 1
            elif reading.status == "offline":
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
            "timestamp": __import__('datetime').datetime.utcnow(),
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
    
    except Exception as e:
        logger.error(f"Get dashboard error: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to fetch dashboard data")