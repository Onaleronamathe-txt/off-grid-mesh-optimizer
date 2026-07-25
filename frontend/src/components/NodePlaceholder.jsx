export default function NodePlaceholder({ position }) {
    return (
        <group position={position}>
            {/* Simple outline box */}
            <mesh>
                <boxGeometry args={[0.8, 0.01, 0.8]} />
                <meshBasicMaterial
                    color="#333333"
                    wireframe
                    transparent
                    opacity={0.3}
                />
            </mesh>

            {/* Center indicator */}
            <mesh position={[0, 0.05, 0]}>
                <sphereGeometry args={[0.05, 8, 8]} />
                <meshBasicMaterial color="#333333" opacity={0.3} transparent />
            </mesh>
        </group>
    );
}