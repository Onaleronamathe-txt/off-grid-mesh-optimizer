import { Canvas } from '@react-three/fiber';
import { OrbitControls, Grid } from '@react-three/drei';
import { useSimulationStore } from '../store/simulationStore';
import House from './House';
import SolarPanel from './SolarPanel';
import NodePlaceholder from './NodePlaceholder';

export default function Scene3D() {
    const { nodes } = useSimulationStore();

    // Calculate circular positions around center
    const getNodePosition = (index, totalNodes) => {
        if (totalNodes === 0) return [0, 0, 0];
        
        const radius = 10; // ← Increased radius for better spacing
        const angle = (index / totalNodes) * Math.PI * 2;
        const x = Math.cos(angle) * radius;
        const z = Math.sin(angle) * radius;
        return [x, 0, z];
    };

    const maxNodes = 12;

    return (
        <Canvas
            style={{ width: '100%', height: '100vh' }}
            camera={{ position: [35, 25, 35], fov: 50 }}
            shadows
        >
            {/* Lighting */}
            <ambientLight intensity={0.7} />
            <directionalLight 
                position={[15, 20, 10]} 
                intensity={1}
                castShadow
                shadow-mapSize-width={2048}
                shadow-mapSize-height={2048}
            />

            {/* Grid Floor */}
            <Grid
                args={[100, 100]}
                cellSize={1}
                cellColor="#333333"
                sectionSize={5}
                sectionColor="#555555"
                fadeDistance={80}
                fadeStrength={1}
            />

            {/* Black Floor */}
            <mesh position={[0, -0.5, 0]} receiveShadow>
                <planeGeometry args={[100, 100]} />
                <meshStandardMaterial color="#0a0a0a" />
            </mesh>

            {/* CENTRAL SOLAR PANEL */}
            <SolarPanel position={[0, 0, 0]} />

            {/* ACTIVE NODES - Arranged in Circle */}
            {nodes && nodes.length > 0 && nodes.map((node, idx) => {
                const position = getNodePosition(idx, nodes.length);
                return (
                    <House
                        key={node.id}
                        node={node}
                        position={position}
                    />
                );
            })}

            {/* PLACEHOLDER NODES - Empty Slots */}
            {nodes && Array.from({ length: Math.max(0, maxNodes - nodes.length) }).map((_, idx) => {
                const placeholderIndex = nodes.length + idx;
                const position = getNodePosition(placeholderIndex, maxNodes);
                return (
                    <NodePlaceholder
                        key={`placeholder-${placeholderIndex}`}
                        position={position}
                    />
                );
            })}

            {/* Camera Controls */}
            <OrbitControls
                autoRotate={false}
                minDistance={20}
                maxDistance={100}
                enablePan={true}
                enableZoom={true}
            />
        </Canvas>
    );
}