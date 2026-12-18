import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import { useGLBScene } from './hooks/useGLBScene'
import './App.css'

const SAMPLE_GLB_URL = 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/Box/glTF-Binary/Box.glb'

function LoadedModel({
  scene,
  animations,
  selectedAnimation,
  isPlaying,
}: {
  scene: THREE.Group
  animations: THREE.AnimationClip[]
  selectedAnimation: number
  isPlaying: boolean
}) {
  const bounds = useMemo(() => {
    const box = new THREE.Box3().setFromObject(scene)
    const size = box.getSize(new THREE.Vector3())
    const center = box.getCenter(new THREE.Vector3())
    const maxDimension = Math.max(size.x, size.y, size.z, 0.001)
    return { center, scale: 2.5 / maxDimension }
  }, [scene])
  const mixer = useMemo(() => new THREE.AnimationMixer(scene), [scene])

  useEffect(() => {
    scene.scale.setScalar(bounds.scale)
    scene.position.set(
      -bounds.center.x * bounds.scale,
      -bounds.center.y * bounds.scale,
      -bounds.center.z * bounds.scale,
    )
    return () => {
      scene.scale.setScalar(1)
      scene.position.set(0, 0, 0)
    }
  }, [scene, bounds])

  useEffect(() => {
    mixer.stopAllAction()
    const clip = animations[selectedAnimation]
    if (clip) mixer.clipAction(clip).reset().play()
    return () => {
      mixer.stopAllAction()
    }
  }, [mixer, animations, selectedAnimation])

  useEffect(() => {
    mixer.timeScale = isPlaying ? 1 : 0
  }, [mixer, isPlaying])

  useEffect(() => {
    return () => {
      mixer.stopAllAction()
      mixer.uncacheRoot(scene)
    }
  }, [mixer, scene])

  useFrame((_, delta) => mixer.update(delta))

  return <primitive object={scene} />
}

type ResourceStats = { geometries: number; textures: number; programs: number }

function ResourceDiagnostics({ onUpdate }: { onUpdate: (stats: ResourceStats) => void }) {
  const gl = useThree((state) => state.gl)
  const elapsed = useRef(0)
  useFrame((_, delta) => {
    elapsed.current += delta
    if (elapsed.current < 0.5) return
    elapsed.current = 0
    onUpdate({ geometries: gl.info.memory.geometries, textures: gl.info.memory.textures, programs: gl.info.programs?.length ?? 0 })
  })
  return null
}
function GLBTestCanvas({
  scene,
  animations,
  selectedAnimation,
  isPlaying,
  onResourceStats,
}: {
  scene: THREE.Group | null
  animations: THREE.AnimationClip[]
  selectedAnimation: number
  isPlaying: boolean
  onResourceStats: (stats: ResourceStats) => void
}) {
  return (
    <Canvas
      camera={{ position: [3.5, 2.6, 3.5], fov: 45, near: 0.1, far: 100 }}
      dpr={1}
      gl={{ antialias: false, powerPreference: 'low-power' }}
    >
      <ResourceDiagnostics onUpdate={onResourceStats} />
      <color attach="background" args={['#111827']} />
      <ambientLight intensity={1.1} />
      <directionalLight position={[4, 6, 3]} intensity={2} />
      {scene && (
        <LoadedModel
          scene={scene}
          animations={animations}
          selectedAnimation={selectedAnimation}
          isPlaying={isPlaying}
        />
      )}
      <gridHelper args={[8, 16, '#52617a', '#29364a']} />
      <OrbitControls makeDefault enableDamping dampingFactor={0.08} />
    </Canvas>
  )
}

export default function GLBTestPage() {
  const [draftUrl, setDraftUrl] = useState(SAMPLE_GLB_URL)
  const [activeUrl, setActiveUrl] = useState<string | null>(SAMPLE_GLB_URL)
  const [selectedAnimation, setSelectedAnimation] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [resourceStats, setResourceStats] = useState<ResourceStats>({ geometries: 0, textures: 0, programs: 0 })
  const { scene, animations, status, progress, error } = useGLBScene(activeUrl)

  const loadModel = () => {
    const nextUrl = draftUrl.trim()
    if (nextUrl) {
      setIsPlaying(false)
      setSelectedAnimation(0)
      setActiveUrl(nextUrl)
    }
  }

  return (
    <main className="glb-test-page">
      <header className="glb-test-header">
        <div>
          <span className="glb-test-kicker">PORTFOLIO ENGINEERING / TEST 01</span>
          <h1>GLB Scene Loader</h1>
          <p>Isolated model-loading test. This page does not change the main portfolio world.</p>
        </div>
        <a href="/">← Back to portfolio</a>
      </header>

      <section className="glb-test-workspace">
        <div className="glb-test-viewer">
          <GLBTestCanvas
            scene={scene}
            animations={animations}
            selectedAnimation={selectedAnimation}
            isPlaying={isPlaying}
            onResourceStats={setResourceStats}
          />
          {!scene && (
            <div className="glb-test-overlay">
              {status === 'loading' && <strong>Loading model…</strong>}
              {status === 'error' && <strong>Model failed to load</strong>}
              {status === 'idle' && <strong>Enter a GLB URL to begin</strong>}
              {status === 'loading' && progress !== null && <span>{progress}%</span>}
              {status === 'loading' && progress === null && <span>Waiting for file size information…</span>}
              {status === 'error' && <span>{error}</span>}
            </div>
          )}
        </div>

        <aside className="glb-test-panel">
          <label htmlFor="glb-url">GLB file URL</label>
          <input
            id="glb-url"
            type="url"
            value={draftUrl}
            onChange={(event) => setDraftUrl(event.target.value)}
            placeholder="https://…/model.glb"
          />
          <button type="button" onClick={loadModel} disabled={!draftUrl.trim() || status === 'loading'}>
            {status === 'loading' ? 'LOADING…' : 'LOAD MODEL'}
          </button>

          <div className="glb-test-status">
            <span>Status</span>
            <strong data-status={status}>{status.toUpperCase()}</strong>
          </div>
          {status === 'loading' && (
            <div className="glb-test-progress">
              <div style={{ width: progress === null ? '100%' : `${progress}%` }} />
            </div>
          )}
          {status === 'ready' && (
            <div className="glb-test-result">
              <strong>Model loaded successfully</strong>
              <span>{animations.length} animation clip(s) found</span>
              <span>Drag to orbit · Scroll to zoom</span>
            </div>
          )}
          {status === 'ready' && animations.length > 0 && (
            <div className="glb-animation-controls">
              <label htmlFor="glb-animation">ANIMATION CLIP</label>
              <select
                id="glb-animation"
                value={selectedAnimation}
                onChange={(event) => setSelectedAnimation(Number(event.target.value))}
              >
                {animations.map((clip, index) => (
                  <option key={`${clip.name}-${index}`} value={index}>
                    {clip.name || `Animation ${index + 1}`}
                  </option>
                ))}
              </select>
              <button type="button" onClick={() => setIsPlaying((playing) => !playing)}>
                {isPlaying ? 'PAUSE ANIMATION' : 'PLAY ANIMATION'}
              </button>
            </div>
          )}
          <section className="glb-resource-diagnostics" aria-live="polite">
            <div className="glb-resource-heading"><strong>RESOURCE DIAGNOSTICS</strong><span>LIVE</span></div>
            <div className="glb-resource-grid">
              <div><strong>{resourceStats.geometries}</strong><span>Geometries</span></div>
              <div><strong>{resourceStats.textures}</strong><span>Textures</span></div>
              <div><strong>{resourceStats.programs}</strong><span>Programs</span></div>
            </div>
            <p>Renderer resource counts, not VRAM usage. Counts may include shared renderer resources.</p>
          </section>
          {status === 'error' && <p className="glb-test-error">{error}</p>}
          <p className="glb-test-note">The default is a tiny Khronos sample model. Later, paste a public asset URL from the portfolio-public Supabase bucket here to test your own GLB.</p>
        </aside>
      </section>
    </main>
  )
}
