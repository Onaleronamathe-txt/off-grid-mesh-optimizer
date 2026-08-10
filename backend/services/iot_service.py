"""
IoT Service - Handles all device connections with retry logic & error handling
Supports: Victron, SolarEdge, Shelly, MODBUS
"""

import asyncio
import logging
from datetime import datetime, timedelta
from typing import Dict, Optional, List
import aiohttp
from abc import ABC, abstractmethod

from .iot_models import (
    DeviceReading, DeviceConfig, DeviceType, DeviceStatus,
    BatteryReading, SolarReading, InverterReading, LoadReading,
    ShellyDeviceReading, Alert, AlertRule, AlertSeverity
)

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


# ============ BASE DEVICE ADAPTER ============

class DeviceAdapter(ABC):
    """Abstract base class for all device adapters"""
    
    def __init__(self, config: DeviceConfig):
        self.config = config
        self.device_id = config.device_id
        self.device_type = config.device_type
        self.last_reading: Optional[DeviceReading] = None
        self.last_error: Optional[str] = None
        self.consecutive_failures = 0
        self.session: Optional[aiohttp.ClientSession] = None
    
    @abstractmethod
    async def fetch_data(self) -> DeviceReading:
        """Fetch data from device - implement in subclass"""
        pass
    
    async def read_with_retry(self) -> DeviceReading:
        """
        Fetch data with exponential backoff retry logic
        Returns error DeviceReading if all retries exhausted
        """
        retry_count = 0
        backoff_delay = self.config.retry_delay
        
        while retry_count < self.config.retry_attempts:
            try:
                logger.info(f"[{self.device_id}] Fetching data (attempt {retry_count + 1})")
                reading = await asyncio.wait_for(
                    self.fetch_data(),
                    timeout=self.config.timeout
                )
                
                # Success - reset failure counter
                self.consecutive_failures = 0
                self.last_error = None
                self.last_reading = reading
                
                logger.info(f"[{self.device_id}] Data fetched successfully")
                return reading
                
            except asyncio.TimeoutError as e:
                logger.warning(f"[{self.device_id}] Timeout on attempt {retry_count + 1}")
                retry_count += 1
                if retry_count < self.config.retry_attempts:
                    await asyncio.sleep(backoff_delay)
                    backoff_delay *= 1.5  # Exponential backoff
                    
            except Exception as e:
                logger.error(f"[{self.device_id}] Error on attempt {retry_count + 1}: {str(e)}")
                self.last_error = str(e)
                retry_count += 1
                if retry_count < self.config.retry_attempts:
                    await asyncio.sleep(backoff_delay)
                    backoff_delay *= 1.5
        
        # All retries exhausted
        self.consecutive_failures += 1
        logger.error(f"[{self.device_id}] All {self.config.retry_attempts} retries failed")
        
        return DeviceReading(
            device_id=self.device_id,
            device_type=self.device_type,
            status=DeviceStatus.ERROR,
            error_message=f"Failed after {self.config.retry_attempts} attempts: {self.last_error}"
        )
    
    async def close(self):
        """Cleanup resources"""
        if self.session:
            await self.session.close()


# ============ VICTRON ADAPTER ============

class VictronAdapter(DeviceAdapter):
    """Victron Energy VRM API adapter"""
    
    async def fetch_data(self) -> DeviceReading:
        if not self.config.victron:
            raise ValueError("Victron config missing")
        
        if not self.session:
            self.session = aiohttp.ClientSession()
        
        vrm_config = self.config.victron
        url = f"https://vrm.victronenergy.com/api/v2/installations/{vrm_config.vrm_portal_id}/live"
        
        headers = {
            'X-Authorization': f'Token {vrm_config.vrm_auth_token}',
            'Accept': 'application/json'
        }
        
        try:
            async with self.session.get(url, headers=headers, timeout=self.config.timeout) as resp:
                if resp.status != 200:
                    raise Exception(f"HTTP {resp.status}: {await resp.text()}")
                
                api_data = await resp.json()
                data = api_data.get('data', {})
                
                # Parse battery data
                battery = BatteryReading(
                    voltage=float(data.get('com.victronenergy.battery/0/Voltage', 0) or 0),
                    current=float(data.get('com.victronenergy.battery/0/Current', 0) or 0),
                    power=float(data.get('com.victronenergy.battery/0/Power', 0) or 0),
                    soc=float(data.get('com.victronenergy.battery/0/Soc', 0) or 0),
                    temperature=data.get('com.victronenergy.battery/0/Temp'),
                    time_to_go=data.get('com.victronenergy.battery/0/TimeToGo'),
                    consumed_ah=data.get('com.victronenergy.battery/0/ConsumedAmphours'),
                )
                
                # Parse solar data
                solar = SolarReading(
                    voltage=float(data.get('com.victronenergy.solarcharger/0/Voltage', 0) or 0),
                    current=float(data.get('com.victronenergy.solarcharger/0/Current', 0) or 0),
                    power=float(data.get('com.victronenergy.solarcharger/0/Power', 0) or 0),
                    panel_voltage=data.get('com.victronenergy.solarcharger/0/PanelVoltage'),
                    panel_power=data.get('com.victronenergy.solarcharger/0/PanelPower'),
                    daily_yield=data.get('com.victronenergy.solarcharger/0/Yield/D'),
                )
                
                return DeviceReading(
                    device_id=self.device_id,
                    device_type=self.device_type,
                    status=DeviceStatus.ONLINE,
                    battery=battery,
                    solar=solar,
                    location=self.config.location,
                    mesh_node_id=self.config.mesh_node_id,
                    raw_data=data
                )
        
        except Exception as e:
            logger.error(f"Victron fetch error: {str(e)}")
            raise


# ============ SOLAREDGE ADAPTER ============

class SolarEdgeAdapter(DeviceAdapter):
    """SolarEdge Inverter API adapter"""
    
    async def fetch_data(self) -> DeviceReading:
        if not self.config.solaredge:
            raise ValueError("SolarEdge config missing")
        
        if not self.session:
            self.session = aiohttp.ClientSession()
        
        se_config = self.config.solaredge
        
        try:
            # Fetch real-time power flow
            url_power = f"https://monitoringapi.solaredge.com/site/{se_config.site_id}/currentPowerFlow.json"
            params = {'api_key': se_config.api_key}
            
            async with self.session.get(url_power, params=params, timeout=self.config.timeout) as resp:
                if resp.status != 200:
                    raise Exception(f"HTTP {resp.status}")
                
                power_data = await resp.json()
                power_flow = power_data.get('siteCurrentPowerFlow', {})
                
                # Parse solar data
                pv = power_flow.get('PV', {})
                solar = SolarReading(
                    voltage=float(pv.get('voltage', 0) or 0),
                    current=float(pv.get('current', 0) or 0),
                    power=float(pv.get('currentPower', 0) or 0),
                    efficiency=float(pv.get('efficiency', 0) or 0),
                )
                
                return DeviceReading(
                    device_id=self.device_id,
                    device_type=self.device_type,
                    status=DeviceStatus.ONLINE,
                    solar=solar,
                    location=self.config.location,
                    mesh_node_id=self.config.mesh_node_id,
                    raw_data=power_flow
                )
        
        except Exception as e:
            logger.error(f"SolarEdge fetch error: {str(e)}")
            raise


# ============ SHELLY ADAPTER ============

class ShellyAdapter(DeviceAdapter):
    """Shelly Smart Relay adapter"""
    
    async def fetch_data(self) -> DeviceReading:
        if not self.config.shelly:
            raise ValueError("Shelly config missing")
        
        if not self.session:
            self.session = aiohttp.ClientSession()
        
        shelly_config = self.config.shelly
        url = f"http://{shelly_config.ip_address}/rpc/Switch.GetStatus?id=0"
        
        auth = None
        if shelly_config.username and shelly_config.password:
            auth = aiohttp.BasicAuth(shelly_config.username, shelly_config.password)
        
        try:
            async with self.session.get(url, auth=auth, timeout=self.config.timeout) as resp:
                if resp.status != 200:
                    raise Exception(f"HTTP {resp.status}")
                
                data = await resp.json()
                
                # Infer load type and device
                power = float(data.get('apower', 0) or 0)
                load_type = self._identify_load_type(power)
                estimated_device = self._estimate_device(power)
                
                shelly_reading = ShellyDeviceReading(
                    device_id=shelly_config.device_id,
                    output=bool(data.get('output')),
                    power=power,
                    voltage=float(data.get('voltage', 0) or 0),
                    current=float(data.get('current', 0) or 0),
                    power_factor=float(data.get('pf', 1) or 1),
                    temperature=float(data.get('temperature', 0) or 0),
                    total_energy=float(data.get('total_act_energy', 0) or 0),
                    total_returned=float(data.get('total_act_ret_energy', 0) or 0),
                    load_type=load_type,
                    estimated_device=estimated_device,
                )
                
                return DeviceReading(
                    device_id=self.device_id,
                    device_type=self.device_type,
                    status=DeviceStatus.ONLINE,
                    shelly=shelly_reading,
                    location=self.config.location,
                    mesh_node_id=self.config.mesh_node_id,
                    raw_data=data
                )
        
        except Exception as e:
            logger.error(f"Shelly fetch error: {str(e)}")
            raise
    
    @staticmethod
    def _identify_load_type(power: float) -> str:
        """Categorize load by power consumption"""
        if power == 0:
            return "IDLE"
        elif power < 100:
            return "LOW"
        elif power < 500:
            return "MEDIUM"
        elif power < 1500:
            return "HIGH"
        else:
            return "CRITICAL"
    
    @staticmethod
    def _estimate_device(power: float) -> str:
        """Estimate device type from power consumption"""
        ranges = {
            'LED_LIGHT': (5, 20),
            'INCANDESCENT_LIGHT': (40, 100),
            'FAN': (30, 150),
            'TV': (80, 200),
            'LAPTOP': (40, 150),
            'MICROWAVE': (800, 1500),
            'ELECTRIC_KETTLE': (1500, 3000),
            'REFRIGERATOR': (100, 400),
            'AIR_CONDITIONER': (1000, 3000),
            'WATER_HEATER': (2000, 5000),
            'WASHING_MACHINE': (300, 2000),
        }
        
        for device, (min_p, max_p) in ranges.items():
            if min_p <= power <= max_p:
                return device
        
        return "UNKNOWN"


# ============ IOT SERVICE MANAGER ============

class IoTServiceManager:
    """Central manager for all IoT devices"""
    
    def __init__(self):
        self.devices: Dict[str, DeviceAdapter] = {}
        self.readings: Dict[str, DeviceReading] = {}
        self.alerts: List[Alert] = []
        self.alert_rules: List[AlertRule] = []
        self.polling_tasks: Dict[str, asyncio.Task] = {}
    
    async def register_device(self, config: DeviceConfig) -> None:
        """
        Register a new IoT device
        """
        device_id = config.device_id
        
        # Select appropriate adapter
        if config.device_type == DeviceType.VICTRON_BMV:
            adapter = VictronAdapter(config)
        elif config.device_type == DeviceType.SOLAREDGE_INVERTER:
            adapter = SolarEdgeAdapter(config)
        elif config.device_type == DeviceType.SHELLY_RELAY:
            adapter = ShellyAdapter(config)
        else:
            raise ValueError(f"Unsupported device type: {config.device_type}")
        
        self.devices[device_id] = adapter
        logger.info(f"Device registered: {device_id} ({config.device_type})")
    
    async def start_polling(self, device_id: str) -> None:
        """
        Start polling a device continuously
        """
        if device_id not in self.devices:
            raise ValueError(f"Device not registered: {device_id}")
        
        if device_id in self.polling_tasks:
            logger.warning(f"Polling already running for {device_id}")
            return
        
        adapter = self.devices[device_id]
        device_config = adapter.config
        poll_interval = device_config.victron.poll_interval if device_config.victron else 30
        
        async def poll_loop():
            logger.info(f"Starting poll loop for {device_id}")
            while True:
                try:
                    reading = await adapter.read_with_retry()
                    self.readings[device_id] = reading
                    
                    # Check alert rules
                    await self._check_alerts(reading)
                    
                except Exception as e:
                    logger.error(f"Poll loop error for {device_id}: {str(e)}")
                
                await asyncio.sleep(poll_interval)
        
        task = asyncio.create_task(poll_loop())
        self.polling_tasks[device_id] = task
        logger.info(f"Polling started for {device_id} (interval: {poll_interval}s)")
    
    async def stop_polling(self, device_id: str) -> None:
        """Stop polling a device"""
        if device_id in self.polling_tasks:
            self.polling_tasks[device_id].cancel()
            del self.polling_tasks[device_id]
            logger.info(f"Polling stopped for {device_id}")
    
    async def _check_alerts(self, reading: DeviceReading) -> None:
        """Evaluate alert rules against reading"""
        for rule in self.alert_rules:
            if rule.device_id != reading.device_id or not rule.enabled:
                continue
            
            try:
                # Build evaluation context
                context = {
                    'battery': reading.battery.dict() if reading.battery else {},
                    'solar': reading.solar.dict() if reading.solar else {},
                    'load': reading.load.dict() if reading.load else {},
                    'shelly': reading.shelly.dict() if reading.shelly else {},
                }
                
                # Flatten for easier access
                eval_context = {}
                for key, val in context.items():
                    if isinstance(val, dict):
                        eval_context.update(val)
                
                # Evaluate condition (e.g., "soc < 20")
                if eval(rule.condition, {"__builtins__": {}}, eval_context):
                    # Alert triggered - create it
                    alert = Alert(
                        alert_id=f"{rule.rule_id}_{datetime.utcnow().timestamp()}",
                        rule_id=rule.rule_id,
                        device_id=reading.device_id,
                        severity=rule.severity,
                        message=rule.message
                    )
                    self.alerts.append(alert)
                    logger.warning(f"ALERT: {alert.message}")
            
            except Exception as e:
                logger.error(f"Error evaluating rule {rule.rule_id}: {str(e)}")
    
    def add_alert_rule(self, rule: AlertRule) -> None:
        """Add an alert rule"""
        self.alert_rules.append(rule)
        logger.info(f"Alert rule added: {rule.rule_id}")
    
    def get_latest_readings(self) -> Dict[str, DeviceReading]:
        """Get latest readings for all devices"""
        return self.readings.copy()
    
    def get_device_history(self, device_id: str, hours: int = 24) -> List[DeviceReading]:
        """Get historical readings for a device (stub - implement with database)"""
        # TODO: Implement with time-series database
        return []
    
    async def shutdown(self) -> None:
        """Cleanup all resources"""
        # Stop all polling tasks
        for device_id in list(self.polling_tasks.keys()):
            await self.stop_polling(device_id)
        
        # Close all device connections
        for adapter in self.devices.values():
            await adapter.close()
        
        logger.info("IoT Service Manager shutdown complete")


# Global instance
iot_manager = IoTServiceManager()