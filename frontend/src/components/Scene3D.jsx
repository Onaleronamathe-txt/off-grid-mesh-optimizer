import { Canvas } from '@react-three/fiber';
import { OrbitControls, Grid } from '@react-three/drei';
import { useSimulationStore } from '../store/simulationStore';
import House from './House';

export default function Scene3D() {
    const { nodes } = useSimulationStore();

    return (
        <Canvas
            style={{ width: '100%', height: '100vh' }}
            camera={{ position: [25, 25, 25], fov: 50 }}
            shadows
        >
            {/* Lighting */}
            <ambientLight intensity={0.6} />
            <directionalLight 
                position={[10, 15, 5]} 
                intensity={0.8} 
                castShadow
                shadow-mapSize-width={2048}
                shadow-mapSize-height={2048}
            />

            {/* Grid Floor */}
            <Grid
                args={[100, 100]}
                cellSize={1}
                cellColor="#444444"
                sectionSize={5}
                sectionColor="#666666"
                fadeDistance={100}
                fadeStrength={1}
            />

            {/* Black Floor */}
            <mesh position={[0, -0.5, 0]} receiveShadow>
                <planeGeometry args={[100, 100]} />
                <meshStandardMaterial color="#0a0a0a" />
            </mesh>

            {/* Render Houses */}
            {nodes && nodes.length > 0 && nodes.map((node, idx) => {
                const x = (idx % 5) * 4 - 8;
                const z = Math.floor(idx / 5) * 4 - 8;
                return (
                    <House
                        key={node.id}
                        node={node}
                        position={[x, 0, z]}
                    />
                );
            })}

            {/* Camera Controls */}
            <OrbitControls
                autoRotate={false}
                minDistance={15}
                maxDistance={100}
                enablePan={true}
                enableZoom={true}
            />
        </Canvas>
    );
}