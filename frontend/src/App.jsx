import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Play, Pause, Zap, Activity, Settings2, RotateCcw, BatteryMedium, WifiOff, Sun, Box, MonitorSmartphone, Wifi } from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Html, Grid, Line } from '@react-three/drei';
import * as THREE from 'three';
import { useSimulation } from '@/hooks/useSimulation.js';
import { useRealWeather } from '@/hooks/useRealWeather.js';
import SimulationDashboard from '@/components/SimulationDashboard.jsx';
import iotService from '@/services/iotService.js';

function cn(...inputs) {
  return twMerge(clsx(inputs));
}

const getStatusHex = (status) => {
  switch(status) {
    case 'healthy': return '#D4AF37';
    case 'warning': return '#fb923c';
    case 'critical': return '#ef4444';
    case 'offline': return '#262626';
    default: return '#D4AF37';
  }
};

const getStatusColorClass = (status) => {
  switch(status) {
    case 'healthy': return 'text-primary border-primary bg-primary/10';
    case 'warning': return 'text-orange-400 border-orange-400 bg-orange-400/10';
    case 'critical': return 'text-red-500 border-red-500 bg-red-500/10';
    case 'offline': return 'text-muted-foreground border-muted-foreground bg-muted';
    default: return 'text-primary border-primary bg-primary/10';
  }
};

function HouseNode({ node, position, active, onClick, isSimulating }) {
  const hex = getStatusHex(node.status);
  const houseRef = useRef(null);
  
  useFrame((state) => {
    if (active && houseRef.current) {
      houseRef.current.position.y = Math.sin(state.clock.elapsedTime * 2) * 0.2;
    } else if (houseRef.current) {
      houseRef.current.position.y = THREE.MathUtils.lerp(houseRef.current.position.y, 0, 0.1);
    }
  });

  return (
    <group position={position} ref={houseRef} onClick={(e) => { e.stopPropagation(); onClick(); }}>
      <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial 
          color={active ? '#ffffff' : (node.is_online ? '#242424' : '#0a0a0a')} 
          roughness={0.7} 
          metalness={0.2} 
        />
      </mesh>
      
      <mesh position={[0, 1.3, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[0.9, 0.8, 4]} />
        <meshStandardMaterial 
          color={hex} 
          roughness={0.5} 
          metalness={0.5} 
          emissive={hex} 
          emissiveIntensity={active ? 0.5 : 0.2} 
        />
      </mesh>

      <Line 
        points={[[0,0,0], [-position[0], -0.5, -position[2]]]} 
        color={node.status === 'critical' && isSimulating ? '#D4AF37' : '#333333'} 
        lineWidth={node.status === 'critical' && isSimulating ? 3 : 1}
        transparent
        opacity={0.6}
      />

      <Html position={[0, 2.4, 0]} center zIndexRange={[100, 0]} distanceFactor={15}>
        <div className={clsx(
          "px-2.5 py-1.5 rounded bg-card/90 backdrop-blur border flex flex-col gap-1 transition-all",
          active ? "border-primary shadow-[0_0_15px_rgba(212,175,55,0.4)] scale-110" : "border-border shadow-lg",
          !node.is_online && "opacity-50"
        )}>
          <div className="flex items-center justify-between gap-3 text-xs font-mono font-bold whitespace-nowrap">
            <div className="flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: hex, boxShadow: `0 0 5px ${hex}` }} />
              <span className="text-foreground">{node.name}</span>
            </div>
            <span style={{ color: hex }}>{Math.round(node.battery_pct)}%</span>
          </div>
          <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground font-sans">
            <MonitorSmartphone className="w-3 h-3" />
            <span>{node.devices_on} active devices</span>
          </div>
        </div>
      </Html>
    </group>
  );
}

function CentralHub({ sunIntensity }) {
  const ref = useRef(null);
  
  useFrame((state) => {
    if (ref.current) {
      ref.current.rotation.y = state.clock.elapsedTime * 0.1;
    }
  });

  return (
    <group ref={ref}>
      <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.3, 0.5, 1, 8]} />
        <meshStandardMaterial color="#242424" roughness={0.8} />
      </mesh>
      
      <mesh position={[0, 1.2, 0]} rotation={[Math.PI / 8, 0, 0]} castShadow>
        <boxGeometry args={[2.5, 0.1, 2.5]} />
        <meshStandardMaterial 
          color="#0A0A0A" 
          roughness={0.2} 
          metalness={0.8} 
          emissive="#D4AF37" 
          emissiveIntensity={sunIntensity * 0.5} 
        />
      </mesh>

      <Html position={[0, 2.5, 0]} center distanceFactor={15}>
        <div className="px-2 py-1 rounded bg-card/90 backdrop-blur border border-primary/30 text-xs font-mono font-bold text-primary shadow-[0_0_15px_rgba(212,175,55,0.2)]">
          MAIN HUB
        </div>
      </Html>
    </group>
  );
}

function Scene3D({ nodes, activeNode, onNodeClick, isSimulating, sunIntensity }) {
  const positions = [];
  const nodeCount = nodes.length;
  const radius = Math.min(8, 3 + nodeCount * 0.4);

  for (let i = 0; i < nodeCount; i++) {
    const angle = (i / nodeCount) * Math.PI * 2;
    positions.push([
      Math.cos(angle) * radius,
      0,
      Math.sin(angle) * radius,
    ]);
  }

  return (
    <Canvas shadows camera={{ position: [0, 12, 16], fov: 50 }}>
      <ambientLight intensity={0.5} />
      <directionalLight position={[10, 20, 10]} intensity={1.5} castShadow />
      
      <CentralHub sunIntensity={sunIntensity} />
      
      {nodes.map((node, i) => (
        <HouseNode
          key={node.id}
          node={node}
          position={positions[i]}
          active={activeNode === node.id}
          onClick={() => onNodeClick(node.id)}
          isSimulating={isSimulating}
        />
      ))}
      
      <Grid args={[30, 30]} cellSize={1} cellColor="#333333" sectionSize={5} />
      <OrbitControls autoRotate autoRotateSpeed={1} />
    </Canvas>
  );
}

export default function App() {
  const {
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
  } = useSimulation();

  const {
    location,
    weatherData,
    loading: weatherLoading,
    error: weatherError,
    useRealWeather: useRealWeatherMode,
    lastFetch,
    requestLocationAndWeather,
    getHourlyForecast
  } = useRealWeather();

  // IoT State
  const [iotDevices, setIotDevices] = useState([]);
  const [iotLoading, setIotLoading] = useState(false);
  const [iotError, setIotError] = useState(null);
  const [backendOnline, setBackendOnline] = useState(false);

  const [nodeCount, setNodeCount] = useState(8);
  const [simDuration, setSimDuration] = useState(24);
  const [conservationTarget, setConservationTarget] = useState(40);
  const [sunIntensity, setSunIntensity] = useState(0.8);
  const [activeNode, setActiveNode] = useState(null);

  // Check backend health on mount
  useEffect(() => {
    const checkBackend = async () => {
      try {
        const health = await iotService.healthCheck();
        setBackendOnline(health.status === 'online');
      } catch (err) {
        setBackendOnline(false);
        console.error('Backend offline:', err);
      }
    };

    checkBackend();
    const interval = setInterval(checkBackend, 10000); // Check every 10 seconds
    return () => clearInterval(interval);
  }, []);

  // Fetch IoT devices
  useEffect(() => {
    const fetchDevices = async () => {
      if (!backendOnline) return;
      
      try {
        setIotLoading(true);
        const devices = await iotService.getDevices();
        setIotDevices(devices.devices || []);
      } catch (err) {
        console.error('Failed to fetch IoT devices:', err);
        setIotError('Failed to load IoT devices');
      } finally {
        setIotLoading(false);
      }
    };

    if (backendOnline) {
      fetchDevices();
      // Fetch every 30 seconds
      const interval = setInterval(fetchDevices, 30000);
      return () => clearInterval(interval);
    }
  }, [backendOnline]);

  useEffect(() => {
    try {
      validateNodeCount(nodeCount);
      const newNodes = Array.from({ length: nodeCount }).map((_, i) => {
        const battery_pct = Math.random() * 80 + 20;
        const battery_max = 500;
        const battery_wh = (battery_pct / 100) * battery_max;
        
        let status = 'healthy';
        if (battery_pct < 10) status = 'critical';
        else if (battery_pct < 30) status = 'warning';

        return {
          id: `h${i + 1}`,
          name: `Shack_${String.fromCharCode(65 + (i % 26))}${i >= 26 ? Math.floor(i/26) : ''}`,
          battery_pct,
          battery_wh,
          battery_max,
          generation: 0,
          demand: 0,
          balance: 0,
          status,
          is_online: true,
          devices_on: Math.floor(Math.random() * 6) + 1,
          x: Math.cos((i / nodeCount) * Math.PI * 2) * 5,
          y: 0,
          z: Math.sin((i / nodeCount) * Math.PI * 2) * 5,
          temperature: 25,
          cloudCover: 0.3,
          identifiedAppliances: [],
          sheddingActive: false,
        };
      });
      setNodes(newNodes);
    } catch (err) {
      setError(String(err));
    }
  }, [nodeCount, validateNodeCount, setNodes, setError]);

  useEffect(() => {
    if (!isSimulating) return;

    let currentHour = 0;
    const hourlyForecast = useRealWeatherMode && weatherData ? getHourlyForecast() : null;

    const interval = setInterval(() => {
      if (useRealWeatherMode && hourlyForecast) {
        runSimulationTick(sunIntensity, conservationTarget, hourlyForecast, currentHour);
      } else {
        runSimulationTick(sunIntensity, conservationTarget, null, currentHour);
      }
      
      currentHour = (currentHour + 1) % 24;
    }, 800);

    return () => clearInterval(interval);
  }, [isSimulating, sunIntensity, conservationTarget, useRealWeatherMode, weatherData, runSimulationTick, getHourlyForecast]);

  const handleReset = () => {
    reset();
    setActiveNode(null);
  };

  const avgBattery = nodes.length > 0 
    ? (nodes.reduce((sum, n) => sum + n.battery_pct, 0) / nodes.length)
    : 0;

  const totalGeneration = nodes.reduce((sum, n) => sum + n.generation, 0);
  const totalDemand = nodes.reduce((sum, n) => sum + n.demand, 0);

  return (
    <div className="w-screen h-screen bg-background flex overflow-hidden">
      <div className="flex-1 bg-background">
        <Scene3D
          nodes={nodes}
          activeNode={activeNode}
          onNodeClick={(id) => setActiveNode(id === activeNode ? null : id)}
          isSimulating={isSimulating}
          sunIntensity={sunIntensity}
        />
      </div>

      <aside className="w-80 bg-background border-l border-border flex flex-col overflow-hidden">
        <div className="border-b border-border p-6 space-y-4 flex-shrink-0">
          <div className="flex items-center gap-4 mb-6">
            <div className="w-10 h-10 rounded bg-primary/10 border border-primary/30 flex items-center justify-center text-primary">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-sans text-xl font-bold tracking-tight text-foreground">Mesh Optimizer</h1>
              <p className="text-[10px] text-primary font-mono uppercase tracking-widest mt-0.5">Off-Grid Systems</p>
            </div>
          </div>

          {/* Backend Status */}
          <div className={clsx(
            'flex items-center gap-2 px-3 py-2 rounded text-[10px] font-mono',
            backendOnline ? 'bg-green-500/10 text-green-400 border border-green-500/30' : 'bg-red-500/10 text-red-400 border border-red-500/30'
          )}>
            <Wifi className="w-3 h-3" />
            <span>{backendOnline ? 'Backend Online' : 'Backend Offline'}</span>
          </div>
          
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-muted/50 p-3 rounded border border-border/50">
              <div className="text-[9px] text-muted-foreground uppercase tracking-widest mb-1">Avg Battery</div>
              <div className="font-mono text-lg font-bold">{Math.round(avgBattery)}%</div>
            </div>
            <div className="bg-muted/50 p-3 rounded border border-border/50">
              <div className="text-[9px] text-muted-foreground uppercase tracking-widest mb-1">Total Gen</div>
              <div className="font-mono text-lg font-bold text-primary">{Math.round(totalGeneration)}W</div>
            </div>
            <div className="bg-muted/50 p-3 rounded border border-border/50">
              <div className="text-[9px] text-muted-foreground uppercase tracking-widest mb-1">Total Load</div>
              <div className="font-mono text-lg font-bold">{Math.round(totalDemand)}W</div>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-8 scrollbar-hide">
          
          {/* Simulation Dashboard Widget */}
          <section>
            <SimulationDashboard 
              nodes={nodes}
              transfers={powerTransfers}
              sheddingStatus={sheddingStatus}
            />
          </section>

          {/* Weather & Simulation Config */}
          <section className="space-y-4">
            <h3 className="font-sans text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
              <Settings2 className="w-3.5 h-3.5" /> Configuration
            </h3>
            
            <div className="space-y-5 bg-[#050505] p-5 rounded border border-border">
              
              {/* Weather Mode Toggle */}
              <div className="space-y-2">
                <label className="flex items-center gap-2 text-xs font-mono text-foreground">
                  <input
                    type="checkbox"
                    checked={useRealWeatherMode}
                    onChange={(e) => {
                      if (e.target.checked) {
                        requestLocationAndWeather();
                      }
                    }}
                    className="w-4 h-4"
                  />
                  Use Real Weather Data
                </label>
                
                {weatherLoading && <div className="text-[10px] text-primary">Loading weather...</div>}
                
                {weatherError && (
                  <div className="text-[10px] text-red-500">
                    ⚠️ {weatherError}
                  </div>
                )}
                
                {location && (
                  <div className="text-[10px] text-muted-foreground space-y-1">
                    <div>📍 {location.latitude}, {location.longitude}</div>
                    {lastFetch && <div>Updated: {lastFetch.toLocaleTimeString()}</div>}
                  </div>
                )}
              </div>

              <div className="w-full h-px bg-border/50 my-4" />

              <div className="space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <label className="text-foreground">Number of Nodes</label>
                  <span className="font-mono text-primary">{nodeCount} Nodes</span>
                </div>
                <input
                  type="range" min="3" max="24" value={nodeCount}
                  onChange={(e) => setNodeCount(Number(e.target.value))}
                  disabled={isSimulating}
                  className="w-full accent-primary h-1 bg-muted rounded appearance-none cursor-pointer disabled:opacity-50"
                />
              </div>

              <div className="space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <label className="text-foreground">Sim Duration (Hours)</label>
                  <span className="font-mono text-primary">{simDuration}h</span>
                </div>
                <input
                  type="range" min="12" max="168" step="12" value={simDuration}
                  onChange={(e) => setSimDuration(Number(e.target.value))}
                  disabled={isSimulating}
                  className="w-full accent-primary h-1 bg-muted rounded appearance-none cursor-pointer disabled:opacity-50"
                />
              </div>

              <div className="space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <label className="text-foreground">Conservation Target</label>
                  <span className="font-mono text-primary">{conservationTarget}%</span>
                </div>
                <input
                  type="range" min="0" max="100" value={conservationTarget}
                  onChange={(e) => setConservationTarget(Number(e.target.value))}
                  className="w-full accent-primary h-1 bg-muted rounded appearance-none cursor-pointer"
                />
              </div>

              <div className="space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <label className="text-foreground">Sun Intensity</label>
                  <span className="font-mono text-primary">{Math.round(sunIntensity * 100)}%</span>
                </div>
                <input
                  type="range" min="0" max="1" step="0.05" value={sunIntensity}
                  onChange={(e) => setSunIntensity(Number(e.target.value))}
                  className="w-full accent-primary h-1 bg-muted rounded appearance-none cursor-pointer"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => setIsSimulating(!isSimulating)}
                  className={clsx(
                    "flex-1 py-2.5 rounded flex items-center justify-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider transition-all border",
                    isSimulating 
                      ? "bg-transparent border-primary/30 text-primary hover:bg-primary/10" 
                      : "bg-primary border-primary text-background hover:bg-primary/90 shadow-[0_0_10px_rgba(212,175,55,0.2)]"
                  )}
                >
                  {isSimulating ? <><Pause className="w-3.5 h-3.5" /> Pause</> : <><Play className="w-3.5 h-3.5 fill-current" /> Start</>}
                </button>
                <button
                  onClick={handleReset}
                  className="px-4 py-2.5 rounded bg-muted border border-border hover:bg-muted/80 text-muted-foreground transition-all flex items-center justify-center"
                  title="Reset Simulation"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </section>

          {/* IoT Devices Section */}
          {backendOnline && (
            <section className="space-y-3">
              <h3 className="font-sans text-[11px] font-bold uppercase tracking-wider text-muted-foreground">IoT Devices</h3>
              {iotLoading ? (
                <div className="text-[10px] text-muted-foreground">Loading devices...</div>
              ) : iotError ? (
                <div className="text-[10px] text-red-500">{iotError}</div>
              ) : iotDevices.length === 0 ? (
                <div className="text-[10px] text-muted-foreground">No IoT devices registered</div>
              ) : (
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {iotDevices.map((device) => (
                    <div key={device.device_id} className="bg-[#050505] p-2 rounded border border-border/30 text-[9px]">
                      <div className="font-mono font-bold text-primary">{device.device_id}</div>
                      <div className="text-muted-foreground text-[8px]">{device.device_type}</div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Diagnostics */}
          <section className="space-y-3">
            <h3 className="font-sans text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Diagnostics</h3>
            <div className="space-y-2">
              {nodes.map(node => (
                <div 
                  key={node.id}
                  onClick={() => setActiveNode(node.id === activeNode ? null : node.id)}
                  className={clsx(
                    "p-3 rounded border transition-all cursor-pointer bg-[#050505]",
                    activeNode === node.id ? "border-primary shadow-[0_0_10px_rgba(212,175,55,0.1)]" : "border-border hover:border-primary/30",
                    !node.is_online && "opacity-60"
                  )}
                >
                  <div className="flex justify-between items-center mb-2">
                    <div className="flex items-center gap-2">
                      <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: getStatusHex(node.status) }} />
                      <span className="font-sans font-bold text-xs">{node.name}</span>
                    </div>
                    
                    <div className={clsx(
                      "font-mono text-[10px] font-bold px-1.5 py-0.5 rounded border flex items-center gap-1", 
                      getStatusColorClass(node.status)
                    )}>
                      {!node.is_online ? <WifiOff className="w-2.5 h-2.5" /> : <BatteryMedium className="w-2.5 h-2.5" />}
                      {Math.round(node.battery_pct)}%
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-4 gap-2 mt-3 text-[10px] font-mono">
                    <div className="flex flex-col">
                      <span className="text-muted-foreground uppercase text-[8px]">Gen</span>
                      <span className="text-foreground">{Math.round(node.generation)}W</span>
                    </div>
                    <div className="flex flex-col">
                      <span className="text-muted-foreground uppercase text-[8px]">Demand</span>
                      <span className="text-foreground">{Math.round(node.demand)}W</span>
                    </div>
                    <div className="flex flex-col">
                      <span className="text-muted-foreground uppercase text-[8px]">Devices</span>
                      <span className="text-foreground flex items-center gap-1">
                        <MonitorSmartphone className="w-2 h-2 text-primary" /> {node.devices_on}
                      </span>
                    </div>
                    <div className="flex flex-col items-end">
                      <span className="text-muted-foreground uppercase text-[8px]">Bal</span>
                      <span className={clsx("font-bold", node.balance >= 0 ? "text-primary" : "text-orange-400")}>
                        {node.balance > 0 ? '+' : ''}{Math.round(node.balance)}W
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

        </div>
      </aside>

      <style dangerouslySetInnerHTML={{__html: `
        .scrollbar-hide::-webkit-scrollbar { display: none; }
        .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
      `}} />
    </div>
  );
}