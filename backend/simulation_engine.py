# backend/simulation_engine.py
import math
from backend.models.solar_node import SolarNode
from backend.services.mesh_optimizer import MeshOptimizer
from backend.utils.logger import setup_logger

logger = setup_logger(__name__)

class SimulationEngine:
    """Main simulation controller."""
    
    def __init__(self, num_nodes=5):
        """Initialize simulation with specified nodes."""
        if num_nodes > 100:
            raise ValueError("Cannot create more than 100 nodes")
        
        self.nodes = []
        self.optimizer = MeshOptimizer()
        self.current_hour = 0
        
        # Create nodes
        for i in range(num_nodes):
            node = SolarNode(
                house_id=f"Shack_{chr(65 + i)}",  # A, B, C, D, E...
                battery_capacity_wh=100.0,
                initial_charge_wh=50.0 + (i * 10)  # Vary initial charges
            )
            self.nodes.append(node)
        
        logger.info(f"Simulation initialized with {num_nodes} nodes")
    
    def run_simulation(self, hours=5):
        """Run the simulation for N hours."""
        try:
            logger.info(f"Starting simulation for {hours} hours")
            
            for hour in range(1, hours + 1):
                self.current_hour = hour
                
                # Calculate sun intensity (peaks at noon)
                sun_intensity = max(0.0, math.sin((hour / 24) * math.pi))
                
                logger.info(f"--- Hour {hour} (Sun: {sun_intensity:.2f}) ---")
                
                # Update all nodes
                for node in self.nodes:
                    node.update_environment(sun_intensity)
                    status = node.get_status()
                    logger.info(f"{status['id']}: Battery {status['battery_pct']:.1f}% | "
                                f"Balance {status['balance']:.2f}W | Status {status['status']}")
                
                # Run optimization
                transfers = self.optimizer.optimize_transfers(self.nodes)
                successful = self.optimizer.execute_transfers(self.nodes, transfers)
                
                if transfers:
                    logger.info(f"Executed {successful}/{len(transfers)} transfers")
            
            logger.info("Simulation completed successfully")
        
        except Exception as e:
            logger.error(f"Simulation failed: {str(e)}")
            raise
    
    def get_report(self):
        """Generate summary report."""
        return {
            "total_hours": self.current_hour,
            "nodes": [node.get_status() for node in self.nodes],
            "transfers_executed": len(self.optimizer.transfer_history)
        }

if __name__ == "__main__":
    try:
        engine = SimulationEngine(num_nodes=3)
        engine.run_simulation(hours=5)
        report = engine.get_report()
        logger.info(f"\nFinal report: {report}")
    except Exception as e:
        logger.error(f"Failed: {str(e)}")