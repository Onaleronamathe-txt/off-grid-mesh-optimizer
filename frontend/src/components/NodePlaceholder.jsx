export default function NodePlaceholder({ position }) {
    return (
        <group position={position}>
            {/* Outline circle */}
            <mesh>
                <ringGeometry args={[0.4, 0.5, 32]} />
                <meshBasicMaterial
                    color="#444444"
                    transparent
                    opacity={0.3}
                    wireframe
                />
            </mesh>

            {/* Center dot */}
            <mesh position={[0, 0.1, 0]}>
                <sphereGeometry args={[0.1, 8, 8]} />
                <meshBasicMaterial color="#333333" />
            </mesh>

            {/* Text label */}
            <mesh position={[0, -0.5, 0]}>
                <planeGeometry args={[0.8, 0.2]} />
                <meshBasicMaterial color="#1a1a1a" />
            </mesh>
        </group>
    );
}