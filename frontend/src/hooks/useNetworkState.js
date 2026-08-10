import { useState, useCallback, useEffect } from 'react';
import { useMeshRouting } from './useMeshRouting';
import { useNetworkVisualization } from './useNetworkVisualization';

export function useNetworkState(nodes, positions) {
  const [topology, setTopology] = useState({});
  const [selectedRoute, setSelectedRoute] = useState(null);
  const [routingTables, setRoutingTables] = useState({});
  const [networkStats, setNetworkStats] = useState({});

  const meshRouting = useMeshRouting();
  const visualization = useNetworkVisualization();

  // Update network topology when nodes change
  useEffect(() => {
    if (nodes.length === 0 || !positions || positions.length === 0) return;

    const newTopology = meshRouting.buildTopology(nodes, positions);
    setTopology(newTopology);

    // Calculate routing tables for all nodes
    const tables = {};
    for (const node of nodes) {
      tables[node.id] = meshRouting.getRoutingTable(newTopology, node.id, nodes.map(n => n.id));
    }
    setRoutingTables(tables);

    // Get network statistics
    const stats = meshRouting.getNetworkStats(newTopology, nodes);
    setNetworkStats(stats);
  }, [nodes, positions, meshRouting]);

  // Find and set route between two nodes
  const setRoute = useCallback((sourceId, destId) => {
    if (!topology[sourceId]) return;

    const path = meshRouting.findShortestPath(topology, sourceId, destId);
    const disjoint = meshRouting.getDisjointPaths(topology, sourceId, destId, 2);

    setSelectedRoute({
      source: sourceId,
      dest: destId,
      primaryPath: path,
      alternativePaths: disjoint.slice(1),
    });
  }, [topology, meshRouting]);

  // Get all active links
  const getActiveLinks = useCallback(() => {
    const links = [];
    const seen = new Set();

    for (const [nodeId, neighbors] of Object.entries(topology)) {
      for (const neighbor of neighbors) {
        const linkId = [nodeId, neighbor.nodeId].sort().join('-');
        if (!seen.has(linkId)) {
          links.push({
            from: nodeId,
            to: neighbor.nodeId,
            ...neighbor,
          });
          seen.add(linkId);
        }
      }
    }

    return links;
  }, [topology]);

  return {
    topology,
    selectedRoute,
    setRoute,
    routingTables,
    networkStats,
    getActiveLinks,
    ...meshRouting,
    ...visualization,
  };
}