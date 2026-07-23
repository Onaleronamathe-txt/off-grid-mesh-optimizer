import { useGLTF } from '@react-three/drei';
import { useEffect, useRef, useState } from 'react';

export default function House({ node, position }) {
    const [hovered, setHovered] = useState(false);
    const groupRef = useRef();

    // Load your 3D model
    const { scene } = useGLTF('/models/scene.gltf');

    // Change color based on battery
    useEffect(() => {
        if (!scene) return;

        const getColor = () => {
            const battery = node?.battery_pct || 0;
            if (battery > 50) return 0xffffff; // White = healthy
            if (battery > 20) return 0xffff00; // Yellow = warning
            return 0xff0000; // Red = critical
        };

        // Find all meshes and change their color
        scene.traverse((child) => {
            if (child.isMesh) {
                if (child.material) {
                    // Clone material so it doesn't affect other houses
                    child.material = child.material.clone();
                    child.material.color.setHex(getColor());
                    child.material.emissive.setHex(hovered ? 0x666666 : 0x000000);
                }
            }
        });
    }, [node?.battery_pct, hovered, scene]);

    return (
        <group
            ref={groupRef}
            position={position}
            onPointerEnter={() => setHovered(true)}
            onPointerLeave={() => setHovered(false)}
            scale={[1, 1, 1]}
        >
            <primitive object={scene.clone()} />
        </group>
    );
}