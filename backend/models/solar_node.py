# backend/models/solar_node.py
from dataclasses import dataclass
from enum import Enum
from datetime import datetime
import logging

logger = logging.getLogger(__name__)

class NodeStatus(Enum):
    """Possible states of a node."""
    HEALTHY = "healthy"
    WARNING = "warning"
    CRITICAL = "critical"
    OFFLINE = "offline"

class SolarNode:
    """
    Represents a single node in the mesh network.
    
    Each node has:
    - Solar panels for energy generation
    - Battery storage
    - Connected devices (managed by NILM controller)
    - Smart power management
    
    Key design: Every function validates inputs and handles errors gracefully.
    """
    
    def __init__(self, house_id, battery_capacity_wh, initial_charge_wh):
        """Initialize a node with validation."""
        
        # Validate inputs (ALWAYS validate user input!)
        if battery_capacity_wh <= 0:
            raise ValueError(f"Battery capacity must be positive, got {battery_capacity_wh}")
        
        if initial_charge_wh < 0 or initial_charge_wh > battery_capacity_wh:
            raise ValueError(f"Initial charge must be between 0 and {battery_capacity_wh}")
        
        # Node identification
        self.house_id = house_id
        
        # Battery system
        self.battery_max = battery_capacity_wh
        self.battery_current = initial_charge_wh
        
        # Solar system
        self.solar_generation = 0.0  # Watts
        self.solar_panel_power = 100.0  # Max panel power (watts)
        
        # Load/Demand
        self.power_demand = 0.0  # Traditional demand (for compatibility)
        
        # Network status
        self.is_online = True
        
        # NILM System (added by SimulationEngine)
        self.nilm_controller = None  # Will be initialized with devices
        self.power_strategy = None  # Will handle power shedding
        
        # Tracking/Logging
        self.fault_log = []
        
        logger.info(f"Initialized node {house_id} with {battery_capacity_wh}Wh capacity")
    
    def update_environment(self, sun_intensity):
        """
        Update the node based on environmental conditions.
        
        Args:
            sun_intensity: Value 0.0-1.0 representing sun strength
        
        Returns:
            bool: True if successful, False if error
        """
        try:
            # Validate sun_intensity
            if not 0.0 <= sun_intensity <= 1.0:
                logger.warning(f"Sun intensity {sun_intensity} out of range, clamping")
                sun_intensity = max(0.0, min(1.0, sun_intensity))
            
            # Calculate solar generation based on panel power and sun intensity
            self.solar_generation = self.solar_panel_power * sun_intensity
            
            # Calculate random power demand (for backward compatibility with mesh optimizer)
            import random
            self.power_demand = random.uniform(2, 12)  # 2-12W random load
            
            # Note: Battery update is now handled by SimulationEngine with NILM load
            # This method just updates the environmental readings
            
            return True
        
        except Exception as e:
            logger.error(f"Error updating {self.house_id}: {str(e)}")
            self.fault_log.append(f"Update error: {str(e)}")
            return False
    
    def get_status(self):
        """
        Return comprehensive status (with error handling).
        
        Returns:
            dict: Current node status with battery, generation, demand, etc.
        """
        try:
            balance = self.solar_generation - self.power_demand
            battery_pct = (self.battery_current / self.battery_max) * 100
            
            # Determine status based on battery level
            if not self.is_online:
                status = NodeStatus.OFFLINE.value
            elif battery_pct < 10:
                status = NodeStatus.CRITICAL.value
            elif battery_pct < 30:
                status = NodeStatus.WARNING.value
            else:
                status = NodeStatus.HEALTHY.value
            
            return {
                "id": self.house_id,
                "battery_pct": round(battery_pct, 2),
                "battery_wh": round(self.battery_current, 2),
                "generation": round(self.solar_generation, 2),
                "demand": round(self.power_demand, 2),
                "balance": round(balance, 2),
                "status": status,
                "is_online": self.is_online
            }
        
        except Exception as e:
            logger.error(f"Error getting status for {self.house_id}: {str(e)}")
            return {"id": self.house_id, "error": str(e)}
    
    def set_battery(self, wh):
        """
        Directly set battery charge (for simulation updates).
        
        Args:
            wh: Battery charge in Wh
        """
        self.battery_current = max(0.0, min(self.battery_max, wh))
    
    def get_battery_percentage(self):
        """Get battery level as percentage."""
        return (self.battery_current / self.battery_max) * 100
    
    def is_critical(self):
        """Check if node is in critical battery state."""
        return self.get_battery_percentage() < 10
    
    def is_warning(self):
        """Check if node is in warning battery state."""
        return self.get_battery_percentage() < 30
    
    def __repr__(self):
        """String representation of node."""
        return f"SolarNode({self.house_id}, {self.get_battery_percentage():.1f}%)"