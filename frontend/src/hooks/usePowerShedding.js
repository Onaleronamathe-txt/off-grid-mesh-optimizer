import { useCallback } from 'react';

export function usePowerShedding() {
  // Define device types with priorities (higher = more critical)
  const DEVICE_TYPES = {
    CRITICAL: { priority: 100, name: 'Critical Systems', color: '#ef4444' },      // Medical, security, refrigeration
    ESSENTIAL: { priority: 80, name: 'Essential', color: '#fb923c' },             // Lighting, water pump
    HIGH: { priority: 60, name: 'High Priority', color: '#fbbf24' },              // Cooking, heating
    MEDIUM: { priority: 40, name: 'Medium', color: '#D4AF37' },                   // General appliances
    LOW: { priority: 20, name: 'Non-Essential', color: '#9ca3af' },               // Entertainment, charging
    DEFERRABLE: { priority: 0, name: 'Deferrable', color: '#6b7280' },            // EV charging, heating water
  };

  // Calculate power to shed based on battery level
  const calculatePowerToShed = useCallback((batteryPct, currentDemand) => {
    if (batteryPct > 30) return 0; // No shedding needed
    
    if (batteryPct > 15) {
      return currentDemand * 0.2; // Shed 20% of non-critical loads
    } else if (batteryPct > 5) {
      return currentDemand * 0.5; // Shed 50% of non-critical loads
    } else {
      return currentDemand * 0.8; // Shed 80% (emergency mode)
    }
  }, []);

  // Determine which devices to shed
  const getShedDevices = useCallback((devices, powerToShed) => {
    const sorted = [...devices].sort((a, b) => a.priority - b.priority);
    let shedPower = 0;
    const toShed = [];

    for (const device of sorted) {
      if (shedPower >= powerToShed) break;
      toShed.push(device.id);
      shedPower += device.power;
    }

    return {
      shedDevices: toShed,
      actualShedPower: shedPower,
      remainingToShed: Math.max(0, powerToShed - shedPower),
    };
  }, []);

  // Get shedding status message
  const getSheddingStatus = useCallback((batteryPct) => {
    if (batteryPct > 30) return { level: 'normal', message: 'Normal Operation' };
    if (batteryPct > 15) return { level: 'warning', message: 'Shedding Non-Essential Loads' };
    if (batteryPct > 5) return { level: 'critical', message: 'Heavy Load Shedding Active' };
    return { level: 'emergency', message: 'Emergency Mode - Critical Systems Only' };
  }, []);

  return {
    DEVICE_TYPES,
    calculatePowerToShed,
    getShedDevices,
    getSheddingStatus,
  };
}