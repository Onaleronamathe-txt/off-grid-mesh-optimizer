from typing import List, Dict, Optional
from backend.models.device import Device, PriorityLevel, DeviceType
from backend.utils.logger import setup_logger

logger = setup_logger(__name__)


class NILMController:
    """
    Non-Intrusive Load Monitoring (NILM) Controller
    Manages all devices on a node and makes power shedding decisions
    """
    
    def __init__(self, node_id: str):
        self.node_id = node_id
        self.devices: Dict[str, Device] = {}
        self.shedding_active = False
        self.previous_shedding_state = False
        
    def add_device(self, device: Device) -> bool:
        """Add a device to this node"""
        if device.id in self.devices:
            logger.warning(f"Device {device.id} already exists on node {self.node_id}")
            return False
        
        self.devices[device.id] = device
        logger.info(f"Added device {device.name} ({device.id}) to node {self.node_id}")
        return True
    
    def remove_device(self, device_id: str) -> bool:
        """Remove a device from this node"""
        if device_id not in self.devices:
            logger.warning(f"Device {device_id} not found on node {self.node_id}")
            return False
        
        device = self.devices.pop(device_id)
        logger.info(f"Removed device {device.name} from node {self.node_id}")
        return True
    
    def get_total_load(self) -> int:
        """Calculate total power consumption from all devices"""
        return sum(device.current_load for device in self.devices.values())
    
    def get_available_devices(self, priority_only: Optional[PriorityLevel] = None) -> List[Device]:
        """
        Get devices, optionally filtered by priority
        Returns devices sorted by priority (highest first) then by consumption
        """
        devices = self.devices.values()
        
        if priority_only is not None:
            devices = [d for d in devices if d.priority == priority_only]
        
        # Sort by priority (descending) then by power consumption (descending)
        return sorted(devices, key=lambda d: (-d.priority.value, -d.power_consumption))
    
    def monitor_load(self) -> Dict:
        """Monitor current load and return status"""
        total_load = self.get_total_load()
        on_devices = len([d for d in self.devices.values() if d.is_on])
        
        return {
            "total_load": total_load,
            "devices_on": on_devices,
            "devices_off": len(self.devices) - on_devices,
            "shedding_active": self.shedding_active
        }
    
    def shed_power(self, watts_to_free: int) -> Dict:
        """
        Shed (cut) power to free up specified watts
        Respects priority: cuts LOW first, then NORMAL, then HIGH
        Never cuts CRITICAL devices
        
        Returns: Dict with devices shed and watts freed
        """
        logger.info(f"Starting power shedding on node {self.node_id}: need to free {watts_to_free}W")
        
        devices_shed = []
        watts_freed = 0
        
        # Order of shedding: LOW → NORMAL → HIGH (never CRITICAL)
        priority_order = [PriorityLevel.LOW, PriorityLevel.NORMAL, PriorityLevel.HIGH]
        
        for priority in priority_order:
            if watts_freed >= watts_to_free:
                break
            
            # Get devices at this priority level
            devices_at_priority = [
                d for d in self.devices.values()
                if d.priority == priority and d.is_on and d.is_controllable
            ]
            
            # Sort by power consumption (cut highest consumers first)
            devices_at_priority.sort(key=lambda d: -d.current_load)
            
            for device in devices_at_priority:
                if watts_freed >= watts_to_free:
                    break
                
                device.turn_off()
                watts_freed += device.current_load
                devices_shed.append(device.get_status())
                logger.warning(f"Shed device: {device.name} ({device.current_load}W)")
        
        self.shedding_active = True
        logger.info(f"Power shedding complete: freed {watts_freed}W from {len(devices_shed)} devices")
        
        return {
            "watts_freed": watts_freed,
            "devices_shed": devices_shed,
            "success": watts_freed >= watts_to_free
        }
    
    def restore_power(self, prioritize_critical: bool = True) -> Dict:
        """
        Restore power to devices in priority order
        If prioritize_critical=True, critical devices are restored first
        
        Returns: Dict with devices restored
        """
        logger.info(f"Restoring power on node {self.node_id}")
        
        devices_restored = []
        
        # Determine restoration order
        if prioritize_critical:
            priority_order = [PriorityLevel.CRITICAL, PriorityLevel.HIGH, PriorityLevel.NORMAL, PriorityLevel.LOW]
        else:
            priority_order = [PriorityLevel.HIGH, PriorityLevel.NORMAL, PriorityLevel.LOW, PriorityLevel.CRITICAL]
        
        for priority in priority_order:
            devices_at_priority = [
                d for d in self.devices.values()
                if d.priority == priority and not d.is_on and d.is_controllable
            ]
            
            for device in devices_at_priority:
                device.turn_on()
                devices_restored.append(device.get_status())
                logger.info(f"Restored device: {device.name}")
        
        self.shedding_active = False
        logger.info(f"Power restoration complete: restored {len(devices_restored)} devices")
        
        return {
            "devices_restored": devices_restored,
            "count": len(devices_restored)
        }
    
    def limit_power(self, percentage: float) -> Dict:
        """
        Limit all devices to a percentage of their max power
        Useful for brownout scenarios
        
        Args:
            percentage: 0-100, where 100 is full power
        
        Returns: Dict with devices limited
        """
        if not 0 <= percentage <= 100:
            raise ValueError("Percentage must be between 0 and 100")
        
        logger.info(f"Limiting power on node {self.node_id} to {percentage}%")
        
        devices_limited = []
        
        for device in self.devices.values():
            if device.is_on and device.is_controllable:
                device.set_load_percentage(percentage)
                devices_limited.append(device.get_status())
        
        return {
            "devices_limited": devices_limited,
            "count": len(devices_limited),
            "percentage": percentage
        }
    
    def emergency_shutdown(self) -> Dict:
        """
        Emergency shutdown: turn off all non-critical devices
        Keep only CRITICAL devices running
        """
        logger.critical(f"EMERGENCY SHUTDOWN on node {self.node_id}")
        
        devices_off = []
        
        for device in self.devices.values():
            if device.priority != PriorityLevel.CRITICAL and device.is_on:
                device.turn_off()
                devices_off.append(device.get_status())
                logger.critical(f"Emergency OFF: {device.name}")
        
        self.shedding_active = True
        
        return {
            "devices_off": devices_off,
            "count": len(devices_off),
            "critical_devices_on": [
                d.get_status() for d in self.devices.values()
                if d.priority == PriorityLevel.CRITICAL
            ]
        }
    
    def get_status(self) -> Dict:
        """Get complete NILM status for this node"""
        total_load = self.get_total_load()
        
        return {
            "node_id": self.node_id,
            "total_load": total_load,
            "shedding_active": self.shedding_active,
            "device_count": len(self.devices),
            "devices_on": len([d for d in self.devices.values() if d.is_on]),
            "devices_off": len([d for d in self.devices.values() if not d.is_on]),
            "devices": [device.get_status() for device in self.devices.values()],
            "devices_by_priority": {
                "critical": [d.get_status() for d in self.devices.values() if d.priority == PriorityLevel.CRITICAL],
                "high": [d.get_status() for d in self.devices.values() if d.priority == PriorityLevel.HIGH],
                "normal": [d.get_status() for d in self.devices.values() if d.priority == PriorityLevel.NORMAL],
                "low": [d.get_status() for d in self.devices.values() if d.priority == PriorityLevel.LOW],
            }
        }