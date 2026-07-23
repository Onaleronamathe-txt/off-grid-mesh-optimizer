import './App.css'
import Scene3DLayout from './components/Scene3DLayout'
import SimulationControls from './components/SimulationControls'
import { useSimulationStore } from './store/simulationStore'
import { useEffect } from 'react'

function App() {
  const { updateStatus, isRunning } = useSimulationStore()

  // Poll for updates
  useEffect(() => {
    let interval
    if (isRunning) {
      interval = setInterval(() => {
        updateStatus()
      }, 2000)
    }
    return () => clearInterval(interval)
  }, [isRunning, updateStatus])

  return (
    <div style={{ position: 'relative', width: '100vw', height: '100vh', overflow: 'hidden' }}>
      <Scene3DLayout />
      
      {/* Floating Controls at Top Left */}
      <div style={{
        position: 'absolute',
        top: '20px',
        left: '20px',
        zIndex: 1000,
        backgroundColor: 'rgba(0, 0, 0, 0.9)',
        padding: '20px',
        borderRadius: '8px',
        border: '1px solid #333333',
        minWidth: '300px'
      }}>
        <SimulationControls />
      </div>
    </div>
  )
}

export default App