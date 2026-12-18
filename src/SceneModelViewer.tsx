import { useEffect, useMemo } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import { useGLBScene } from './hooks/useGLBScene'

type SceneModelViewerProps = {
  title: string
  url: string
  onClose: () => void
}

function LoadedModel({ scene }: { scene: THREE.Group }) {
  const framing = useMemo(() => {
    scene.updateMatrixWorld(true)
    const bounds = new THREE.Box3().setFromObject(scene)
    const size = bounds.getSize(new THREE.Vector3())
    const center = bounds.getCenter(new THREE.Vector3())
    const largestDimension = Math.max(size.x, size.y, size.z, 0.001)
    const scale = 3.4 / largestDimension

    return {
      scale,
      position: [
        -center.x * scale,
        -center.y * scale,
        -center.z * scale,
      ] as [number, number, number],
    }
  }, [scene])

  return (
    <group scale={framing.scale} position={framing.position}>
      <primitive object={scene} />
    </group>
  )
}

export default function SceneModelViewer({ title, url, onClose }: SceneModelViewerProps) {
  const model = useGLBScene(url)

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  return (
    <div className="scene-viewer-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose()
    }}>
      <section className="scene-viewer" role="dialog" aria-modal="true" aria-label={`${title} 3D viewer`}>
        <header className="scene-viewer-header">
          <div>
            <span className="scene-viewer-kicker">INTERACTIVE MODEL</span>
            <h2>{title}</h2>
          </div>
          <button type="button" className="scene-viewer-close" onClick={onClose} aria-label="Close 3D viewer">×</button>
        </header>

        <div className="scene-viewer-stage">
          <Canvas
            camera={{ position: [3.8, 2.8, 4.5], fov: 42, near: 0.1, far: 100 }}
            dpr={[1, 1.5]}
            gl={{ antialias: true, powerPreference: 'low-power' }}
          >
            <color attach="background" args={['#111827']} />
            <ambientLight intensity={1.25} />
            <hemisphereLight args={['#dce8ff', '#51463b', 1.1]} />
            <directionalLight position={[4, 7, 5]} intensity={2.1} />
            <directionalLight position={[-4, 2, -3]} intensity={0.7} color="#8ca9ff" />
            {model.scene && model.status === 'ready' && <LoadedModel scene={model.scene} />}
            <OrbitControls
              makeDefault
              target={[0, 0, 0]}
              enableDamping
              dampingFactor={0.08}
              minDistance={2}
              maxDistance={12}
              maxPolarAngle={Math.PI * 0.92}
            />
          </Canvas>

          {model.status === 'loading' && (
            <div className="scene-viewer-status">
              <span className="scene-viewer-spinner" />
              <strong>LOADING MODEL</strong>
              <span>{model.progress === null ? 'Preparing the model…' : `${model.progress}%`}</span>
            </div>
          )}
          {model.status === 'error' && (
            <div className="scene-viewer-status scene-viewer-error">
              <strong>MODEL COULD NOT BE LOADED</strong>
              <span>{model.error}</span>
            </div>
          )}
        </div>

        <footer className="scene-viewer-footer">
          <span>DRAG TO ROTATE</span>
          <span>SCROLL TO ZOOM</span>
          <span>RIGHT-DRAG TO PAN</span>
          <span>ESC TO CLOSE</span>
        </footer>
      </section>
    </div>
  )
}
