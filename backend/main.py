from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import asyncio
from backend.simulation_engine import SimulationEngine
from config.settings import settings
from backend.utils.logger import setup_logger
from backend.models.device import PriorityLevel
from datetime import datetime

logger = setup_logger(__name__)

app = FastAPI(
    title="Off-Grid Mesh Optimizer API",
    description="Smart grid simulation for off-grid communities",
    version="1.0.0"
)

# Enable CORS (so React frontend can call this API)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173"], 
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Store simulation instance globally
simulation_engine = None


@app.on_event("startup")
async def startup():
    """Initialize simulation on server start."""
    global simulation_engine
    logger.info("FastAPI server starting...")
    logger.info(f"Environment: {settings.ENVIRONMENT}")


@app.get("/")
async def root():
    """Health check endpoint."""
    return {
        "status": "healthy",
        "service": "Off-Grid Mesh Optimizer API",
        "version": "1.0.0"
    }


@app.get("/api/health")
async def health_check():
    """Detailed health check with system info."""
    return {
        "status": "healthy",
        "timestamp": datetime.now().isoformat(),
        "max_nodes": settings.MAX_NODES,
        "environment": settings.ENVIRONMENT
    }


def _get_node_status_with_devices(node):
    """Get node status including NILM device information."""
    base_status = node.get_status()
    nilm_status = node.nilm_controller.get_status()
    
    return {
        **base_status,
        "current_load": nilm_status['total_load'],
        "devices_on": nilm_status['devices_on'],
        "total_devices": nilm_status['device_count'],
        "power_mode": node.power_strategy.current_mode.value,
        "shedding_active": node.nilm_controller.shedding_active,
        "devices": nilm_status['devices'],
        "devices_by_priority": nilm_status['devices_by_priority']
    }


@app.post("/api/simulation/start")
async def start_simulation(num_nodes: int = 5, hours: int = 24):
    """
    Start a new simulation.
    
    Args:
        num_nodes: Number of nodes (1-100)
        hours: Hours to simulate (1-168)
    
    Returns:
        Simulation ID and initial status with device data
    """
    
    if not 1 <= num_nodes <= settings.MAX_NODES:
        raise ValueError(f"Nodes must be 1-{settings.MAX_NODES}")
    
    if not 1 <= hours <= 168:
        raise ValueError("Hours must be 1-168")
    
    try:
        global simulation_engine
        simulation_engine = SimulationEngine(num_nodes=num_nodes)
        
        # Run one simulation step to initialize everything
        simulation_engine.run_simulation(hours=1)
        
        logger.info(f"Starting simulation: {num_nodes} nodes, {hours} hours")
        
        return {
            "status": "started",
            "simulation_id": "sim_001",
            "num_nodes": num_nodes,
            "hours": hours,
            "nodes": [_get_node_status_with_devices(node) for node in simulation_engine.nodes]
        }
    
    except Exception as e:
        logger.error(f"Failed to start simulation: {str(e)}")
        raise


@app.get("/api/simulation/status")
async def get_simulation_status():
    """Get current simulation status with device information."""
    
    if not simulation_engine:
        return {"status": "not_running"}
    
    try:
        # Run next simulation step
        if simulation_engine.current_hour < 24:  # Arbitrary limit
            simulation_engine.run_simulation(hours=simulation_engine.current_hour + 1)
        
        nodes_status = [_get_node_status_with_devices(node) for node in simulation_engine.nodes]
        
        return {
            "status": "running",
            "current_hour": simulation_engine.current_hour,
            "nodes": nodes_status,
            "node_count": len(nodes_status)
        }
    
    except Exception as e:
        logger.error(f"Error getting simulation status: {str(e)}")
        return {"status": "error", "error": str(e)}


@app.get("/api/simulation/report")
async def get_simulation_report():
    """Get full simulation report with device data."""
    
    if not simulation_engine:
        return {"error": "No simulation running"}
    
    return simulation_engine.get_report()


@app.post("/api/simulation/stop")
async def stop_simulation():
    """Stop the running simulation."""
    
    global simulation_engine
    simulation_engine = None
    
    return {"status": "stopped"}


# NEW ENDPOINTS FOR NILM SYSTEM
@app.get("/api/node/{node_id}/devices")
async def get_node_devices(node_id: str):
    """Get all devices on a specific node."""
    
    if not simulation_engine:
        return {"error": "No simulation running"}
    
    try:
        # Find node by ID
        node = next((n for n in simulation_engine.nodes if n.house_id == node_id), None)
        
        if not node:
            return {"error": f"Node {node_id} not found"}
        
        nilm_status = node.nilm_controller.get_status()
        
        return {
            "node_id": node_id,
            "total_load": nilm_status['total_load'],
            "devices_on": nilm_status['devices_on'],
            "total_devices": nilm_status['device_count'],
            "devices": nilm_status['devices']
        }
    
    except Exception as e:
        logger.error(f"Error getting devices for {node_id}: {str(e)}")
        return {"error": str(e)}


@app.get("/api/node/{node_id}/nilm-status")
async def get_node_nilm_status(node_id: str):
    """Get NILM power management status for a node."""
    
    if not simulation_engine:
        return {"error": "No simulation running"}
    
    try:
        # Find node by ID
        node = next((n for n in simulation_engine.nodes if n.house_id == node_id), None)
        
        if not node:
            return {"error": f"Node {node_id} not found"}
        
        nilm_status = node.nilm_controller.get_status()
        battery_pct = (node.battery_current / node.battery_max) * 100
        
        return {
            "node_id": node_id,
            "battery_level": battery_pct,
            "power_mode": node.power_strategy.current_mode.value,
            "total_load": nilm_status['total_load'],
            "shedding_active": node.nilm_controller.shedding_active,
            "devices_on": nilm_status['devices_on'],
            "total_devices": nilm_status['device_count'],
            "critical_devices": nilm_status['devices_by_priority']['critical'],
            "devices_by_priority": nilm_status['devices_by_priority']
        }
    
    except Exception as e:
        logger.error(f"Error getting NILM status for {node_id}: {str(e)}")
        return {"error": str(e)}


@app.post("/api/node/{node_id}/device/{device_id}/toggle")
async def toggle_device(node_id: str, device_id: str):
    """Manually toggle a device on/off."""
    
    if not simulation_engine:
        return {"error": "No simulation running"}
    
    try:
        node = next((n for n in simulation_engine.nodes if n.house_id == node_id), None)
        
        if not node:
            return {"error": f"Node {node_id} not found"}
        
        device = node.nilm_controller.devices.get(device_id)
        
        if not device:
            return {"error": f"Device {device_id} not found"}
        
        if not device.is_controllable:
            return {"error": f"Device {device.name} cannot be controlled"}
        
        # Toggle device
        if device.is_on:
            device.turn_off()
            action = "turned_off"
        else:
            device.turn_on()
            action = "turned_on"
        
        logger.info(f"Device {device.name} on {node_id} {action}")
        
        return {
            "device_id": device_id,
            "device_name": device.name,
            "action": action,
            "is_on": device.is_on,
            "current_load": device.current_load
        }
    
    except Exception as e:
        logger.error(f"Error toggling device: {str(e)}")
        return {"error": str(e)}


@app.post("/api/node/{node_id}/device/{device_id}/priority")
async def set_device_priority(node_id: str, device_id: str, priority: int):
    """Set device priority (0=LOW, 1=NORMAL, 2=HIGH, 3=CRITICAL)."""
    
    if not simulation_engine:
        return {"error": "No simulation running"}
    
    try:
        if not 0 <= priority <= 3:
            return {"error": "Priority must be 0-3 (0=LOW, 1=NORMAL, 2=HIGH, 3=CRITICAL)"}
        
        node = next((n for n in simulation_engine.nodes if n.house_id == node_id), None)
        
        if not node:
            return {"error": f"Node {node_id} not found"}
        
        device = node.nilm_controller.devices.get(device_id)
        
        if not device:
            return {"error": f"Device {device_id} not found"}
        
        # Update priority
        device.priority = PriorityLevel(priority)
        
        logger.info(f"Device {device.name} on {node_id} priority set to {device.priority.name}")
        
        return {
            "device_id": device_id,
            "device_name": device.name,
            "priority": priority,
            "priority_label": device.priority.name
        }
    
    except Exception as e:
        logger.error(f"Error setting priority: {str(e)}")
        return {"error": str(e)}


@app.post("/api/node/{node_id}/manual-shed")
async def manual_power_shed(node_id: str, watts: int):
    """Manually shed specified watts from a node."""
    
    if not simulation_engine:
        return {"error": "No simulation running"}
    
    try:
        if watts < 0:
            return {"error": "Watts must be positive"}
        
        node = next((n for n in simulation_engine.nodes if n.house_id == node_id), None)
        
        if not node:
            return {"error": f"Node {node_id} not found"}
        
        # Execute shedding
        result = node.nilm_controller.shed_power(watts)
        
        logger.info(f"Manual shed on {node_id}: {result['watts_freed']}W from {len(result['devices_shed'])} devices")
        
        return {
            "node_id": node_id,
            "watts_requested": watts,
            "watts_freed": result['watts_freed'],
            "devices_shed": result['devices_shed'],
            "success": result['success']
        }
    
    except Exception as e:
        logger.error(f"Error manual shedding: {str(e)}")
        return {"error": str(e)}


# This allows Flask/Uvicorn to run
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        app,
        host="0.0.0.0",
        port=8000,
        reload=True  # Auto-reload on code changes
    )