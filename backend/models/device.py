from enum import Enum
from dataclasses import dataclass, field
from typing import Optional
from datetime import datetime

class DeviceType(str, Enum):
    """Enum for device types"""
    REFRIGERATOR = "refrigerator"
    MEDICAL = "medical"
    COOKING = "cooking"
    HEATING = "heating"
    LIGHTING = "lighting"
    WATER_PUMP = "water_pump"
    OTHER = "other"


class PriorityLevel(int, Enum):
    """Priority levels for power management
    CRITICAL: Must never be cut (medical, fridge)
    HIGH: Important but can be cut if needed (stove, heater)
    NORMAL: Can be cut (fans, TVs)
    LOW: First to be cut (decorative lights, non-essentials)
    """
    CRITICAL = 3
    HIGH = 2
    NORMAL = 1
    LOW = 0


@dataclass
class Device:
    """Represents a single household device"""
    
    id: str
    name: str
    device_type: DeviceType
    power_consumption: int  # Watts
    priority: PriorityLevel
    is_controllable: bool = True  # Can this device be cut/limited?
    is_on: bool = False
    current_load: int = 0  # Actual watts being used right now
    
    def __post_init__(self):
        """Validate device properties"""
        if self.power_consumption < 0:
            raise ValueError(f"Power consumption cannot be negative: {self.power_consumption}")
        
        if self.current_load < 0 or self.current_load > self.power_consumption:
            raise ValueError(f"Current load must be between 0 and {self.power_consumption}")
        
        # Critical devices should not be controllable
        if self.priority == PriorityLevel.CRITICAL and not self.is_controllable:
            pass  # This is fine - critical devices that can't be cut
        
    def turn_on(self):
        """Turn device on"""
        self.is_on = True
        self.current_load = self.power_consumption
    
    def turn_off(self):
        """Turn device off"""
        self.is_on = False
        self.current_load = 0
    
    def set_load_percentage(self, percentage: float):
        """Limit device to a percentage of max power (0-100)"""
        if not 0 <= percentage <= 100:
            raise ValueError("Percentage must be between 0 and 100")
        self.current_load = int(self.power_consumption * (percentage / 100))
    
    def get_status(self):
        """Get device status as dictionary"""
        return {
            "id": self.id,
            "name": self.name,
            "type": self.device_type.value,
            "power_consumption": self.power_consumption,
            "priority": self.priority.value,
            "priority_label": self.priority.name,
            "is_on": self.is_on,
            "current_load": self.current_load,
            "is_controllable": self.is_controllable,
            "percentage": (self.current_load / self.power_consumption * 100) if self.power_consumption > 0 else 0
        }