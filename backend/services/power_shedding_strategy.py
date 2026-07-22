from enum import Enum
from backend.utils.logger import setup_logger
from backend.services.nilm_controller import NILMController

logger = setup_logger(__name__)


class PowerMode(str, Enum):
    """Power system operational modes based on battery level"""
    NORMAL = "normal"          # Battery 50-100%
    WARNING = "warning"        # Battery 20-49%
    CRITICAL = "critical"      # Battery 10-19%
    EMERGENCY = "emergency"    # Battery 0-9%


class PowerSheddingStrategy:
    """
    Strategy for shedding power based on battery level
    Automatically decides which devices to cut based on battery health
    """
    
    # Battery thresholds (percentages)
    THRESHOLD_WARNING = 50      # Enter warning mode
    THRESHOLD_CRITICAL = 20     # Enter critical mode
    THRESHOLD_EMERGENCY = 10    # Enter emergency mode
    THRESHOLD_RESTORE = 70      # Restore power when battery recovers
    
    def __init__(self, nilm_controller: NILMController):
        self.nilm = nilm_controller
        self.current_mode = PowerMode.NORMAL
        
    def determine_power_mode(self, battery_level: float) -> PowerMode:
        """Determine which power mode the system should be in"""
        if battery_level >= self.THRESHOLD_RESTORE:
            return PowerMode.NORMAL
        elif battery_level >= self.THRESHOLD_CRITICAL:
            return PowerMode.WARNING
        elif battery_level >= self.THRESHOLD_EMERGENCY:
            return PowerMode.CRITICAL
        else:
            return PowerMode.EMERGENCY
    
    def apply_strategy(self, battery_level: float, battery_capacity: int) -> Dict:
        """
        Main strategy function: called each simulation hour
        Decides what power actions to take based on battery level
        
        Args:
            battery_level: Current battery percentage (0-100)
            battery_capacity: Total battery capacity in Wh
        
        Returns:
            Dict with actions taken
        """
        new_mode = self.determine_power_mode(battery_level)
        previous_mode = self.current_mode
        self.current_mode = new_mode
        
        actions = {
            "battery_level": battery_level,
            "power_mode": new_mode.value,
            "mode_changed": new_mode != previous_mode,
            "actions_taken": []
        }
        
        # MODE: NORMAL - All devices can operate normally
        if new_mode == PowerMode.NORMAL:
            if previous_mode != PowerMode.NORMAL:
                logger.info(f"[{self.nilm.node_id}] Entering NORMAL mode (battery {battery_level}%)")
                result = self.nilm.restore_power(prioritize_critical=True)
                actions["actions_taken"].append({
                    "action": "restore_power",
                    "devices_restored": len(result["devices_restored"]),
                    "details": result
                })
        
        # MODE: WARNING - Battery 20-49%, shed LOW priority devices
        elif new_mode == PowerMode.WARNING:
            if previous_mode != PowerMode.WARNING:
                logger.warning(f"[{self.nilm.node_id}] Entering WARNING mode (battery {battery_level}%)")
                # Shed LOW priority devices to preserve power
                watts_to_free = self._estimate_watts_to_free(battery_level, battery_capacity)
                result = self.nilm.shed_power(watts_to_free)
                actions["actions_taken"].append({
                    "action": "shed_low_priority",
                    "watts_freed": result["watts_freed"],
                    "devices_shed": len(result["devices_shed"]),
                    "details": result
                })
        
        # MODE: CRITICAL - Battery 10-19%, shed LOW + MEDIUM devices
        elif new_mode == PowerMode.CRITICAL:
            if previous_mode != PowerMode.CRITICAL:
                logger.critical(f"[{self.nilm.node_id}] Entering CRITICAL mode (battery {battery_level}%)")
                # More aggressive shedding
                watts_to_free = self._estimate_watts_to_free(battery_level, battery_capacity, aggressive=True)
                result = self.nilm.shed_power(watts_to_free)
                actions["actions_taken"].append({
                    "action": "shed_medium_priority",
                    "watts_freed": result["watts_freed"],
                    "devices_shed": len(result["devices_shed"]),
                    "details": result
                })
        
        # MODE: EMERGENCY - Battery < 10%, keep only CRITICAL devices
        elif new_mode == PowerMode.EMERGENCY:
            if previous_mode != PowerMode.EMERGENCY:
                logger.critical(f"[{self.nilm.node_id}] EMERGENCY MODE (battery {battery_level}%)")
                result = self.nilm.emergency_shutdown()
                actions["actions_taken"].append({
                    "action": "emergency_shutdown",
                    "devices_off": len(result["devices_off"]),
                    "critical_devices_on": len(result["critical_devices_on"]),
                    "details": result
                })
        
        return actions
    
    def _estimate_watts_to_free(self, battery_level: float, battery_capacity: int, aggressive: bool = False) -> int:
        """
        Estimate how many watts we need to free based on battery level
        
        Logic:
        - At lower battery, free more power
        - This helps the battery recover instead of draining to 0%
        """
        # Calculate deficit: how much power do we need to save?
        if aggressive:
            # In critical mode, be more conservative
            target_reduction = 0.6  # Free 60% of capacity
        else:
            # In warning mode, moderate reduction
            target_reduction = 0.4  # Free 40% of capacity
        
        # Rough estimate: assume 100W average consumption per device
        estimated_current_load = self.nilm.get_total_load()
        watts_to_free = int(estimated_current_load * target_reduction)
        
        return max(watts_to_free, 100)  # At minimum, free 100W
    
    def get_status(self) -> Dict:
        """Get current strategy status"""
        return {
            "current_mode": self.current_mode.value,
            "thresholds": {
                "restore": self.THRESHOLD_RESTORE,
                "normal": self.THRESHOLD_WARNING,
                "warning": self.THRESHOLD_CRITICAL,
                "critical": self.THRESHOLD_EMERGENCY,
                "emergency": 0
            },
            "nilm_status": self.nilm.get_status()
        }