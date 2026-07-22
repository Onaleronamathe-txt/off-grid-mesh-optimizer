from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import asyncio
from backend.simulation_engine import SimulationEngine
from config.settings import settings
from backend.utils.logger import setup_logger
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


@app.post("/api/simulation/start")
async def start_simulation(num_nodes: int = 5, hours: int = 24):
    """
    Start a new simulation.
    
    Args:
        num_nodes: Number of nodes (1-100)
        hours: Hours to simulate (1-168)
    
    Returns:
        Simulation ID and initial status
    """
    
    if not 1 <= num_nodes <= settings.MAX_NODES:
        raise ValueError(f"Nodes must be 1-{settings.MAX_NODES}")
    
    if not 1 <= hours <= 168:
        raise ValueError("Hours must be 1-168")
    
    try:
        global simulation_engine
        simulation_engine = SimulationEngine(num_nodes=num_nodes)
        
        logger.info(f"Starting simulation: {num_nodes} nodes, {hours} hours")
        
        return {
            "status": "started",
            "simulation_id": "sim_001",  # TODO: Generate unique ID
            "num_nodes": num_nodes,
            "hours": hours,
            "nodes": [node.get_status() for node in simulation_engine.nodes]
        }
    
    except Exception as e:
        logger.error(f"Failed to start simulation: {str(e)}")
        raise


@app.get("/api/simulation/status")
async def get_simulation_status():
    """Get current simulation status."""
    
    if not simulation_engine:
        return {"status": "not_running"}
    
    try:
        nodes_status = [node.get_status() for node in simulation_engine.nodes]
        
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
    """Get full simulation report."""
    
    if not simulation_engine:
        return {"error": "No simulation running"}
    
    return simulation_engine.get_report()


@app.post("/api/simulation/stop")
async def stop_simulation():
    """Stop the running simulation."""
    
    global simulation_engine
    simulation_engine = None
    
    return {"status": "stopped"}


# This allows Flask/Uvicorn to run
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        app,
        host="0.0.0.0",
        port=8000,
        reload=True  # Auto-reload on code changes
    )