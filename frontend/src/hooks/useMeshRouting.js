import { useState, useCallback, useMemo } from 'react';

export function useMeshRouting() {
  const [routes, setRoutes] = useState({});
  const [linkQuality, setLinkQuality] = useState({});

  // Calculate distance between two nodes (3D Euclidean)
  const calculateDistance = useCallback((pos1, pos2) => {
    return Math.sqrt(
      Math.pow(pos1[0] - pos2[0], 2) +
      Math.pow(pos1[1] - pos2[1], 2) +
      Math.pow(pos1[2] - pos2[2], 2)
    );
  }, []);

  // Calculate signal strength based on distance (free-space path loss model)
  const getSignalStrength = useCallback((distance, txPower = 20, frequency = 2400) => {
    // dBm = TxPower - 20*log10(distance) - 20*log10(frequency/1000) - 32.45
    // Simplified: signal decreases by ~6dB for every doubling of distance
    const pathLoss = 20 * Math.log10(distance / 1 + 0.1) + 30;
    const signalDbm = txPower - pathLoss;
    
    // Convert dBm to percentage (0 to 100)
    // -30dBm = 100%, -90dBm = 0%
    return Math.max(0, Math.min(100, (signalDbm + 90) * 1.67));
  }, []);

  // Calculate link quality metrics
  const calculateLinkQuality = useCallback((distance, batteryA, batteryB) => {
    const signalStrength = getSignalStrength(distance);
    
    // Latency increases with distance (simplified)
    const baseLatency = 5; // ms at 0 distance
    const latency = baseLatency + (distance * 0.5);
    
    // Battery impact on link reliability
    const batteryFactor = (Math.min(batteryA, batteryB) / 100) * 0.5 + 0.5;
    
    // Link quality score (0-100)
    const quality = (signalStrength * 0.6 + (100 - latency * 0.5) * 0.2 + batteryFactor * 0.2);
    
    return {
      signalStrength: Math.round(signalStrength),
      latency: Math.round(latency),
      quality: Math.round(quality),
      isActive: signalStrength > 20 && Math.min(batteryA, batteryB) > 5, // Minimum viable link
    };
  }, [getSignalStrength]);

  // Build network topology (adjacency matrix)
  const buildTopology = useCallback((nodes, positions) => {
    const topology = {};
    const qualityMatrix = {};

    for (let i = 0; i < nodes.length; i++) {
      topology[nodes[i].id] = [];
      qualityMatrix[nodes[i].id] = {};

      for (let j = 0; j < nodes.length; j++) {
        if (i === j) continue;

        const distance = calculateDistance(positions[i], positions[j]);
        const linkQual = calculateLinkQuality(
          distance,
          nodes[i].battery_pct,
          nodes[j].battery_pct
        );

        if (linkQual.isActive) {
          topology[nodes[i].id].push({
            nodeId: nodes[j].id,
            distance,
            ...linkQual,
          });
        }

        qualityMatrix[nodes[i].id][nodes[j].id] = linkQual;
      }
    }

    setLinkQuality(qualityMatrix);
    return topology;
  }, [calculateDistance, calculateLinkQuality]);

  // Dijkstra's algorithm for shortest path
  const findShortestPath = useCallback((topology, sourceId, destId) => {
    const distances = {};
    const previous = {};
    const unvisited = new Set();

    // Initialize
    for (const nodeId in topology) {
      distances[nodeId] = Infinity;
      previous[nodeId] = null;
      unvisited.add(nodeId);
    }
    distances[sourceId] = 0;

    while (unvisited.size > 0) {
      let current = null;
      let minDist = Infinity;

      for (const nodeId of unvisited) {
        if (distances[nodeId] < minDist) {
          minDist = distances[nodeId];
          current = nodeId;
        }
      }

      if (current === null || current === destId) break;

      unvisited.delete(current);

      for (const neighbor of topology[current] || []) {
        const alt = distances[current] + neighbor.distance;
        if (alt < distances[neighbor.nodeId]) {
          distances[neighbor.nodeId] = alt;
          previous[neighbor.nodeId] = current;
        }
      }
    }

    // Reconstruct path
    const path = [];
    let current = destId;
    while (current !== null) {
      path.unshift(current);
      current = previous[current];
    }

    return {
      path: path.length > 1 ? path : null,
      distance: distances[destId],
      hops: Math.max(0, path.length - 1),
    };
  }, []);

  // Find optimal relay node for energy-efficient routing
  const findOptimalRelay = useCallback((topology, sourceId, destId, powerBudget) => {
    const candidates = topology[sourceId] || [];
    
    let best = null;
    let bestScore = -Infinity;

    for (const candidate of candidates) {
      if (candidate.nodeId === destId) {
        return { relayId: destId, isDirectLink: true, score: candidate.quality };
      }

      // Score based on: link quality, energy efficiency, battery health
      const score = 
        candidate.quality * 0.5 +           // Link quality (50%)
        (100 - candidate.latency * 0.5) * 0.25 +  // Latency (25%)
        (candidate.signalStrength / 100) * 0.25;  // Signal strength (25%)

      if (score > bestScore) {
        bestScore = score;
        best = { relayId: candidate.nodeId, score };
      }
    }

    return best;
  }, []);

  // Calculate route redundancy (disjoint paths for resilience)
  const getDisjointPaths = useCallback((topology, sourceId, destId, maxPaths = 3) => {
    const paths = [];
    const usedEdges = new Set();

    for (let i = 0; i < maxPaths; i++) {
      const path = findShortestPath(topology, sourceId, destId);
      
      if (!path.path || path.path.length < 2) break;

      paths.push(path);

      // Mark edges as used
      for (let j = 0; j < path.path.length - 1; j++) {
        const edge = `${path.path[j]}-${path.path[j + 1]}`;
        usedEdges.add(edge);
      }
    }

    return paths;
  }, [findShortestPath]);

  // Get network statistics
  const getNetworkStats = useCallback((topology, nodes) => {
    let totalLinks = 0;
    let avgLinkQuality = 0;
    let connectedComponents = 0;
    const avgDegree = Object.values(topology).reduce((sum, links) => sum + links.length, 0) / 
                      Math.max(1, Object.keys(topology).length);

    for (const nodeLinks of Object.values(topology)) {
      totalLinks += nodeLinks.length;
      avgLinkQuality += nodeLinks.reduce((sum, link) => sum + link.quality, 0) / 
                        Math.max(1, nodeLinks.length);
    }

    avgLinkQuality = avgLinkQuality / Object.keys(topology).length;

    // Count connected components (simplified)
    const visited = new Set();
    for (const nodeId of Object.keys(topology)) {
      if (!visited.has(nodeId)) {
        connectedComponents++;
        // Simple BFS to mark connected nodes
        const queue = [nodeId];
        while (queue.length > 0) {
          const current = queue.shift();
          if (visited.has(current)) continue;
          visited.add(current);
          for (const neighbor of topology[current] || []) {
            if (!visited.has(neighbor.nodeId)) {
              queue.push(neighbor.nodeId);
            }
          }
        }
      }
    }

    return {
      totalLinks: Math.round(totalLinks / 2), // Each link counted twice
      avgLinkQuality: Math.round(avgLinkQuality),
      avgDegree: Math.round(avgDegree * 10) / 10,
      connectedComponents,
      networkHealth: Math.round(avgLinkQuality),
    };
  }, []);

  // Get routing table for a node
  const getRoutingTable = useCallback((topology, sourceId, allNodeIds) => {
    const routingTable = {};

    for (const destId of allNodeIds) {
      if (destId === sourceId) continue;

      const path = findShortestPath(topology, sourceId, destId);
      const nextHop = path.path ? path.path[1] : null;

      routingTable[destId] = {
        nextHop,
        path: path.path,
        hops: path.hops,
        isReachable: path.path !== null,
      };
    }

    return routingTable;
  }, [findShortestPath]);

  return {
    calculateDistance,
    getSignalStrength,
    calculateLinkQuality,
    buildTopology,
    findShortestPath,
    findOptimalRelay,
    getDisjointPaths,
    getNetworkStats,
    getRoutingTable,
    routes,
    linkQuality,
  };
}