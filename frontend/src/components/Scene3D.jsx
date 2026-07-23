import { Canvas } from '@react-three/fiber';
import { OrbitControls, Grid } from '@react-three/drei';
import { Suspense } from 'react';
import House from './House';

export default function Scene3D({ nodes, onHouseClick }) {
  function getGridPosition(index, total) {
    const gridSize = Math.ceil(Math.sqrt(total));
    const x = (index % gridSize - gridSize / 2) * 3;
    const z = (Math.floor(index / gridSize) - gridSize / 2) * 3;
    return [x, 0.5, z];
  }

  return (
    <Canvas
      camera={{ position: [20, 20, 20], fov: 50 }}
      style={{ width: '100%', height: '100%' }}
    >
      <ambientLight intensity={0.6} />
      <directionalLight position={[10, 10, 5]} intensity={0.8} />
      
      <Grid args={[50, 50]} cellSize={1} cellColor="#555" sectionSize={10} />
      
      <mesh receiveShadow>
        <planeGeometry args={[50, 50]} />
        <meshStandardMaterial color="#000000" />
      </mesh>
      
      <Suspense fallback={null}>
        {nodes.map((node, index) => (
          <House
            key={node.id}
            node={node}
            position={getGridPosition(index, nodes.length)}
            onClick={() => onHouseClick(node)}
          />
        ))}
      </Suspense>
      
      <OrbitControls autoRotate={false} enablePan={true} enableZoom={true} />
    </Canvas>
  );
}