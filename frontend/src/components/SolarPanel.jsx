import { useGLTF } from '@react-three/drei';
import { useRef } from 'react';

export default function SolarPanel({ position = [0, 0, 0] }) {
    const { scene } = useGLTF('/models/solar/scene.gltf');
    const groupRef = useRef();

    return (
        <group
            ref={groupRef}
            position={position}
            scale={[2, 2, 2]}
            rotation={[Math.PI / 2, 0, 0]}
        >
            <primitive object={scene.clone()} />
        </group>
    );
}