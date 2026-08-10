import { useCallback } from 'react';

export function useDemandCurve() {
  // Realistic hourly demand (0-24 hours)
  // Based on typical household patterns
  const demandProfile = [
    0.3,  // 00:00 - Night (minimal)
    0.25, // 01:00
    0.2,  // 02:00
    0.2,  // 03:00
    0.25, // 04:00
    0.4,  // 05:00 - Early morning (start of day)
    0.6,  // 06:00 - Morning peak
    0.75, // 07:00 - Morning peak
    0.7,  // 08:00 - Morning peak
    0.5,  // 09:00
    0.45, // 10:00
    0.4,  // 11:00
    0.55, // 12:00 - Noon peak (cooking)
    0.65, // 13:00 - Afternoon peak
    0.6,  // 14:00
    0.5,  // 15:00
    0.45, // 16:00
    0.55, // 17:00
    0.75, // 18:00 - Evening peak (cooking)
    0.85, // 19:00 - Evening peak
    0.8,  // 20:00 - Evening peak
    0.7,  // 21:00
    0.5,  // 22:00 - Night wind-down
    0.35, // 23:00 - Late night
    // got times from "https://aurorasolar.com/home-solar/blog/energy-101/a-guide-to-peak-and-off-peak-hours-for-electricity"
  ];

  // Calculate demand for specific hour with randomness
  const getHourlyDemand = useCallback((hour, baseDemand = 50) => {
    const profile = demandProfile[hour % 24];
    const randomVariation = (Math.random() - 0.5) * 0.1; // +-5% variation
    return Math.max(10, baseDemand * profile * (1 + randomVariation));
  }, []);

  // Get peak hours
  const getPeakHours = useCallback(() => {
    return [6, 7, 8, 12, 13, 18, 19, 20]; // Morning, noon, evening peaks
  }, []);

  // Get off-peak hours (best for charging/heavy loads)
  const getOffPeakHours = useCallback(() => {
    return [0, 1, 2, 3, 4, 23]; // Night hours
  }, []);

  // Calculate daily energy consumption
  const calculateDailyConsumption = useCallback((baseDemand = 50) => {
    let total = 0;
    for (let hour = 0; hour < 24; hour++) {
      total += getHourlyDemand(hour, baseDemand);
    }
    return total;
  }, [getHourlyDemand]);

  return {
    demandProfile,
    getHourlyDemand,
    getPeakHours,
    getOffPeakHours,
    calculateDailyConsumption,
  };
}