import { useCallback } from 'react';

export function useNetworkVisualization() {
  // Get link color based on quality
  const getLinkColor = useCallback((quality) => {
    if (quality > 80) return '#22c55e'; // Green - Excellent
    if (quality > 60) return '#D4AF37'; // Gold - Good
    if (quality > 40) return '#fb923c'; // Orange - Fair
    return '#ef4444'; // Red - Poor
  }, []);

  // Get link opacity based on signal strength
  const getLinkOpacity = useCallback((signalStrength) => {
    return Math.max(0.2, signalStrength / 100);
  }, []);

  // Format link info for display
  const formatLinkInfo = useCallback((link) => {
    return {
      display: `${link.quality}% - ${link.latency}ms`,
      signal: `${link.signalStrength}%`,
      distance: `${link.distance.toFixed(2)}m`,
      status: link.isActive ? 'Active' : 'Inactive',
    };
  }, []);

  // Get network health color
  const getNetworkHealthColor = useCallback((health) => {
    if (health > 75) return '#22c55e';
    if (health > 50) return '#D4AF37';
    if (health > 25) return '#fb923c';
    return '#ef4444';
  }, []);

  return {
    getLinkColor,
    getLinkOpacity,
    formatLinkInfo,
    getNetworkHealthColor,
  };
}