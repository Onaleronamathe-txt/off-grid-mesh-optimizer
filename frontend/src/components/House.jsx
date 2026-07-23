import { useRef, useState } from 'react';

export default function House({ node, position, onClick }) {
  const houseRef = useRef();
  const [hovered, setHovered] = useState(false);

  const getHouseColor = () => {
    if (node.status === 'CRITICAL') return '#ff0000';
    if (node.status === 'WARNING') return '#ffff00';
    return '#ffffff';
  };

  const getEmissive = () => {
    if (hovered) return '#cccccc';
    if (node.battery_pct > 80) return '#aaaaaa';
    return '#000000';
  };

  return (
    <group position={position} ref={houseRef}>
      <mesh
        castShadow
        receiveShadow
        onPointerEnter={() => setHovered(true)}
        onPointerLeave={() => setHovered(false)}
        onClick={onClick}
      >
        <boxGeometry args={[1.2, 1.2, 1.2]} />
        <meshStandardMaterial
          color={getHouseColor()}
          emissive={getEmissive()}
          metalness={0.3}
          roughness={0.4}
        />
      </mesh>

      <mesh position={[0, 0.8, 0]} castShadow>
        <coneGeometry args={[0.85, 0.8, 4]} />
        <meshStandardMaterial color="#333333" />
      </mesh>

      <mesh position={[0, -0.2, 0.61]}>
        <boxGeometry args={[0.3, 0.6, 0.1]} />
        <meshStandardMaterial color="#000000" />
      </mesh>

      <mesh position={[0, 1.3, 0]} rotation={[0.3, 0, 0]}>
        <boxGeometry args={[0.8, 0.05, 0.6]} />
        <meshStandardMaterial color="#444444" metalness={0.8} />
      </mesh>

      <mesh position={[0, -0.5, 0]}>
        <sphereGeometry args={[0.2, 8, 8]} />
        <meshStandardMaterial
          color={getHouseColor()}
          emissive={getHouseColor()}
          opacity={0.6}
          transparent
        />
      </mesh>

      {hovered && (
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[1.4, 1.4, 1.4]} />
          <meshBasicMaterial
            color="#cccccc"
            wireframe
            transparent
            opacity={0.5}
          />
        </mesh>
      )}
    </group>
  );
}