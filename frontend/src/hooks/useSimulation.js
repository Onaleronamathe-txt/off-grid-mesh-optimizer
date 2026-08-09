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

  const runSimulationTick = useCallback((sunIntensity, conservationTarget) => {
    try {
      updateNodesBatch((prevNodes) => {
        return prevNodes.map((node) => {
          try {
            if (!node.is_online) return node;

            const currentSun = Math.max(
              0,
              Math.min(1, sunIntensity + (Math.random() * 0.2 - 0.1))
            );
            const generation = Math.max(0, 100 * currentSun);
            const baseDemand = Math.random() * 40 + 20;
            const demand = Math.max(
              5,
              baseDemand * (1 - (conservationTarget / 100) * 0.6)
            );

            const devices_on = Math.max(
              0,
              Math.floor(demand / 10) + Math.floor(Math.random() * 3)
            );

            const balance = generation - demand;
            let battery_wh = Math.max(
              0,
              Math.min(node.battery_max, node.battery_wh + balance * 0.2)
            );
            const battery_pct = (battery_wh / node.battery_max) * 100;

            let status = 'healthy';
            if (battery_pct === 0) status = 'offline';
            else if (battery_pct < 10) status = 'critical';
            else if (battery_pct < 30) status = 'warning';

            return {
              ...node,
              generation,
              demand,
              balance,
              battery_wh,
              battery_pct,
              status,
              devices_on,
              is_online: battery_pct > 0,
            };
          } catch (nodeErr) {
            console.error(`Error updating node ${node.id}:`, nodeErr);
            return node;
          }
        });
      });
    } catch (tickErr) {
      const errorInfo = handleError(tickErr);
      setError(errorInfo.message);
    }
  }, [updateNodesBatch]);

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
  };
};