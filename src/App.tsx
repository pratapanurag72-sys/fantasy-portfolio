import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Billboard, Stars, Text } from '@react-three/drei'
import * as THREE from 'three'
import './App.css'

type Zone = { id: string; title: string; subtitle: string; color: string; position: [number, number, number]; detail: string }

const zones: Zone[] = [
  { id: 'workshop', title: 'THE MAKER’S WORKSHOP', subtitle: '3D • BLENDER', color: '#f2ad63', position: [-8, 0, -5], detail: 'A place for 3D worlds, models, materials and the craft of building scenes.' },
  { id: 'arena', title: 'THE ELEMENTAL ARENA', subtitle: 'VFX • SIMULATIONS', color: '#73d8ee', position: [8, 0, -5], detail: 'Experiments in visual effects, procedural systems, lighting and simulations.' },
  { id: 'village', title: 'THE ARTIST’S VILLAGE', subtitle: 'EDITING • MOTION', color: '#d69cff', position: [0, 0, 9], detail: 'Stories shaped through editing, animation, sound and motion design.' },
]

function Portal({ zone, active, onEnter }: { zone: Zone; active: boolean; onEnter: (zone: Zone) => void }) {
  return (
    <group position={zone.position}>
      <mesh position={[0, 1.75, 0]}>
        <torusGeometry args={[1.05, 0.13, 12, 48]} />
        <meshStandardMaterial color={zone.color} emissive={zone.color} emissiveIntensity={active ? 2.2 : 0.8} metalness={0.5} roughness={0.25} />
      </mesh>
      <mesh position={[0, 1.75, 0]}>
        <circleGeometry args={[0.92, 48]} />
        <meshBasicMaterial color={zone.color} transparent opacity={0.12} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.12, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[1.5, 1.7, 0.22, 6]} />
        <meshStandardMaterial color="#34334b" roughness={0.9} />
      </mesh>
      <Billboard position={[0, 3.75, 0]} follow lockX={false} lockY={false} lockZ={false}>
        <Text position={[0, 0.12, 0]} fontSize={0.35} color="#fff4dc" anchorX="center" outlineWidth={0.025} outlineColor="#171729">{zone.title}</Text>
        <Text position={[0, -0.28, 0]} fontSize={0.19} color={zone.color} anchorX="center">{zone.subtitle}</Text>
      </Billboard>
      {active && <Text position={[0, -0.25, 0]} fontSize={0.2} color="white" anchorX="center">PRESS E TO EXPLORE</Text>}
      <pointLight position={[0, 2, 0]} color={zone.color} intensity={active ? 8 : 3} distance={7} />
      <mesh position={[0, 0.4, 0]} onClick={() => onEnter(zone)}>
        <cylinderGeometry args={[1.55, 1.55, 0.7, 12]} />
        <meshBasicMaterial transparent opacity={0} />
      </mesh>
    </group>
  )
}

function Tree({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.65, 0]} castShadow><cylinderGeometry args={[0.12, 0.2, 1.3, 6]} /><meshStandardMaterial color="#59404a" /></mesh>
      <mesh position={[0, 1.55, 0]} castShadow><coneGeometry args={[0.8, 1.8, 7]} /><meshStandardMaterial color="#315b59" flatShading /></mesh>
      <mesh position={[0, 2.15, 0]} castShadow><coneGeometry args={[0.58, 1.35, 7]} /><meshStandardMaterial color="#477568" flatShading /></mesh>
    </group>
  )
}

function Player({ onNearby }: { onNearby: (zone: Zone | null) => void }) {
  const player = useRef<THREE.Group>(null!)
  const visual = useRef<THREE.Group>(null!)
  const verticalVelocity = useRef(0)
  const jumpRequested = useRef(false)
  const landingPulse = useRef(0)
  const leftArm = useRef<THREE.Group>(null!)
  const rightArm = useRef<THREE.Group>(null!)
  const leftLeg = useRef<THREE.Group>(null!)
  const rightLeg = useRef<THREE.Group>(null!)
  const cape = useRef<THREE.Group>(null!)
  const keys = useRef<Record<string, boolean>>({})
  const horizontalVelocity = useRef(new THREE.Vector3())
  const yaw = useRef(0)
  const pitch = useRef(0.48)
  const cameraTarget = useMemo(() => new THREE.Vector3(), [])
  const desiredCamera = useMemo(() => new THREE.Vector3(), [])
  const nearbyId = useRef<string | null>(null)

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase()
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowleft', 'arrowdown', 'arrowright', ' '].includes(key)) e.preventDefault()
      keys.current[key] = true
      if (key === ' ' && !e.repeat) jumpRequested.current = true
    }
    const up = (e: KeyboardEvent) => { keys.current[e.key.toLowerCase()] = false }
    const blur = () => { keys.current = {}; horizontalVelocity.current.set(0, 0, 0) }
    const visibility = () => { if (document.hidden) blur() }
    const moveCamera = (e: PointerEvent) => {
      if (e.buttons !== 1) return
      yaw.current -= e.movementX * 0.005
      pitch.current = THREE.MathUtils.clamp(pitch.current + e.movementY * 0.003, 0.12, 1.05)
    }
    window.addEventListener('keydown', down, { capture: true })
    window.addEventListener('keyup', up, { capture: true })
    window.addEventListener('blur', blur)
    document.addEventListener('visibilitychange', visibility)
    window.addEventListener('pointermove', moveCamera)
    return () => {
      window.removeEventListener('keydown', down, { capture: true })
      window.removeEventListener('keyup', up, { capture: true })
      window.removeEventListener('blur', blur)
      document.removeEventListener('visibilitychange', visibility)
      window.removeEventListener('pointermove', moveCamera)
    }
  }, [])

  useFrame(({ camera, clock }, delta) => {
    if (!player.current || !visual.current) return
    const k = keys.current
    const grounded = player.current.position.y <= 0.001
    if (jumpRequested.current) {
      if (grounded) verticalVelocity.current = 7.2
      jumpRequested.current = false
    }
    const wasAirborne = !grounded
    verticalVelocity.current -= 19 * delta
    player.current.position.y = Math.max(0, player.current.position.y + verticalVelocity.current * delta)
    if (player.current.position.y === 0 && verticalVelocity.current < 0) {
      if (wasAirborne) landingPulse.current = 1
      verticalVelocity.current = 0
    }
    const isAirborne = player.current.position.y > 0.001
    const isMoving = horizontalVelocity.current.lengthSq() > 0.04 || Boolean(k.w || k.a || k.s || k.d)
    const idleBob = !isMoving && !isAirborne ? Math.sin(clock.elapsedTime * 2.2) * 0.025 : 0
    visual.current.position.y = idleBob
    const squashTarget = landingPulse.current
    visual.current.scale.set(1 + squashTarget * 0.07, 1 - squashTarget * 0.12, 1 + squashTarget * 0.07)
    landingPulse.current = Math.max(0, landingPulse.current - delta * 5.5)
    const stride = isMoving && !isAirborne ? Math.sin(clock.elapsedTime * 11) : 0
    const blend = 1 - Math.exp(-10 * delta)
    if (leftArm.current && rightArm.current && leftLeg.current && rightLeg.current) {
      const swing = isMoving && !isAirborne ? stride * 0.48 : 0
      leftArm.current.rotation.x = THREE.MathUtils.lerp(leftArm.current.rotation.x, swing - 0.08, blend)
      rightArm.current.rotation.x = THREE.MathUtils.lerp(rightArm.current.rotation.x, -swing - 0.08, blend)
      leftLeg.current.rotation.x = THREE.MathUtils.lerp(leftLeg.current.rotation.x, -swing, blend)
      rightLeg.current.rotation.x = THREE.MathUtils.lerp(rightLeg.current.rotation.x, swing, blend)
    }
    if (cape.current) {
      cape.current.rotation.x = THREE.MathUtils.lerp(cape.current.rotation.x, isAirborne ? -0.12 : isMoving ? 0.16 + Math.abs(stride) * 0.12 : 0.04, blend)
      cape.current.rotation.z = Math.sin(clock.elapsedTime * 1.8) * 0.035
    }
    const forward = Number(k.w || k.arrowup) - Number(k.s || k.arrowdown)
    const sideways = Number(k.d || k.arrowright) - Number(k.a || k.arrowleft)
    const input = new THREE.Vector3(sideways, 0, -forward)
    if (input.lengthSq() > 1) input.normalize()
    input.applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw.current)
    const targetSpeed = input.lengthSq() > 0 ? 5.8 : 0
    const acceleration = input.lengthSq() > 0 ? 24 : 18
    horizontalVelocity.current.lerp(input.multiplyScalar(targetSpeed), 1 - Math.exp(-acceleration * delta))
    if (horizontalVelocity.current.lengthSq() < 0.0025 && targetSpeed === 0) horizontalVelocity.current.set(0, 0, 0)
    player.current.position.addScaledVector(horizontalVelocity.current, Math.min(delta, 0.05))
    if (horizontalVelocity.current.lengthSq() > 0.04) {
      const targetRotation = Math.atan2(horizontalVelocity.current.x, horizontalVelocity.current.z)
      const angleDiff = THREE.MathUtils.euclideanModulo(targetRotation - player.current.rotation.y + Math.PI, Math.PI * 2) - Math.PI
      player.current.rotation.y += angleDiff * (1 - Math.exp(-14 * delta))
    }
    player.current.position.x = THREE.MathUtils.clamp(player.current.position.x, -13, 13)
    player.current.position.z = THREE.MathUtils.clamp(player.current.position.z, -12, 13)

    let closest: Zone | null = null
    let distance = 3.2
    for (const zone of zones) {
      const d = Math.hypot(player.current.position.x - zone.position[0], player.current.position.z - zone.position[2])
      if (d < distance) { closest = zone; distance = d }
    }
    if (nearbyId.current !== (closest?.id ?? null)) {
      nearbyId.current = closest?.id ?? null
      onNearby(closest)
    }

    cameraTarget.set(player.current.position.x, 1.2, player.current.position.z)
    const radius = 8
    desiredCamera.set(
      player.current.position.x + Math.sin(yaw.current) * radius * Math.cos(pitch.current),
      1.2 + Math.sin(pitch.current) * radius,
      player.current.position.z + Math.cos(yaw.current) * radius * Math.cos(pitch.current),
    )
    camera.position.lerp(desiredCamera, 1 - Math.exp(-4 * delta))
    camera.lookAt(cameraTarget)
  })

  return (
    <group ref={player} position={[0, 0, 1]}>
      <group ref={visual}>
      {/* Hooded low-poly traveller */}
      <mesh position={[0, 1.12, 0]} castShadow>
        <capsuleGeometry args={[0.34, 0.62, 4, 7]} />
        <meshStandardMaterial color="#35415c" roughness={0.88} flatShading />
      </mesh>
      <mesh position={[0, 1.18, 0.015]} castShadow>
        <boxGeometry args={[0.7, 0.12, 0.48]} />
        <meshStandardMaterial color="#b18b67" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.92, 0.02]}>
        <boxGeometry args={[0.68, 0.1, 0.5]} />
        <meshStandardMaterial color="#d2ad70" roughness={0.8} />
      </mesh>
      <mesh position={[0, 1.9, 0]} castShadow>
        <sphereGeometry args={[0.29, 9, 7]} />
        <meshStandardMaterial color="#d7a77f" flatShading />
      </mesh>
      <mesh position={[0, 2.03, -0.035]} castShadow>
        <sphereGeometry args={[0.315, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
        <meshStandardMaterial color="#263149" flatShading />
      </mesh>
      <mesh position={[0, 1.88, 0.255]}>
        <boxGeometry args={[0.28, 0.09, 0.035]} />
        <meshStandardMaterial color="#25283a" />
      </mesh>
      <mesh position={[-0.105, 1.9, 0.278]}><sphereGeometry args={[0.025, 6, 5]} /><meshBasicMaterial color="#f6d8a4" /></mesh>
      <mesh position={[0.105, 1.9, 0.278]}><sphereGeometry args={[0.025, 6, 5]} /><meshBasicMaterial color="#f6d8a4" /></mesh>
      <group ref={cape} position={[0, 1.55, -0.22]}>
        <mesh position={[0, -0.48, -0.08]} rotation={[0.12, 0, 0]} castShadow>
          <coneGeometry args={[0.48, 1.15, 5, 1, true]} />
          <meshStandardMaterial color="#8c4050" side={THREE.DoubleSide} roughness={0.95} flatShading />
        </mesh>
      </group>
      <group ref={leftArm} position={[-0.42, 1.48, 0]}>
        <mesh position={[0, -0.28, 0]} rotation={[0, 0, -0.12]} castShadow><capsuleGeometry args={[0.13, 0.48, 3, 6]} /><meshStandardMaterial color="#35415c" flatShading /></mesh>
        <mesh position={[-0.025, -0.57, 0.025]}><sphereGeometry args={[0.13, 7, 5]} /><meshStandardMaterial color="#d7a77f" flatShading /></mesh>
      </group>
      <group ref={rightArm} position={[0.42, 1.48, 0]}>
        <mesh position={[0, -0.28, 0]} rotation={[0, 0, 0.12]} castShadow><capsuleGeometry args={[0.13, 0.48, 3, 6]} /><meshStandardMaterial color="#35415c" flatShading /></mesh>
        <mesh position={[0.025, -0.57, 0.025]}><sphereGeometry args={[0.13, 7, 5]} /><meshStandardMaterial color="#d7a77f" flatShading /></mesh>
      </group>
      <group ref={leftLeg} position={[-0.19, 0.72, 0]}>
        <mesh position={[0, -0.27, 0]} castShadow><capsuleGeometry args={[0.15, 0.42, 3, 6]} /><meshStandardMaterial color="#57445a" flatShading /></mesh>
        <mesh position={[0, -0.52, 0.1]}><boxGeometry args={[0.3, 0.17, 0.48]} /><meshStandardMaterial color="#302d3d" /></mesh>
      </group>
      <group ref={rightLeg} position={[0.19, 0.72, 0]}>
        <mesh position={[0, -0.27, 0]} castShadow><capsuleGeometry args={[0.15, 0.42, 3, 6]} /><meshStandardMaterial color="#57445a" flatShading /></mesh>
        <mesh position={[0, -0.52, 0.1]}><boxGeometry args={[0.3, 0.17, 0.48]} /><meshStandardMaterial color="#302d3d" /></mesh>
      </group>
      <mesh position={[0.34, 1.35, -0.25]} castShadow><boxGeometry args={[0.28, 0.42, 0.22]} /><meshStandardMaterial color="#a47750" roughness={1} /></mesh>
      </group>
    </group>
  )
}

function World({ onNearby, onEnter }: { onNearby: (zone: Zone | null) => void; onEnter: (zone: Zone) => void }) {
  return (
    <>
      <color attach="background" args={['#090d20']} />
      <fog attach="fog" args={['#10172c', 19, 43]} />
      {/* TEMPORARY WEBGL DIAGNOSTIC: remove after rendering is confirmed */}
      <group position={[0, 4.2, -1]}>
        <mesh>
          <boxGeometry args={[2.2, 2.2, 2.2]} />
          <meshBasicMaterial color="#ff00dd" wireframe={false} toneMapped={false} />
        </mesh>
        <mesh position={[0, 1.65, 0]}>
          <sphereGeometry args={[0.48, 16, 12]} />
          <meshBasicMaterial color="#00ff66" toneMapped={false} />
        </mesh>
      </group>
      <ambientLight intensity={0.8} color="#9ba9df" />
      <directionalLight position={[-7, 14, 5]} intensity={2.2} color="#ffd9b0" castShadow shadow-mapSize={[1024, 1024]} />
      <Stars radius={75} depth={45} count={1600} factor={3} saturation={0.25} fade speed={0.35} />
      <mesh position={[0, -0.65, 0]} receiveShadow><cylinderGeometry args={[17, 13, 2, 9, 1]} /><meshStandardMaterial color="#29394a" roughness={1} flatShading /></mesh>
      <mesh position={[0, 0.38, 0]} receiveShadow><cylinderGeometry args={[15.5, 16.5, 0.25, 9]} /><meshStandardMaterial color="#53634f" roughness={1} flatShading /></mesh>
      <mesh position={[0, 0.52, 0]} receiveShadow><cylinderGeometry args={[4.4, 4.8, 0.18, 8]} /><meshStandardMaterial color="#5a5360" roughness={0.95} /></mesh>
      <mesh position={[0, 0.66, 0]} castShadow><boxGeometry args={[1.8, 0.18, 1.8]} /><meshStandardMaterial color="#b18b67" /></mesh>
      <mesh position={[0, 1.45, 0]} castShadow><coneGeometry args={[0.8, 1.5, 6]} /><meshStandardMaterial color="#596b77" flatShading /></mesh>
      <pointLight position={[0, 3, 0]} color="#f6bd80" intensity={4} distance={12} />
      {Array.from({ length: 14 }, (_, i) => {
        const angle = (i / 14) * Math.PI * 2
        const radius = 12 + (i % 3) * 0.7
        return <Tree key={i} position={[Math.cos(angle) * radius, 0.45, Math.sin(angle) * radius]} scale={0.75 + (i % 4) * 0.12} />
      })}
      {zones.map((zone) => <Portal key={zone.id} zone={zone} active={false} onEnter={onEnter} />)}
      <Player onNearby={onNearby} />
    </>
  )
}

function WebGLFallback() {
  const [diagnostic, setDiagnostic] = useState('Testing Three.js WebGLRenderer…')

  useEffect(() => {
    let renderer: THREE.WebGLRenderer | null = null
    try {
      const canvas = document.createElement('canvas')
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: false,
        alpha: false,
        powerPreference: 'default',
        failIfMajorPerformanceCaveat: false,
      })
      renderer.setSize(8, 8, false)
      const gl = renderer.getContext()
      const version = gl.getParameter(gl.VERSION)
      const debug = gl.getExtension('WEBGL_debug_renderer_info')
      const gpu = debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : 'GPU details hidden'
      setDiagnostic('Three.js WebGLRenderer: SUCCESS\\n' + version + '\\n' + gpu + '\\nThe GPU and Three.js can create a renderer. The failure is likely in React Three Fiber Canvas initialization.')
    } catch (error) {
      setDiagnostic('Three.js WebGLRenderer: FAILED\\n' + (error instanceof Error ? error.name + ': ' + error.message : String(error)))
      console.error('[Realm] Three.js renderer diagnostic failed', error)
    } finally {
      renderer?.dispose()
    }
  }, [])

  return <div className="webgl-fallback">
    <div>
      <strong>3D renderer could not start</strong>
      <p style={{ whiteSpace: 'pre-line' }}>{diagnostic}</p>
      <small>This test initializes Three.js directly, separately from React Three Fiber.</small>
    </div>
  </div>
}

function App() {
  const [nearby, setNearby] = useState<Zone | null>(null)
  const [selected, setSelected] = useState<Zone | null>(null)

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === 'e' && nearby && !selected) setSelected(nearby)
      if (event.key === 'Escape') setSelected(null)
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [nearby, selected])

  return (
    <main className="game-shell">
      <Canvas camera={{ position: [0, 6, 10], fov: 55, near: 0.1, far: 150 }} dpr={1} gl={{ antialias: false, alpha: false }} fallback={<WebGLFallback />} onCreated={({ gl, camera, size }) => {
        gl.domElement.tabIndex = 0
        gl.domElement.style.outline = 'none'
        gl.setPixelRatio(1)
        camera.position.set(0, 6, 10)
        camera.lookAt(0, 1, 0)
        console.info('[Realm] WebGL ready', gl.getContext().getParameter(gl.getContext().VERSION), size.width, size.height)
        gl.domElement.addEventListener('pointerdown', () => gl.domElement.focus())
      }}>
        <color attach="background" args={['#090d20']} />
        <fog attach="fog" args={['#10172c', 25, 60]} />
        <ambientLight intensity={0.9} />
        <directionalLight position={[-7, 14, 5]} intensity={1.8} color="#ffd9b0" />
        {/* Core island geometry test: deliberately no Drei text, stars, player, or portals yet. */}
        <mesh position={[0, -0.65, 0]}>
          <cylinderGeometry args={[17, 13, 2, 9, 1]} />
          <meshStandardMaterial color="#29394a" roughness={1} flatShading />
        </mesh>
        <mesh position={[0, 0.38, 0]}>
          <cylinderGeometry args={[15.5, 16.5, 0.25, 9]} />
          <meshStandardMaterial color="#53634f" roughness={1} flatShading />
        </mesh>
        <mesh position={[0, 0.52, 0]}>
          <cylinderGeometry args={[4.4, 4.8, 0.18, 8]} />
          <meshStandardMaterial color="#5a5360" roughness={0.95} />
        </mesh>
        <mesh position={[0, 1.35, 0]}>
          <coneGeometry args={[0.8, 1.5, 6]} />
          <meshStandardMaterial color="#596b77" flatShading />
        </mesh>
        {Array.from({ length: 14 }, (_, i) => {
          const angle = (i / 14) * Math.PI * 2
          const radius = 12 + (i % 3) * 0.7
          return <Tree key={i} position={[Math.cos(angle) * radius, 0.45, Math.sin(angle) * radius]} scale={0.75 + (i % 4) * 0.12} />
        })}
        <mesh position={[0, 4.2, -1]}>
          <boxGeometry args={[2.2, 2.2, 2.2]} />
          <meshBasicMaterial color="#ff00dd" toneMapped={false} />
        </mesh>
      </Canvas>
      <header className="topbar">
        <div className="brand-mark">✦</div>
        <div><span className="eyebrow">AN EXPLORABLE PORTFOLIO</span><strong>THE REALM OF CREATION</strong></div>
        <div className="top-status"><i /> WORLD ONLINE</div>
      </header>
      <div className="intro-card">
        <span className="eyebrow">WELCOME, TRAVELLER</span>
        <h1>A world built<br /><em>from imagination.</em></h1>
        <p>Explore the places where art, effects and technology come together.</p>
      </div>
      <div className="controls-hint"><span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> MOVE</span><span><kbd>E</kbd> INTERACT</span><span><kbd>ESC</kbd> CLOSE</span><span><kbd>DRAG</kbd> LOOK AROUND</span></div>
      {nearby && !selected && <div className="interaction-hint"><span className="key-large">E</span><div><strong>{nearby.title}</strong><small>Enter this realm</small></div></div>}
      {selected && <div className="zone-modal">
        <button className="close-button" onClick={() => setSelected(null)} aria-label="Close">×</button>
        <span className="eyebrow" style={{ color: selected.color }}>REALM DISCOVERED</span>
        <h2>{selected.title}</h2><p>{selected.detail}</p>
        <div className="coming-soon">PORTFOLIO CONTENT <span>COMING SOON</span></div>
        <button className="return-button" onClick={() => setSelected(null)}>RETURN TO THE ISLAND</button>
      </div>}
      <footer><span>✦ &nbsp; A PERSONAL CREATIVE UNIVERSE</span><span>PROTOTYPE 01 — THE HUB ISLAND</span></footer>
    </main>
  )
}

export default App
