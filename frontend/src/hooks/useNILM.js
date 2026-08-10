import { useCallback } from 'react';

export function useNILM() {
  // Appliance signatures (typical power draw patterns)
  const APPLIANCE_SIGNATURES = {
    refrigerator: {
      minPower: 150,
      maxPower: 800,
      avgPower: 400,
      onTime: 0.33, // 33% duty cycle
      color: '#3b82f6',
    },
    waterHeater: {
      minPower: 2000,
      maxPower: 5000,
      avgPower: 3500,
      onTime: 0.15,
      color: '#ef5350',
    },
    washingMachine: {
      minPower: 500,
      maxPower: 2000,
      avgPower: 1200,
      onTime: 0.05, // Intermittent
      color: '#ab47bc',
    },
    lightingLED: {
      minPower: 10,
      maxPower: 60,
      avgPower: 35,
      onTime: 0.5,
      color: '#ffc107',
    },
    microwave: {
      minPower: 1000,
      maxPower: 1500,
      avgPower: 1200,
      onTime: 0.02, // Very intermittent
      color: '#ff7043',
    },
    airConditioning: {
      minPower: 1500,
      maxPower: 3000,
      avgPower: 2500,
      onTime: 0.4,
      color: '#29b6f6',
    },
    television: {
      minPower: 50,
      maxPower: 200,
      avgPower: 120,
      onTime: 0.25,
      color: '#66bb6a',
    },
    laptop: {
      minPower: 30,
      maxPower: 100,
      avgPower: 65,
      onTime: 0.4,
      color: '#42a5f5',
    },
  };

  // Identify appliances from power signature
  const identifyAppliances = useCallback((totalPower, hour) => {
    const identified = [];
    const timeVariation = Math.sin((hour / 24) * Math.PI * 2);

    for (const [name, signature] of Object.entries(APPLIANCE_SIGNATURES)) {
      const expectedPower = signature.avgPower * signature.onTime * (1 + timeVariation * 0.3);
      
      // Simple heuristic: if total power is close to expected, appliance is likely on
      if (Math.abs(totalPower - expectedPower) < expectedPower * 0.4) {
        identified.push({
          name,
          estimatedPower: Math.round(expectedPower),
          confidence: 0.6 + Math.random() * 0.3, // 60-90% confidence
          ...signature,
        });
      }
    }

    return identified;
  }, []);

  // Estimate consumption breakdown
  const getConsumptionBreakdown = useCallback((totalPower, activeDevices) => {
    const breakdown = {};
    let allocated = 0;

    for (const device of activeDevices) {
      const power = Math.min(device.estimatedPower, totalPower - allocated);
      breakdown[device.name] = {
        power: Math.round(power),
        percentage: (power / totalPower) * 100,
        color: device.color,
      };
      allocated += power;
    }

    // Unidentified load
    const unidentified = Math.max(0, totalPower - allocated);
    if (unidentified > 0) {
      breakdown['Unknown'] = {
        power: Math.round(unidentified),
        percentage: (unidentified / totalPower) * 100,
        color: '#808080',
      };
    }

    return breakdown;
  }, []);

  return {
    APPLIANCE_SIGNATURES,
    identifyAppliances,
    getConsumptionBreakdown,
  };
}