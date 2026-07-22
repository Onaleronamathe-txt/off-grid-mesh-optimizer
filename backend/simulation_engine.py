import math
from backend.models.solar_node import SolarNode
from backend.models.device import Device, DeviceType, PriorityLevel
from backend.services.mesh_optimizer import MeshOptimizer
from backend.services.nilm_controller import NILMController
from backend.services.power_shedding_strategy import PowerSheddingStrategy
from backend.utils.logger import setup_logger

logger = setup_logger(__name__)


class SimulationEngine:
    """Main simulation controller with NILM power management."""
    
    def __init__(self, num_nodes=5):
        """Initialize simulation with specified nodes and NILM controllers."""
        if num_nodes > 100:
            raise ValueError("Cannot create more than 100 nodes")
        
        self.nodes = []
        self.optimizer = MeshOptimizer()
        self.current_hour = 0
        
        # Create nodes with NILM controllers
        for i in range(num_nodes):
            node = SolarNode(
                house_id=f"Shack_{chr(65 + i)}",  # A, B, C, D, E...
                battery_capacity_wh=100.0,
                initial_charge_wh=50.0 + (i * 10)  # Vary initial charges
            )
            
            # Initialize NILM system for this node
            node.nilm_controller = NILMController(node_id=node.house_id)
            node.power_strategy = PowerSheddingStrategy(node.nilm_controller)
            
            # Add devices to this node
            self._initialize_node_devices(node)
            
            self.nodes.append(node)
        
        logger.info(f"Simulation initialized with {num_nodes} nodes (with NILM)")
    
    def _initialize_node_devices(self, node):
        """Add sample devices to a node representing household appliances."""
        devices = [
            # CRITICAL devices - must never lose power
            Device(
                id=f"{node.house_id}_fridge",
                name="Refrigerator",
                device_type=DeviceType.REFRIGERATOR,
                power_consumption=150,
                priority=PriorityLevel.CRITICAL,
                is_controllable=False  # Cannot be cut
            ),
            Device(
                id=f"{node.house_id}_medical",
                name="Medical Equipment",
                device_type=DeviceType.MEDICAL,
                power_consumption=100,
                priority=PriorityLevel.CRITICAL,
                is_controllable=False  # Cannot be cut
            ),
            
            # HIGH priority devices - important but can be cut if battery critical
            Device(
                id=f"{node.house_id}_stove",
                name="Electric Stove",
                device_type=DeviceType.COOKING,
                power_consumption=2000,
                priority=PriorityLevel.HIGH,
                is_controllable=True
            ),
            Device(
                id=f"{node.house_id}_water_heater",
                name="Water Heater",
                device_type=DeviceType.HEATING,
                power_consumption=1500,
                priority=PriorityLevel.HIGH,
                is_controllable=True
            ),
            
            # NORMAL priority devices
            Device(
                id=f"{node.house_id}_tv",
                name="Television",
                device_type=DeviceType.OTHER,
                power_consumption=200,
                priority=PriorityLevel.NORMAL,
                is_controllable=True
            ),
            Device(
                id=f"{node.house_id}_pump",
                name="Water Pump",
                device_type=DeviceType.WATER_PUMP,
                power_consumption=500,
                priority=PriorityLevel.NORMAL,
                is_controllable=True
            ),
            
            # LOW priority devices - cut first when battery is low
            Device(
                id=f"{node.house_id}_lights",
                name="House Lights",
                device_type=DeviceType.LIGHTING,
                power_consumption=100,
                priority=PriorityLevel.LOW,
                is_controllable=True
            ),
            Device(
                id=f"{node.house_id}_fan",
                name="Fan",
                device_type=DeviceType.OTHER,
                power_consumption=80,
                priority=PriorityLevel.LOW,
                is_controllable=True
            ),
        ]
        
        # Add all devices to NILM controller and turn them on
        for device in devices:
            device.turn_on()  # All devices start on
            node.nilm_controller.add_device(device)
        
        logger.info(f"Initialized {len(devices)} devices for {node.house_id}")
    
    def run_simulation(self, hours=5):
        """Run the simulation for N hours with NILM power management."""
        try:
            logger.info(f"Starting simulation for {hours} hours")
            
            for hour in range(1, hours + 1):
                self.current_hour = hour
                
                # Calculate sun intensity (peaks at noon)
                sun_intensity = max(0.0, math.sin((hour / 24) * math.pi))
                
                logger.info(f"--- Hour {hour} (Sun: {sun_intensity:.2f}) ---")
                
                # Update all nodes
                for node in self.nodes:
                    # Step 1: Update environment (solar generation)
                    node.update_environment(sun_intensity)
                    
                    # Step 2: Apply NILM power management strategy based on battery level
                    battery_pct = (node.battery_current / node.battery_max) * 100
                    strategy_result = node.power_strategy.apply_strategy(
                        battery_level=battery_pct,
                        battery_capacity=node.battery_max
                    )
                    
                    # Log power mode changes
                    if strategy_result['mode_changed']:
                        logger.warning(f"{node.house_id} changed to {strategy_result['power_mode'].upper()} mode")
                        for action in strategy_result['actions_taken']:
                            logger.warning(f"  → {action['action']}")
                    
                    # Step 3: Calculate load demand from NILM-controlled devices
                    nilm_load = node.nilm_controller.get_total_load()
                    
                    # Update battery with actual NILM load
                    # Discharge rate: NILM load - solar generation
                    solar_watts = node.solar_generation  # Already calculated in update_environment
                    net_watts = nilm_load - solar_watts
                    
                    # Update battery (Wh over 1 hour)
                    node.battery_current -= (net_watts / 1000.0)  # Convert to kWh per hour
                    
                    # Clamp battery
                    node.battery_current = max(0, min(node.battery_max, node.battery_current))
                    
                    # Get and log status
                    status = node.get_status()
                    nilm_status = node.nilm_controller.get_status()
                    
                    logger.info(f"{status['id']}: Battery {status['battery_pct']:.1f}% | "
                                f"Solar {solar_watts:.1f}W | Load {nilm_load}W | "
                                f"Devices ON {nilm_status['devices_on']}/{nilm_status['device_count']}")
                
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
        """Generate summary report with NILM data."""
        node_reports = []
        for node in self.nodes:
            nilm_status = node.nilm_controller.get_status()
            node_reports.append({
                "id": node.house_id,
                "battery_pct": (node.battery_current / node.battery_max) * 100,
                "current_load": nilm_status['total_load'],
                "devices_on": nilm_status['devices_on'],
                "total_devices": nilm_status['device_count'],
                "devices": nilm_status['devices']
            })
        
        return {
            "total_hours": self.current_hour,
            "nodes": node_reports,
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