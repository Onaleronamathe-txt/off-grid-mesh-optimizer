import { useState, useCallback, useRef, useEffect } from 'react';
import { SimulationError, ERROR_CODES, handleError } from '@/utils/errorHandlers.js';

const MAX_NODES = 100;
const SIMULATION_TICK_INTERVAL = 800;
const BATCH_SIZE = 20;

export const useSimulation = () => {
  const [nodes, setNodes] = useState([]);
  const [isSimulating, setIsSimulating] = useState(false);
  const [currentTick, setCurrentTick] = useState(0);
  const [error, setError] = useState(null);
  const [powerTransfers, setPowerTransfers] = useState([]); // Mesh routing transfers
  const [sheddingStatus, setSheddingStatus] = useState({}); // Power shedding per node
  const simulationLoopRef = useRef(null);
  const lastUpdateTimeRef = useRef(0);

  const validateNodeCount = useCallback((count) => {
    if (count < 1 || count > MAX_NODES) {
      throw new SimulationError(
        `Node count must be between 1 and ${MAX_NODES}`,
        ERROR_CODES.INVALID_PARAMS,
        'medium'
      );
    }
    return true;
  }, []);

  const updateNodesBatch = useCallback((updater) => {
    try {
      const startTime = performance.now();
      const updatedNodes = updater(nodes);
      const endTime = performance.now();

      if (endTime - startTime > 100) {
        console.warn(`Batch update took ${endTime - startTime}ms - consider optimization`);
      }

      if (updatedNodes.length > MAX_NODES) {
        throw new SimulationError(
          `Node count exceeds maximum of ${MAX_NODES}`,
          ERROR_CODES.SIMULATION_OVERFLOW,
          'high'
        );
      }

      setNodes(updatedNodes);
      lastUpdateTimeRef.current = performance.now();
    } catch (err) {
      const errorInfo = handleError(err);
      setError(errorInfo.message);
      if (errorInfo.severity === 'high') {
        setIsSimulating(false);
      }
    }
  }, [nodes]);

  /**
   * Mesh Network Routing - Distribute power between nodes
   */
  const optimizeNetworkPower = useCallback((nodesData) => {
    const transfers = [];
    const nodesWithExcess = nodesData.filter(n => n.balance > 0 && n.battery_pct > 80);
    const nodesInNeed = nodesData.filter(n => n.balance < 0 && n.battery_pct < 20);

    for (const receiver of nodesInNeed) {
      for (const donor of nodesWithExcess) {
        // Calculate signal strength (distance-based)
        const distance = Math.sqrt(
          Math.pow(receiver.x - donor.x, 2) + Math.pow(receiver.y - donor.y, 2)
        );
        const signalStrength = Math.max(0, 100 - distance * 10); // 0-100
        
        if (signalStrength < 50) continue; // Signal too weak

        const transferPower = Math.min(
          donor.generation * 0.3, // Max 30% of generation
          Math.abs(receiver.demand - receiver.generation)
        );

        if (transferPower > 10) {
          const transmissionLoss = transferPower * 0.05; // 5% loss
          
          transfers.push({
            from: donor.id,
            to: receiver.id,
            power: Math.round(transferPower),
            loss: Math.round(transmissionLoss),
            signalStrength: Math.round(signalStrength),
            distance: Math.round(distance * 10) / 10
          });

          donor.generation -= transferPower;
          receiver.generation += (transferPower - transmissionLoss);
        }
      }
    }

    setPowerTransfers(transfers);
    return transfers;
  }, []);

  /**
   * Power Shedding - Reduce loads when battery critical
   */
  const calculatePowerShedding = useCallback((nodesData) => {
    const shedStatus = {};

    for (const node of nodesData) {
      let shedLevel = 'normal';
      let sheddingPower = 0;

      if (node.battery_pct <= 5) {
        shedLevel = 'emergency';
        sheddingPower = node.demand * 0.8; // Shed 80%
      } else if (node.battery_pct <= 15) {
        shedLevel = 'critical';
        sheddingPower = node.demand * 0.5; // Shed 50%
      } else if (node.battery_pct <= 30) {
        shedLevel = 'warning';
        sheddingPower = node.demand * 0.2; // Shed 20%
      }

      shedStatus[node.id] = {
        level: shedLevel,
        sheddingPower: Math.round(sheddingPower),
        reducedDemand: Math.round(node.demand - sheddingPower)
      };

      // Apply shedding to demand
      if (shedLevel !== 'normal') {
        node.demand = Math.round(node.demand - sheddingPower);
        node.sheddingActive = true;
      } else {
        node.sheddingActive = false;
      }
    }

    setSheddingStatus(shedStatus);
    return shedStatus;
  }, []);

  /**
   * NILM - Identify active appliances from power signature
   */
  const identifyAppliances = useCallback((totalPower, hour) => {
    const applianceSignatures = {
      refrigerator: { power: 400, color: '#3b82f6', priority: 1 },
      waterHeater: { power: 3500, color: '#ef5350', priority: 2 },
      washingMachine: { power: 1200, color: '#ab47bc', priority: 4 },
      lighting: { power: 100, color: '#ffc107', priority: 3 },
      microwave: { power: 1200, color: '#ff7043', priority: 4 },
      ac: { power: 2500, color: '#29b6f6', priority: 5 },
      television: { power: 120, color: '#66bb6a', priority: 5 },
      laptop: { power: 65, color: '#42a5f5', priority: 4 }
    };

    const identified = [];
    let allocated = 0;

    for (const [name, sig] of Object.entries(applianceSignatures)) {
      if (allocated + sig.power <= totalPower) {
        identified.push({
          name,
          power: sig.power,
          color: sig.color,
          priority: sig.priority,
          percentage: (sig.power / totalPower) * 100
        });
        allocated += sig.power;
      }
    }

    return identified;
  }, []);

  /**
   * Main simulation tick - combines all features
   */
  const runSimulationTick = useCallback((sunIntensity, conservationTarget, realWeatherData = null, hour = 0) => {
    try {
      updateNodesBatch((prevNodes) => {
        // Clone nodes for manipulation
        let workingNodes = prevNodes.map(n => ({ ...n }));

        // Update basic generation and demand
        workingNodes = workingNodes.map((node) => {
          try {
            if (!node.is_online) return node;

            let generation = 0;
            let temperature = 25;
            let cloudCover = 0.3;

            // Use REAL weather if available
            if (realWeatherData) {
              const weather = realWeatherData[hour] || realWeatherData[0];
              temperature = weather.temperature;
              cloudCover = weather.cloudCover;
              
              const totalIrradiance = weather.directRadiation + weather.diffuseRadiation;
              const panelArea = 10;
              const baseEfficiency = 0.20;
              const tempEfficiency = baseEfficiency * (1 - 0.005 * (temperature - 25));
              generation = totalIrradiance * panelArea * Math.max(0.10, Math.min(0.22, tempEfficiency));
            } else {
              const currentSun = Math.max(0, Math.min(1, sunIntensity + (Math.random() * 0.2 - 0.1)));
              generation = Math.max(0, 100 * currentSun);
            }

            const baseDemand = Math.random() * 40 + 20;
            const demand = Math.max(5, baseDemand * (1 - (conservationTarget / 100) * 0.6));

            return {
              ...node,
              generation: Math.round(generation),
              demand: Math.round(demand),
              temperature: Math.round(temperature * 10) / 10,
              cloudCover,
              identifiedAppliances: identifyAppliances(Math.round(demand), hour)
            };
          } catch (nodeErr) {
            console.error(`Error updating node ${node.id}:`, nodeErr);
            return node;
          }
        });

        // Apply mesh routing (power transfers between nodes)
        optimizeNetworkPower(workingNodes);

        // Apply power shedding for low battery
        calculatePowerShedding(workingNodes);

        // Calculate final battery state
        workingNodes = workingNodes.map((node) => {
          const balance = node.generation - node.demand;
          let battery_wh = Math.max(0, Math.min(node.battery_max, node.battery_wh + balance * 0.2));
          const battery_pct = (battery_wh / node.battery_max) * 100;

          let status = 'healthy';
          if (battery_pct === 0) status = 'offline';
          else if (battery_pct < 10) status = 'critical';
          else if (battery_pct < 30) status = 'warning';

          const devices_on = Math.max(0, Math.floor(node.demand / 10) + Math.floor(Math.random() * 3));

          return {
            ...node,
            balance: Math.round(balance),
            battery_wh,
            battery_pct,
            status,
            devices_on,
            is_online: battery_pct > 0,
          };
        });

        return workingNodes;
      });
    } catch (tickErr) {
      const errorInfo = handleError(tickErr);
      setError(errorInfo.message);
    }
  }, [updateNodesBatch, optimizeNetworkPower, calculatePowerShedding, identifyAppliances]);

  useEffect(() => {
    if (!isSimulating) return;

    const runLoop = () => {
      setCurrentTick((prev) => {
        if (prev >= 1000) {
          setIsSimulating(false);
          return prev;
        }
        return prev + 1;
      });
    };

    simulationLoopRef.current = setInterval(runLoop, SIMULATION_TICK_INTERVAL);

    return () => {
      if (simulationLoopRef.current) {
        clearInterval(simulationLoopRef.current);
      }
    };
  }, [isSimulating]);

  const reset = useCallback(() => {
    setCurrentTick(0);
    setIsSimulating(false);
    setError(null);
    setPowerTransfers([]);
    setSheddingStatus({});
  }, []);

  return {
    nodes,
    setNodes,
    isSimulating,
    setIsSimulating,
    currentTick,
    error,
    setError,
    updateNodesBatch,
    runSimulationTick,
    validateNodeCount,
    reset,
    powerTransfers,
    sheddingStatus,
  };
};