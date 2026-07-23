import { useSimulationStore } from '../store/simulationStore';
import Scene3D from './Scene3D';
import Sidebar from './Sidebar';

export default function Scene3DLayout() {
    const { nodes } = useSimulationStore();

    return (
        <div style={{ display: 'flex', width: '100%', height: '100vh' }}>
            {/* 3D Scene (70%) */}
            <div style={{ flex: '70%', position: 'relative', backgroundColor: '#000000' }}>
                <Scene3D />
            </div>

            {/* Sidebar Dashboard (30%) */}
            <div style={{ 
                flex: '30%', 
                backgroundColor: '#0f0f0f',
                borderLeft: '1px solid #333333',
                overflowY: 'auto',
                color: 'white',
                padding: '20px',
                boxSizing: 'border-box'
            }}>
                <Sidebar nodes={nodes} />
            </div>
        </div>
    );
}