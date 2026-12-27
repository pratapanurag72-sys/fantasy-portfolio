import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Billboard, Stars, Text } from '@react-three/drei'
import * as THREE from 'three'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import UseAnimations from 'react-useanimations'
import arrowDownRight from 'react-useanimations/lib/arrowDownRight'
import './App.css'
import { usePublishedProjects } from './hooks/usePublishedProjects'
import type { PublishedProject } from './lib/projects'
import { usePublishedProjectScenes } from './hooks/usePublishedProjectScenes'
import SceneModelViewer from './SceneModelViewer'
import { useDialogFocus } from './hooks/useDialogFocus'

gsap.registerPlugin(ScrollTrigger)

type Zone = { id: string; title: string; subtitle: string; color: string; position: [number, number, number]; detail: string }

const skillTabs = [
  { id: '3d', label: '3D CREATION' },
  { id: 'editing', label: 'VIDEO EDITING' },
  { id: 'creative-tech', label: 'CREATIVE TECH' },
]

function triggerRipple(event: React.PointerEvent<HTMLElement>) {
  if (event.pointerType === 'mouse' && event.button !== 0) return
  const element = event.currentTarget
  const rect = element.getBoundingClientRect()
  element.style.setProperty('--ripple-x', `${event.clientX - rect.left}px`)
  element.style.setProperty('--ripple-y', `${event.clientY - rect.top}px`)
  element.classList.remove('has-ripple')
  window.requestAnimationFrame(() => {
    element.classList.add('has-ripple')
    window.setTimeout(() => element.classList.remove('has-ripple'), 650)
  })
}

const zones: Zone[] = [
  { id: 'workshop', title: 'THE MAKER’S WORKSHOP', subtitle: '3D CREATION', color: '#f2ad63', position: [-8, 0, -5], detail: 'A place for 3D worlds, models, materials and the craft of building scenes.' },
  { id: 'arena', title: 'THE ELEMENTAL ARENA', subtitle: 'VFX • SIMULATIONS', color: '#73d8ee', position: [8, 0, -5], detail: 'Experiments in visual effects, procedural systems, lighting and simulations.' },
  { id: 'village', title: 'THE ARTIST’S VILLAGE', subtitle: 'EDITING • MOTION', color: '#d69cff', position: [0, 0, 9], detail: 'Stories shaped through editing, animation, sound and motion design.' },
]

function Portal({ zone, active, playerPosition, onEnter }: { zone: Zone; active: boolean; playerPosition: React.MutableRefObject<THREE.Vector3>; onEnter: (zone: Zone) => void }) {
  const outerRing = useRef<THREE.Mesh>(null!)
  const innerRing = useRef<THREE.Mesh>(null!)
  const portalGlow = useRef<THREE.Mesh>(null!)
  const outerMaterial = useRef<THREE.MeshStandardMaterial>(null!)
  const innerMaterial = useRef<THREE.MeshStandardMaterial>(null!)
  const outerGlowMaterial = useRef<THREE.MeshBasicMaterial>(null!)
  const innerGlowMaterial = useRef<THREE.MeshBasicMaterial>(null!)
  const portalLight = useRef<THREE.PointLight>(null!)
  const proximity = useRef(0)

  useFrame(({ clock }, delta) => {
    const time = clock.elapsedTime
    if (outerRing.current) {
      outerRing.current.rotation.z += delta * 0.22
      outerRing.current.rotation.y = Math.sin(time * 0.65 + zone.position[0]) * 0.035
    }
    if (innerRing.current) {
      innerRing.current.rotation.z -= delta * 0.34
    }
    const distance = Math.hypot(playerPosition.current.x - zone.position[0], playerPosition.current.z - zone.position[2])
    // Fade in smoothly from 10 units away, reaching full strength near the portal.
    const targetProximity = 1 - THREE.MathUtils.smoothstep(distance, 2.8, 10)
    proximity.current = THREE.MathUtils.damp(proximity.current, targetProximity, 2.8, delta)
    const energy = proximity.current

    if (outerMaterial.current) outerMaterial.current.emissiveIntensity = 0.8 + energy * 1.4
    if (innerMaterial.current) innerMaterial.current.emissiveIntensity = 0.55 + energy * 1.0
    if (outerGlowMaterial.current) outerGlowMaterial.current.opacity = 0.34 + energy * 0.22
    if (innerGlowMaterial.current) innerGlowMaterial.current.opacity = 0.12 + energy * 0.1
    if (portalLight.current) portalLight.current.intensity = 3 + energy * 5

    if (portalGlow.current) {
      const pulse = 1 + Math.sin(time * 1.7 + zone.position[2]) * (0.025 + energy * 0.045)
      portalGlow.current.scale.set(pulse * (1 + energy * 0.1), pulse * (1 + energy * 0.1), 1)
    }
  })

  return (
    <group position={zone.position}>
      <mesh ref={outerRing} position={[0, 1.75, 0]}>
        <torusGeometry args={[1.05, 0.13, 12, 48]} />
        <meshStandardMaterial ref={outerMaterial} color={zone.color} emissive={zone.color} emissiveIntensity={0.8} metalness={0.5} roughness={0.25} />
      </mesh>
      <mesh ref={innerRing} position={[0, 1.75, 0]} rotation={[0, 0, Math.PI / 4]}>
        <torusGeometry args={[0.78, 0.035, 8, 48]} />
        <meshStandardMaterial ref={innerMaterial} color={zone.color} emissive={zone.color} emissiveIntensity={0.55} transparent opacity={0.72} />
      </mesh>
      <mesh ref={portalGlow} position={[0, 1.75, -0.025]}>
        <circleGeometry args={[0.88, 64]} />
        <meshBasicMaterial ref={outerGlowMaterial} color={zone.color} transparent opacity={0.34} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 1.75, -0.018]}>
        <circleGeometry args={[0.62, 64]} />
        <meshBasicMaterial ref={innerGlowMaterial} color={zone.color} transparent opacity={0.12} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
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
      <pointLight ref={portalLight} position={[0, 2, 0]} color={zone.color} intensity={3} distance={7} />
      <mesh position={[0, 0.4, 0]} onClick={() => onEnter(zone)}>
        <cylinderGeometry args={[1.55, 1.55, 0.7, 12]} />
        <meshBasicMaterial transparent opacity={0} />
      </mesh>
    </group>
  )
}

function projectDoorPosition(index: number): [number, number, number] {
  const side = index % 2 === 0 ? -1 : 1
  const row = Math.floor(index / 2)
  return [side * 3.62, 0.5, -7.2 - row * 2.8]
}

function ProjectDoor({ project, position, rotation, active, onEnter }: {
  project: PublishedProject
  position: [number, number, number]
  rotation: number
  active: boolean
  onEnter: (project: PublishedProject) => void
}) {
  const [hovered, setHovered] = useState(false)
  const awakened = active || hovered
  const environmentProject = /environment|cart|world|scene/i.test(`${project.category ?? ''} ${project.slug}`)
  const frameColor = environmentProject ? '#778779' : '#77717a'
  const doorColor = environmentProject ? '#485044' : '#50382f'
  const trimColor = environmentProject ? '#a9b99b' : '#d5ad7c'

  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <mesh position={[-0.88, 1.38, 0]}>
        <boxGeometry args={[0.18, 2.8, 0.34]} />
        <meshStandardMaterial color={frameColor} roughness={0.92} emissive="#8c6844" emissiveIntensity={awakened ? 0.32 : 0.04} />
      </mesh>
      <mesh position={[0.88, 1.38, 0]}>
        <boxGeometry args={[0.18, 2.8, 0.34]} />
        <meshStandardMaterial color={frameColor} roughness={0.92} emissive="#8c6844" emissiveIntensity={awakened ? 0.32 : 0.04} />
      </mesh>
      <mesh position={[0, 2.78, 0]}>
        <boxGeometry args={[1.94, 0.2, 0.34]} />
        <meshStandardMaterial color="#817887" roughness={0.9} />
      </mesh>
      <mesh position={[0, 1.32, 0.02]} castShadow>
        <boxGeometry args={[1.55, 2.48, 0.16]} />
        <meshStandardMaterial color={doorColor} roughness={0.92} />
      </mesh>
      {[-0.48, 0, 0.48].map((x, index) => (
        <mesh key={index} position={[x, 1.32, 0.115]}>
          <boxGeometry args={[0.39, 2.3, 0.055]} />
          <meshStandardMaterial color={environmentProject ? (index === 1 ? "#6f8065" : "#596b55") : (index === 1 ? "#79523a" : "#694632")} roughness={0.9} />
        </mesh>
      ))}
      <mesh position={[0, 0.67, 0.16]}>
        <boxGeometry args={[1.48, 0.13, 0.08]} />
        <meshStandardMaterial color="#a47b4c" roughness={0.78} metalness={0.12} />
      </mesh>
      <mesh position={[0.55, 1.32, 0.19]}>
        <sphereGeometry args={[0.075, 8, 6]} />
        <meshStandardMaterial color="#d6b477" metalness={0.7} roughness={0.28} emissive="#8e642e" emissiveIntensity={0.2} />
      </mesh>
      <mesh position={[0, 3.02, 0.06]}>
        <boxGeometry args={[1.82, 0.38, 0.16]} />
        <meshStandardMaterial color="#332d39" roughness={0.86} />
      </mesh>
      <Text position={[0, 3.08, 0.15]} fontSize={0.145} maxWidth={1.62} color="#f4dfbd" anchorX="center" textAlign="center" outlineWidth={0.012} outlineColor="#211b20">
        {project.title.toUpperCase()}
      </Text>
      <Text position={[0, 2.88, 0.15]} fontSize={0.075} maxWidth={1.62} color={trimColor} anchorX="center" textAlign="center">
        {(project.category ?? 'PORTFOLIO PROJECT').toUpperCase()}
      </Text>
      <Text position={[0, 0.36, 0.22]} fontSize={0.09} color={awakened ? "#ffe0a7" : "#d3bd9d"} anchorX="center" outlineWidth={0.008} outlineColor="#211b20">
        ENTER PROJECT
      </Text>
      <mesh
        position={[0, 1.38, 0.24]}
        onClick={(event) => { event.stopPropagation(); onEnter(project) }}
        onPointerOver={(event) => { event.stopPropagation(); setHovered(true); document.body.style.cursor = 'pointer' }}
        onPointerOut={(event) => { event.stopPropagation(); setHovered(false); document.body.style.cursor = 'auto' }}
      >
        <boxGeometry args={[1.78, 2.82, 0.12]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  )
}

function ProjectHall({ projects, playerPosition, activeProjectId, onNearbyProject, onEnterProject }: {
  projects: PublishedProject[]
  playerPosition: React.MutableRefObject<THREE.Vector3>
  activeProjectId: string | null
  onNearbyProject: (project: PublishedProject | null) => void
  onEnterProject: (project: PublishedProject) => void
}) {
  const lastNearbyId = useRef<string | null>(null)
  const rows = Math.max(1, Math.ceil(projects.length / 2))
  const frontZ = -5.4
  const lastDoorZ = -7.2 - (rows - 1) * 2.8
  const endZ = Math.min(-13.2, lastDoorZ - 1.8)
  const length = frontZ - endZ
  const centerZ = (frontZ + endZ) / 2

  useFrame(() => {
    let closest: PublishedProject | null = null
    let closestDistance = 4.15
    for (let index = 0; index < projects.length; index += 1) {
      const project = projects[index]
      const [x, , z] = projectDoorPosition(index)
      const distance = Math.hypot(playerPosition.current.x - x, playerPosition.current.z - z)
      if (distance < closestDistance) {
        closest = project
        closestDistance = distance
      }
    }
    const nextId = closest?.id ?? null
    if (lastNearbyId.current !== nextId) {
      lastNearbyId.current = nextId
      onNearbyProject(closest)
    }
  })

  return (
    <group>
      <mesh position={[0, 0.38, centerZ]} receiveShadow>
        <boxGeometry args={[7.7, 0.26, length]} />
        <meshStandardMaterial color="#45434d" roughness={0.96} />
      </mesh>
      <mesh position={[-3.85, 2.1, centerZ]} receiveShadow>
        <boxGeometry args={[0.28, 3.2, length]} />
        <meshStandardMaterial color="#625d67" roughness={0.94} />
      </mesh>
      <mesh position={[3.85, 2.1, centerZ]} receiveShadow>
        <boxGeometry args={[0.28, 3.2, length]} />
        <meshStandardMaterial color="#625d67" roughness={0.94} />
      </mesh>
      <mesh position={[0, 2.1, endZ]} receiveShadow>
        <boxGeometry args={[7.7, 3.2, 0.28]} />
        <meshStandardMaterial color="#514c59" roughness={0.95} />
      </mesh>
      {[-3.55, 3.55].map((x) => (
        <mesh key={x} position={[x, 1.72, frontZ + 0.08]} castShadow>
          <boxGeometry args={[0.38, 3.1, 0.48]} />
          <meshStandardMaterial color="#817887" roughness={0.88} />
        </mesh>
      ))}
      <mesh position={[0, 3.28, frontZ + 0.08]} castShadow>
        <boxGeometry args={[7.45, 0.42, 0.5]} />
        <meshStandardMaterial color="#77717d" roughness={0.9} />
      </mesh>
      <Text position={[0, 3.32, frontZ + 0.36]} fontSize={0.27} maxWidth={6.2} color="#f2dfc1" anchorX="center" textAlign="center" outlineWidth={0.018} outlineColor="#171a27">
        PROJECT EXHIBITION
      </Text>
      {Array.from({ length: rows + 1 }, (_, index) => (
        <mesh key={index} position={[0, 3.48, frontZ - index * 2.8]}>
          <boxGeometry args={[7.55, 0.16, 0.22]} />
          <meshStandardMaterial color="#6e6571" roughness={0.92} />
        </mesh>
      ))}
      <pointLight position={[0, 2.9, frontZ - 0.7]} color="#e5b77d" intensity={2.2} distance={9} />
      <pointLight position={[0, 2.7, endZ + 1.1]} color="#8ca9c8" intensity={1.1} distance={7} />
      {projects.map((project, index) => (
        <ProjectDoor
          key={project.id}
          project={project}
          position={projectDoorPosition(index)}
          rotation={index % 2 === 0 ? Math.PI / 2 : -Math.PI / 2}
          active={activeProjectId === project.id}
          onEnter={onEnterProject}
        />
      ))}
      {projects.length === 0 && (
        <Text position={[0, 1.55, centerZ]} fontSize={0.2} color="#d5c3a7" anchorX="center" textAlign="center">
          NEW PROJECTS WILL APPEAR HERE
        </Text>
      )}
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

function SkyBird({ position, flutter = false, phase = 0, scale = 1.25 }: { position: [number, number, number]; flutter?: boolean; phase?: number; scale?: number }) {
  const bird = useRef<THREE.Group>(null!)
  const head = useRef<THREE.Group>(null!)
  const leftWing = useRef<THREE.Group>(null!)
  const rightWing = useRef<THREE.Group>(null!)
  const [hovered, setHovered] = useState(false)
  const { camera } = useThree()
  const lookTarget = useMemo(() => new THREE.Vector3(), [])
  const previousCameraY = useRef<number | null>(null)
  const approach = useRef(0)
  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime + phase
    if (bird.current) {
      bird.current.getWorldPosition(lookTarget)
      const distance = camera.position.distanceTo(lookTarget)
      const near = THREE.MathUtils.clamp(1 - (distance - 3) / 10, 0, 1)
      approach.current = THREE.MathUtils.damp(approach.current, near, 3.5, delta)
      const cameraDeltaY = previousCameraY.current === null ? 0 : camera.position.y - previousCameraY.current
      previousCameraY.current = camera.position.y
      const watchingTilt = THREE.MathUtils.clamp((camera.position.y - lookTarget.y) * 0.055, -0.48, 0.48)
      if (!flutter) {
        bird.current.position.y = position[1] + Math.sin(t * 1.8) * 0.025 + (hovered ? Math.abs(Math.sin(t * 5)) * 0.09 : Math.max(0, Math.sin(t * 3.8 + phase)) * 0.1 * approach.current)
        bird.current.rotation.z = THREE.MathUtils.damp(bird.current.rotation.z, hovered ? -0.12 : Math.sin(t * 1.1 + phase) * 0.025, 6, delta)
        bird.current.rotation.y = THREE.MathUtils.damp(bird.current.rotation.y, THREE.MathUtils.clamp(cameraDeltaY * 0.08, -0.12, 0.12), 3, delta)
      } else {
        bird.current.position.y = position[1] + Math.sin(t * 4.5) * 0.12
        bird.current.position.x = position[0] + Math.sin(t * 1.3) * 0.42
      }
      if (head.current) {
        head.current.getWorldPosition(lookTarget)
        const dx = camera.position.x - lookTarget.x
        const dz = camera.position.z - lookTarget.z
        const lookY = Math.atan2(dz, dx) - Math.PI / 2
        head.current.rotation.y = THREE.MathUtils.damp(head.current.rotation.y, lookY, 5, delta)
        head.current.rotation.x = THREE.MathUtils.damp(head.current.rotation.x, watchingTilt, 5, delta)
        const curiousTilt = hovered ? Math.sin(t * 3.2) * 0.16 - 0.28 : (!flutter && Math.sin(t * 1.7 + phase) > 0.78 ? -0.3 : 0)
        head.current.rotation.z = THREE.MathUtils.damp(head.current.rotation.z, curiousTilt, 7, delta)
      }
    }
    const flap = hovered ? Math.sin(t * 14) * 0.9 : flutter ? Math.sin(t * 15) * 0.85 : Math.sin(t * 2.1 + phase) * 0.08 + Math.sin(t * 8 + phase) * 0.38 * approach.current
    if (leftWing.current) leftWing.current.rotation.x = THREE.MathUtils.damp(leftWing.current.rotation.x, flap, 12, delta)
    if (rightWing.current) rightWing.current.rotation.x = THREE.MathUtils.damp(rightWing.current.rotation.x, -flap, 12, delta)
  })
  return (
    <group
      ref={bird}
      position={position}
      scale={scale}
      onPointerOver={(event) => { event.stopPropagation(); setHovered(true); document.body.style.cursor = 'pointer' }}
      onPointerMove={(event) => event.stopPropagation()}
      onPointerOut={(event) => { event.stopPropagation(); setHovered(false); document.body.style.cursor = 'auto' }}
    >
      <mesh castShadow><sphereGeometry args={[0.19, 10, 8]} /><meshStandardMaterial color={hovered ? "#f0c5dc" : "#b99bc3"} emissive="#8b5599" emissiveIntensity={hovered ? 1.1 : 0.72} roughness={0.82} /></mesh>
      <group ref={head} position={[0.13, 0.12, 0]}>
        <mesh><sphereGeometry args={[0.12, 10, 8]} /><meshStandardMaterial color="#e1c5dc" emissive="#87558f" emissiveIntensity={0.7} roughness={0.8} /></mesh>
        <mesh position={[0.11, -0.02, 0.015]} rotation={[0, 0, -0.12]}><coneGeometry args={[0.045, 0.16, 6]} /><meshStandardMaterial color="#ffd58a" emissive="#b8752c" emissiveIntensity={0.55} /></mesh>
      </group>
      <group position={[-0.18, 0.02, 0]} rotation={[0, 0, -0.62]}>{[-0.07, 0, 0.07].map((z, i) => <mesh key={i} position={[-0.07, 0, z]} rotation={[0, 0, i === 1 ? 0 : (i === 0 ? -0.16 : 0.16)]}><coneGeometry args={[0.045, 0.24, 5]} /><meshStandardMaterial color={i === 1 ? "#d8b7df" : "#a984b8"} /></mesh>)}</group>
      <mesh position={[0.015, -0.085, 0.015]} scale={[0.78, 0.58, 0.86]}><sphereGeometry args={[0.15, 10, 8]} /><meshStandardMaterial color="#f0d7d0" roughness={0.9} /></mesh>
      <mesh position={[0.15, 0.16, -0.105]}><sphereGeometry args={[0.024, 6, 5]} /><meshBasicMaterial color="#fff0c5" /></mesh>
      <mesh position={[0.17, 0.17, 0.11]}><sphereGeometry args={[0.008, 5, 4]} /><meshBasicMaterial color="#fff8e8" /></mesh>
      <group ref={leftWing} position={[-0.02, 0.04, 0.1]}>
        <mesh position={[-0.02, 0.02, 0.08]} rotation={[0.25, 0, -0.28]}><sphereGeometry args={[0.16, 8, 6]} /><meshStandardMaterial color="#d5b6d7" emissive="#81588b" emissiveIntensity={0.55} /></mesh>
      </group>
      <group ref={rightWing} position={[-0.02, 0.04, -0.1]}>
        <mesh position={[-0.02, 0.02, -0.08]} rotation={[-0.25, 0, -0.28]}><sphereGeometry args={[0.16, 8, 6]} /><meshStandardMaterial color="#b99ac2" emissive="#704c7b" emissiveIntensity={0.5} /></mesh>
      </group>
      <mesh position={[0.17, 0.16, 0.105]}><sphereGeometry args={[0.024, 6, 5]} /><meshBasicMaterial color="#fff0c5" /></mesh>
      {hovered && <Billboard position={[0.05, 0.62, 0]}><Text fontSize={0.16} color="#fff0d2" outlineWidth={0.012} outlineColor="#171323" anchorX="center" anchorY="middle">Oh, hello!</Text></Billboard>}
    </group>
  )
}

function SkyBranchScene() {
  const branchGroup = useRef<THREE.Group>(null!)
  const leaves: [number, number, number][] = [
    [-2.35, 0.35, 0.16], [-1.8, 0.55, -0.1], [-0.8, 0.38, 0.12],
    [0.15, 0.72, -0.12], [1.15, 0.9, 0.14], [2.05, 1.2, -0.08],
  ]
  const branchCurve = useMemo(() => new THREE.CatmullRomCurve3([
    new THREE.Vector3(-3.4, -0.35, 0),
    new THREE.Vector3(-2.1, -0.05, 0.05),
    new THREE.Vector3(-0.8, 0.12, 0),
    new THREE.Vector3(0.8, 0.48, -0.05),
    new THREE.Vector3(2.7, 0.92, 0.08),
  ]), [])
  useFrame(({ clock }, delta) => {
    if (!branchGroup.current) return
    const t = clock.elapsedTime
    branchGroup.current.rotation.z = THREE.MathUtils.damp(branchGroup.current.rotation.z, -0.08 + Math.sin(t * 0.7) * 0.018, 3, delta)
    branchGroup.current.rotation.x = THREE.MathUtils.damp(branchGroup.current.rotation.x, 0.12 + Math.sin(t * 0.55) * 0.012, 3, delta)
  })
  return (
    <group ref={branchGroup} position={[-2.8, 16.2, 10.9]} rotation={[0.12, 0.04, -0.08]}>
      <pointLight position={[0, 1.2, 1.5]} color="#ffd7a0" intensity={3.8} distance={11} decay={2} />
      <pointLight position={[-1.5, 2.4, 2.2]} color="#9bc9ff" intensity={2.4} distance={10} decay={2} />
      <mesh castShadow><tubeGeometry args={[branchCurve, 32, 0.16, 7, false]} /><meshStandardMaterial color="#80606a" emissive="#24121b" emissiveIntensity={0.35} roughness={1} /></mesh>
      <mesh position={[-1.25, 0.48, 0]} rotation={[0, 0, 0.55]}><cylinderGeometry args={[0.055, 0.1, 1.4, 6]} /><meshStandardMaterial color="#80606a" /></mesh>
      <mesh position={[1.55, 0.82, 0.02]} rotation={[0, 0, -0.62]}><cylinderGeometry args={[0.045, 0.085, 1.15, 6]} /><meshStandardMaterial color="#80606a" /></mesh>
      {leaves.map(([x, y, z], i) => (
        <mesh key={i} position={[x, y, z]} rotation={[0.2, 0, (i % 2 ? -1 : 1) * 0.55]} scale={[0.8, 1.25, 0.65]}>
          <sphereGeometry args={[0.23, 7, 5]} /><meshStandardMaterial color={i % 2 ? "#718d70" : "#91a47a"} emissive="#263c2b" emissiveIntensity={0.32} roughness={1} />
        </mesh>
      ))}
      <SkyBird position={[-0.75, 0.35, 0.3]} phase={0.4} />
      <SkyBird position={[0.85, 0.68, -0.2]} phase={1.8} />
      <SkyBird position={[2.2, 1.35, 0.1]} flutter phase={3.2} />
    </group>
  )
}


type CurveHandle = { x: number; y: number }
type CameraCurvePoint = { time: number; progress: number; incoming: CurveHandle; outgoing: CurveHandle }
const makePoint = (time: number, progress: number): CameraCurvePoint => ({
  time, progress,
  incoming: { x: -0.28, y: 0 },
  outgoing: { x: 0.28, y: 0 },
})
const initialCameraCurve: CameraCurvePoint[] = [
  makePoint(0, 0), makePoint(.2, .2), makePoint(.32, .32),
  makePoint(.70, .32), makePoint(.88, .70), makePoint(.96, .88), makePoint(1, 1),
]
function evaluateCameraCurve(time: number, points: CameraCurvePoint[]) {
  const p = points
  const t = THREE.MathUtils.clamp(time, 0, 1)
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i], b = p[i + 1]
    if (t <= b.time) {
      const span = b.time - a.time
      const u = THREE.MathUtils.clamp((t - a.time) / Math.max(.001, span), 0, 1)
      const y1 = THREE.MathUtils.clamp(a.progress + span * a.outgoing.y, 0, 1)
      const y2 = THREE.MathUtils.clamp(b.progress + span * b.incoming.y, 0, 1)
      const v = 1 - u
      return v*v*v*a.progress + 3*v*v*u*y1 + 3*v*u*u*y2 + u*u*u*b.progress
    }
  }
  return 1
}
function Player({ onNearby, onFrameReady, playerPosition, descentProgress, cameraCurve, minZ }: { onNearby: (zone: Zone | null) => void; onFrameReady: () => void; playerPosition: React.MutableRefObject<THREE.Vector3>; descentProgress: React.MutableRefObject<number>; cameraCurve: React.MutableRefObject<CameraCurvePoint[]>; minZ: number }) {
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
  const yaw = useRef(0)
  const pitch = useRef(0.48)
  const cameraTarget = useMemo(() => new THREE.Vector3(), [])
  const desiredCamera = useMemo(() => new THREE.Vector3(), [])
  const aerialCamera = useMemo(() => new THREE.Vector3(0, 32, 24), [])
  const aerialTarget = useMemo(() => new THREE.Vector3(0, 0.5, 0), [])
  const blendedCameraTarget = useMemo(() => new THREE.Vector3(), [])
  const journeyCameraPosition = useMemo(() => new THREE.Vector3(), [])
  const journeyLookTarget = useMemo(() => new THREE.Vector3(), [])
  const takeoffCamera = useMemo(() => new THREE.Vector3(0, 26, 20), [])
  const takeoffLook = useMemo(() => new THREE.Vector3(0, 7, 5), [])
  const branchCamera = useMemo(() => new THREE.Vector3(-5.2, 19.1, 13.4), [])
  const branchLook = useMemo(() => new THREE.Vector3(-1.1, 14.2, 9.1), [])
  const cloudCamera = useMemo(() => new THREE.Vector3(0.8, 10.5, 12.2), [])
  const cloudLook = useMemo(() => new THREE.Vector3(0, 1.4, 0.5), [])
  const nearbyId = useRef<string | null>(null)
  const readyFrames = useRef(0)
  const hasReportedReady = useRef(false)

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (descentProgress.current < 0.98) return
      const key = e.key.toLowerCase()
      const code = e.code.toLowerCase()
      if (code === 'keyw' || code === 'keya' || code === 'keys' || code === 'keyd') keys.current[code.slice(3)] = true
      keys.current[key] = true
      if (key === ' ' || code === 'space') {
        e.preventDefault()
        if (!e.repeat) jumpRequested.current = true
      }
    }
    const up = (e: KeyboardEvent) => {
      keys.current[e.key.toLowerCase()] = false
      const code = e.code.toLowerCase()
      if (code.startsWith('key')) keys.current[code.slice(3)] = false
    }
    const clearInput = () => { keys.current = {}; jumpRequested.current = false }
    const resume = () => {
      clearInput()
      if (document.visibilityState === 'visible') {
        readyFrames.current = 0
        hasReportedReady.current = false
      }
    }
    const beginCameraDrag = (e: PointerEvent) => {
      if (descentProgress.current < 0.98) return
      const target = e.target as HTMLElement | null
      if (!target?.closest('.world-section') || target.closest('a,button,input,textarea,select')) return
      e.preventDefault()
    }
    const moveCamera = (e: PointerEvent) => {
      if (descentProgress.current < 0.98 || e.buttons !== 1) return
      e.preventDefault()
      yaw.current -= e.movementX * 0.005
      pitch.current = THREE.MathUtils.clamp(pitch.current + e.movementY * 0.003, 0.12, 1.05)
    }
    document.addEventListener('pointerdown', beginCameraDrag, true)
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', clearInput)
    window.addEventListener('focus', resume)
    document.addEventListener('visibilitychange', resume)
    window.addEventListener('pointermove', moveCamera)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', clearInput)
      window.removeEventListener('focus', resume)
      document.removeEventListener('visibilitychange', resume)
      document.removeEventListener('pointerdown', beginCameraDrag, true)
      window.removeEventListener('pointermove', moveCamera)
    }
  }, [])

  useFrame(({ camera, clock }, delta) => {
    if (!player.current || !visual.current) return
    // Keep movement and camera response stable after a background-tab pause.
    const frameDelta = Math.min(delta, 0.05)
    if (!hasReportedReady.current && document.visibilityState === 'visible') {
      readyFrames.current += 1
      if (readyFrames.current >= 3) {
        hasReportedReady.current = true
        onFrameReady()
      }
    }
    const k = keys.current
    const grounded = player.current.position.y <= 0.001
    if (jumpRequested.current) {
      if (grounded) verticalVelocity.current = 7.2
      jumpRequested.current = false
    }
    const wasAirborne = !grounded
    verticalVelocity.current -= 19 * frameDelta
    player.current.position.y = Math.max(0, player.current.position.y + verticalVelocity.current * frameDelta)
    if (player.current.position.y === 0 && verticalVelocity.current < 0) {
      if (wasAirborne) landingPulse.current = 1
      verticalVelocity.current = 0
    }
    const isAirborne = player.current.position.y > 0.001
    const isMoving = Boolean(k.w || k.a || k.s || k.d)
    const idleBob = !isMoving && !isAirborne ? Math.sin(clock.elapsedTime * 2.2) * 0.025 : 0
    visual.current.position.y = idleBob
    const squashTarget = landingPulse.current
    visual.current.scale.set(1 + squashTarget * 0.07, 1 - squashTarget * 0.12, 1 + squashTarget * 0.07)
    landingPulse.current = Math.max(0, landingPulse.current - frameDelta * 5.5)
    const stride = isMoving && !isAirborne ? Math.sin(clock.elapsedTime * 11) : 0
    const blend = 1 - Math.exp(-10 * frameDelta)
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
    const forward = Number(k.w) - Number(k.s)
    const sideways = Number(k.d) - Number(k.a)
    const move = new THREE.Vector3(sideways, 0, -forward)
    if (move.lengthSq() > 0) {
      move.normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw.current)
      // Apply movement directly in world space; keep it independent of animation blending.
      player.current.position.x += move.x * frameDelta * 6.5
      player.current.position.z += move.z * frameDelta * 6.5
      player.current.rotation.y = Math.atan2(move.x, move.z)
    }
    player.current.position.x = THREE.MathUtils.clamp(player.current.position.x, -13, 13)
    player.current.position.z = THREE.MathUtils.clamp(player.current.position.z, minZ, 13)
    playerPosition.current.copy(player.current.position)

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
    const descent = evaluateCameraCurve(THREE.MathUtils.clamp(descentProgress.current, 0, 1), cameraCurve.current)
    const ease = (t: number) => t * t * (3 - 2 * t)
    const segment = (from: THREE.Vector3, to: THREE.Vector3, start: number, end: number, out: THREE.Vector3) => {
      const t = ease(THREE.MathUtils.clamp((descent - start) / (end - start), 0, 1))
      return out.copy(from).lerp(to, t)
    }
    if (descent < 0.2) {
      segment(aerialCamera, takeoffCamera, 0, 0.2, journeyCameraPosition)
      segment(aerialTarget, takeoffLook, 0, 0.2, journeyLookTarget)
    } else if (descent < 0.32) {
      segment(takeoffCamera, branchCamera, 0.2, 0.32, journeyCameraPosition)
      segment(takeoffLook, branchLook, 0.2, 0.32, journeyLookTarget)
    } else if (descent < 0.70) {
      journeyCameraPosition.copy(branchCamera)
      journeyLookTarget.copy(branchLook)
    } else if (descent < 0.88) {
      segment(branchCamera, cloudCamera, 0.70, 0.88, journeyCameraPosition)
      segment(branchLook, cloudLook, 0.70, 0.88, journeyLookTarget)
    } else {
      segment(cloudCamera, desiredCamera, 0.88, 0.96, journeyCameraPosition)
      segment(cloudLook, cameraTarget, 0.88, 0.96, journeyLookTarget)
      if (descent >= 0.96) {
        journeyCameraPosition.copy(desiredCamera)
        journeyLookTarget.copy(cameraTarget)
      }
    }
    const cameraDamping = 1 - Math.exp(-12 * frameDelta)
    camera.position.lerp(journeyCameraPosition, cameraDamping)
    blendedCameraTarget.lerp(journeyLookTarget, cameraDamping)
    camera.lookAt(blendedCameraTarget)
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

function World({ onNearby, onEnter, onFrameReady, activeZoneId, descentProgress, cameraCurve, invalidateRef, projects, activeProjectId, onNearbyProject, onEnterProject }: { onNearby: (zone: Zone | null) => void; onEnter: (zone: Zone) => void; onFrameReady: () => void; activeZoneId: string | null; descentProgress: React.MutableRefObject<number>; cameraCurve: React.MutableRefObject<CameraCurvePoint[]>; invalidateRef: React.MutableRefObject<(() => void) | null>; projects: PublishedProject[]; activeProjectId: string | null; onNearbyProject: (project: PublishedProject | null) => void; onEnterProject: (project: PublishedProject) => void }) {
  const invalidate = useThree(state => state.invalidate)
  useEffect(() => { invalidateRef.current = invalidate; return () => { invalidateRef.current = null } }, [invalidate, invalidateRef])
  const playerPosition = useRef(new THREE.Vector3(0, 0, 1))
  const hallRows = Math.max(1, Math.ceil(projects.length / 2))
  const hallEndZ = Math.min(-13.2, -7.2 - (hallRows - 1) * 2.8 - 1.8)
  const playerMinZ = Math.min(-12, hallEndZ + 0.6)
  return (
    <>
      <color attach="background" args={['#090d20']} />
      <fog attach="fog" args={['#10172c', 19, 43]} />
      <ambientLight intensity={0.8} color="#9ba9df" />
      <directionalLight position={[-7, 14, 5]} intensity={2.0} color="#ffd9b0" />
      <Stars radius={75} depth={45} count={40} factor={1.2} saturation={0.05} fade speed={0} />
      <SkyBranchScene />
      <mesh position={[0, -0.65, 0]} receiveShadow><cylinderGeometry args={[17, 13, 2, 9, 1]} /><meshStandardMaterial color="#29394a" roughness={1} flatShading /></mesh>
      <mesh position={[0, 0.38, 0]} receiveShadow><cylinderGeometry args={[15.5, 16.5, 0.25, 9]} /><meshStandardMaterial color="#53634f" roughness={1} flatShading /></mesh>
      <mesh position={[0, 0.52, 0]} receiveShadow><cylinderGeometry args={[4.4, 4.8, 0.18, 8]} /><meshStandardMaterial color="#5a5360" roughness={0.95} /></mesh>
      <mesh position={[0, 0.66, 0]} castShadow><boxGeometry args={[1.8, 0.18, 1.8]} /><meshStandardMaterial color="#b18b67" /></mesh>
      <mesh position={[0, 1.45, 0]} castShadow><coneGeometry args={[0.8, 1.5, 6]} /><meshStandardMaterial color="#596b77" flatShading /></mesh>
      <pointLight position={[0, 3, 0]} color="#f6bd80" intensity={4} distance={12} />
      {Array.from({ length: 14 }, (_, i) => {
        const angle = (i / 14) * Math.PI * 2
        const radius = 12 + (i % 3) * 0.7
        const x = Math.cos(angle) * radius
        const z = Math.sin(angle) * radius
        if (Math.abs(x) < 6.2 && z < -3) return null
        return <Tree key={i} position={[x, 0.45, z]} scale={0.75 + (i % 4) * 0.12} />
      })}
      <ProjectHall projects={projects} playerPosition={playerPosition} activeProjectId={activeProjectId} onNearbyProject={onNearbyProject} onEnterProject={onEnterProject} />
      {zones.map((zone) => <Portal key={zone.id} zone={zone} active={activeZoneId === zone.id} playerPosition={playerPosition} onEnter={onEnter} />)}
      <Player onNearby={onNearby} onFrameReady={onFrameReady} playerPosition={playerPosition} descentProgress={descentProgress} cameraCurve={cameraCurve} minZ={playerMinZ} />
    </>
  )
}


function Reveal({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  const element = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const node = element.current
    if (!node) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const context = gsap.context(() => {
      gsap.fromTo(node,
        { autoAlpha: 0, y: 42 },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.9,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: node,
            start: 'top 88%',
            toggleActions: 'play reverse play reverse',
          },
        },
      )
    }, node)

    return () => context.revert()
  }, [])
  return <div ref={element} className={`reveal ${className}`}>{children}</div>
}

function App() {
  const { projects } = usePublishedProjects()
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null)
  const [selectedSceneId, setSelectedSceneId] = useState<string | null>(null)
  const [pendingProjectEntryId, setPendingProjectEntryId] = useState<string | null>(null)
  const [projectToConfirm, setProjectToConfirm] = useState<PublishedProject | null>(null)
  const [zoneToConfirm, setZoneToConfirm] = useState<Zone | null>(null)
  const { scenes, status: scenesStatus, error: scenesError, loadedProjectId } = usePublishedProjectScenes(selectedProjectId)
  const selectedProject = projects.find((project) => project.id === selectedProjectId) ?? null
  const selectedScene = scenes.find((scene) => scene.id === selectedSceneId) ?? null
  const selectedSceneModel = selectedScene?.assets.find((asset) => asset.asset_type === 'model') ?? null
  const [nearby, setNearby] = useState<Zone | null>(null)
  const [nearbyProject, setNearbyProject] = useState<PublishedProject | null>(null)
  const [selected, setSelected] = useState<Zone | null>(null)
  const [openedSkill, setOpenedSkill] = useState<string | null>(null)
  const [closingSkill, setClosingSkill] = useState<string | null>(null)
  const [shakingSkill, setShakingSkill] = useState<string | null>(null)
  const closeSkillTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const closeSkillBrief = useCallback(() => {
    if (!openedSkill) return
    const skillId = openedSkill
    setClosingSkill(skillId)
    if (closeSkillTimer.current) clearTimeout(closeSkillTimer.current)
    closeSkillTimer.current = window.setTimeout(() => {
      setOpenedSkill((current) => current === skillId ? null : current)
      setClosingSkill((current) => current === skillId ? null : current)
      closeSkillTimer.current = null
    }, 650)
  }, [openedSkill])
  const closeZoneConfirmation = useCallback(() => setZoneToConfirm(null), [])
  const closeProjectConfirmation = useCallback(() => setProjectToConfirm(null), [])
  const closeZoneDetails = useCallback(() => {
    setSelected(null)
    setSelectedProjectId(null)
    setSelectedSceneId(null)
    setPendingProjectEntryId(null)
  }, [])
  const closeProjectDetails = useCallback(() => {
    setSelectedProjectId(null)
    setSelectedSceneId(null)
    setPendingProjectEntryId(null)
  }, [])
  const skillDialogRef = useDialogFocus(Boolean(openedSkill), closeSkillBrief)
  const zoneConfirmationRef = useDialogFocus(Boolean(zoneToConfirm), closeZoneConfirmation)
  const projectConfirmationRef = useDialogFocus(Boolean(projectToConfirm), closeProjectConfirmation)
  const zoneDetailsRef = useDialogFocus(Boolean(selected), closeZoneDetails)
  const projectDetailsRef = useDialogFocus(Boolean(!selected && selectedProjectId && selectedProject), closeProjectDetails)
  const [activeSkill, setActiveSkill] = useState('3d')
  const [isLoading, setIsLoading] = useState(true)
  const [worldBooted, setWorldBooted] = useState(false)
  const [isPageVisible, setIsPageVisible] = useState(() => document.visibilityState === 'visible')
  const [isReducedMotion, setIsReducedMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [isDescentActive, setIsDescentActive] = useState(false)
  const [isWorldSectionVisible, setIsWorldSectionVisible] = useState(() => !('IntersectionObserver' in window))
  const worldActive = isPageVisible && (isReducedMotion || isDescentActive || isWorldSectionVisible)
  const invalidateWorld = useRef<(() => void) | null>(null)
  const loadingStartedAt = useRef<number | null>(null)
  const loadingTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const motionRoot = useRef<HTMLElement>(null)
  const worldSectionRef = useRef<HTMLElement>(null)
  const descentProgress = useRef(0)
  const cameraCurve = useRef<CameraCurvePoint[]>(initialCameraCurve)

  const openProjectEntry = useCallback((project: PublishedProject) => {
    setSelected(null)
    setSelectedSceneId(null)
    setProjectToConfirm(project)
  }, [])

  const confirmProjectEntry = useCallback(() => {
    if (!projectToConfirm) return
    setSelectedProjectId(projectToConfirm.id)
    setPendingProjectEntryId(projectToConfirm.id)
    setProjectToConfirm(null)
  }, [projectToConfirm])

  const finishLoadingWhenReady = () => {
    setWorldBooted(true)
    const elapsed = loadingStartedAt.current === null ? 0 : performance.now() - loadingStartedAt.current
    const minimumLoadingMs = 650
    const remaining = Math.max(0, minimumLoadingMs - elapsed)
    if (loadingTimer.current) clearTimeout(loadingTimer.current)
    loadingTimer.current = setTimeout(() => setIsLoading(false), remaining)
  }

  useEffect(() => {
    loadingStartedAt.current = performance.now()
    const handleVisibility = () => {
      const visible = document.visibilityState === 'visible'
      setIsPageVisible(visible)
      if (visible) window.requestAnimationFrame(() => invalidateWorld.current?.())
    }
    document.addEventListener('visibilitychange', handleVisibility)
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility)
      if (loadingTimer.current) clearTimeout(loadingTimer.current)
    }
  }, [])

  useEffect(() => {
    const section = worldSectionRef.current
    if (!section) return
    if (!('IntersectionObserver' in window)) return
    const observer = new IntersectionObserver((entries) => {
      setIsWorldSectionVisible(entries.some((entry) => entry.isIntersecting))
    }, { threshold: 0.01 })
    observer.observe(section)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const handlePreferenceChange = () => {
      setIsReducedMotion(preference.matches)
      if (preference.matches) {
        descentProgress.current = 1
        setIsDescentActive(false)
        const layer = document.querySelector<HTMLElement>('.world-canvas-layer')
        if (layer) {
          layer.style.opacity = '1'
          layer.style.visibility = 'visible'
          layer.style.pointerEvents = 'auto'
        }
      } else {
        ScrollTrigger.refresh()
      }
    }
    preference.addEventListener('change', handlePreferenceChange)
    return () => preference.removeEventListener('change', handlePreferenceChange)
  }, [])

  useEffect(() => {
    const root = motionRoot.current
    if (!root) return

    const media = gsap.matchMedia()
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      descentProgress.current = 1
      const layer = document.querySelector<HTMLElement>('.world-canvas-layer')
      if (layer) { layer.style.opacity = '1'; layer.style.visibility = 'visible'; layer.style.pointerEvents = 'auto' }
    }
    media.add('(prefers-reduced-motion: no-preference)', () => {
      const context = gsap.context(() => {
        const intro = gsap.timeline({ defaults: { ease: 'power3.out' } })
        intro
          .from('.resume-hero .resume-kicker', { autoAlpha: 0, y: 18, duration: 0.65 })
          .from('.hero-pretitle', { autoAlpha: 0, y: 18, duration: 0.65 }, '-=0.35')
          .from('.hero-copy h1', { autoAlpha: 0, y: 58, duration: 1 }, '-=0.3')
          .from('.hero-description', { autoAlpha: 0, y: 22, duration: 0.7 }, '-=0.5')
          .from('.hero-actions', { autoAlpha: 0, y: 18, duration: 0.65 }, '-=0.45')
          .from('.hero-side-note, .hero-index', { autoAlpha: 0, duration: 0.7 }, '-=0.3')

        gsap.to('.hero-orbit.orbit-one', {
          y: -100,
          rotation: 12,
          ease: 'none',
          scrollTrigger: { trigger: '.resume-hero', start: 'top top', end: 'bottom top', scrub: 1 },
        })
        gsap.to('.hero-orbit.orbit-two', {
          y: 75,
          rotation: -18,
          ease: 'none',
          scrollTrigger: { trigger: '.resume-hero', start: 'top top', end: 'bottom top', scrub: 1 },
        })
        gsap.to('.hero-copy', {
          y: 90,
          autoAlpha: 0,
          ease: 'none',
          scrollTrigger: { trigger: '.resume-hero', start: 'top top', end: 'bottom 20%', scrub: 1 },
        })
        const descent = gsap.timeline({
          scrollTrigger: {
            id: 'cinematic-descent',
            trigger: '.descent-section',
            start: 'top top',
            end: '+=300%',
            scrub: true,
            pin: true,
            anticipatePin: 1,
            onUpdate: (self) => {
              descentProgress.current = self.progress
              setIsDescentActive(self.isActive)
              invalidateWorld.current?.()
              const layer = document.querySelector<HTMLElement>('.world-canvas-layer')
              if (layer) layer.style.pointerEvents = self.progress >= 0.22 ? 'auto' : 'none'
            },
            onEnter: () => setIsDescentActive(true),
            onEnterBack: () => setIsDescentActive(true),
            onLeave: () => setIsDescentActive(false),
            onLeaveBack: () => setIsDescentActive(false),
            onRefresh: (self) => {
              descentProgress.current = self.progress
              setIsDescentActive(self.isActive)
              const layer = document.querySelector<HTMLElement>('.world-canvas-layer')
              if (layer) layer.style.pointerEvents = self.progress >= 0.98 ? 'auto' : 'none'
            },
          },
        })
        descent
          .fromTo('.world-canvas-layer', { autoAlpha: 0 }, { autoAlpha: 1, ease: 'none', duration: 0.12 }, 0.24)
          .to('.descent-section', { '--descent-cover': 0, ease: 'none', duration: 0.14 }, 0.18)
          .to('.descent-copy', { yPercent: -35, autoAlpha: 0, ease: 'none', duration: 0.24 }, 0)
          .fromTo('.descent-stars', { yPercent: 20, opacity: 0.15 }, { yPercent: -35, opacity: 0.8, ease: 'none', duration: 1 }, 0)
          .fromTo('.cloud-back', { yPercent: 38, scale: 1.08 }, { yPercent: -58, scale: 1.42, ease: 'none', duration: 0.9 }, 0.02)
          .fromTo('.cloud-mid', { yPercent: 62, scale: 0.92 }, { yPercent: -82, scale: 1.48, ease: 'none', duration: 0.88 }, 0.08)
          .fromTo('.cloud-front', { yPercent: 92, scale: 0.82 }, { yPercent: -112, scale: 1.58, ease: 'none', duration: 0.86 }, 0.12)
          .to('.descent-section', { backgroundColor: '#0A1020', ease: 'none', duration: 0.35 }, 0.55)
          // Keep the bird encounter clear, then bring the cloud layers back for the fast dive.
          .to('.cloud-bank', { keyframes: [
            { autoAlpha: 0.9, duration: 0.2 },
            { autoAlpha: 0.48, duration: 0.1 },
            { autoAlpha: 0, duration: 0.08 },
            { autoAlpha: 0, duration: 0.32 },
            { autoAlpha: 0.32, duration: 0.12 },
            { autoAlpha: 0.58, duration: 0.18 },
          ], ease: 'none', duration: 1 }, 0)
        gsap.to('.scroll-progress', {
          scaleX: 1,
          ease: 'none',
          scrollTrigger: { trigger: document.documentElement, start: 'top top', end: 'bottom bottom', scrub: true },
        })
      }, root)

      return () => context.revert()
    })

    return () => media.revert()
  }, [])

  useEffect(() => {
    if (!pendingProjectEntryId || pendingProjectEntryId !== selectedProjectId) return
    if (loadedProjectId !== pendingProjectEntryId) return
    if (scenesStatus === 'ready') {
      const projectScenes = scenes.filter((scene) => scene.project_id === pendingProjectEntryId)
      const entryScene = projectScenes.find((scene) =>
        scene.is_entry_scene && scene.assets.some((asset) => asset.asset_type === 'model'),
      ) ?? projectScenes.find((scene) => scene.assets.some((asset) => asset.asset_type === 'model'))
      if (entryScene) {
        setSelectedSceneId(entryScene.id)
        setPendingProjectEntryId(null)
        return
      }
    }
    if (scenesStatus === 'ready' || scenesStatus === 'error' || scenesStatus === 'unconfigured') setPendingProjectEntryId(null)
  }, [pendingProjectEntryId, selectedProjectId, loadedProjectId, scenesStatus, scenes])

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return
      if (event.key.toLowerCase() === 'e' && nearbyProject && !selected && !selectedProjectId && !projectToConfirm && !zoneToConfirm) openProjectEntry(nearbyProject)
      else if (event.key.toLowerCase() === 'e' && nearby && !selected && !selectedProjectId && !projectToConfirm && !zoneToConfirm) setZoneToConfirm(nearby)
      if (event.key === 'Escape') {
        setSelected(null)
        setSelectedProjectId(null)
        setSelectedSceneId(null)
        setPendingProjectEntryId(null)
        setProjectToConfirm(null)
        setZoneToConfirm(null)
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [nearby, nearbyProject, selected, selectedProjectId, projectToConfirm, zoneToConfirm, openProjectEntry])

  return (
    <main ref={motionRoot} className="portfolio-shell">
      <div className="scroll-progress" aria-hidden="true" />
      <div className="world-canvas-layer">
        <Canvas frameloop={!worldBooted || worldActive ? 'always' : 'demand'} camera={{ position: [0, 32, 24], fov: 55 }} dpr={0.55} gl={{ antialias: false, powerPreference: "low-power" }}>
          <World onNearby={setNearby} onEnter={setZoneToConfirm} onFrameReady={finishLoadingWhenReady} activeZoneId={nearby?.id ?? null} descentProgress={descentProgress} cameraCurve={cameraCurve} invalidateRef={invalidateWorld} projects={projects} activeProjectId={nearbyProject?.id ?? null} onNearbyProject={setNearbyProject} onEnterProject={openProjectEntry} />
        </Canvas>
      </div>
      <section className="resume-experience" id="top">
        <nav className="resume-nav">
          <a className="resume-brand" href="#top"><span>✦</span> CREATIVE PORTFOLIO</a>
          <div className="resume-nav-links"><a href="#about">ABOUT</a><a href="#skills">SKILLS</a><a href="#world">MY WORK <UseAnimations animation={arrowDownRight} size={15} className="animated-ui-icon" /></a></div>
        </nav>
        <section className="resume-hero">
          <div className="hero-grain" /><div className="hero-orbit orbit-one" /><div className="hero-orbit orbit-two" />
          <div className="hero-copy">
            <span className="resume-kicker"><i /> 3D ART · VFX · MOTION</span>
            <p className="hero-pretitle">A CREATIVE JOURNEY IN PROGRESS</p>
            <h1>Making ideas<br/>feel <em>alive.</em></h1>
            <p className="hero-description">I'm developing my craft across 3D creation, visual effects and video editing — bringing imagination into visual experiences.</p>
            <div className="hero-actions"><a className="primary-link" href="#about">EXPLORE MY JOURNEY</a></div>
          </div>
          <div className="hero-side-note"><span>PORTFOLIO / 2026</span><span>SCROLL TO EXPLORE</span><i>↓</i></div><div className="hero-index">01 <span>—</span> 04</div>
        </section>
        <section className="resume-section about-section" id="about">
          <Reveal className="section-label"><span>01 / ABOUT</span><i>WHO I AM</i></Reveal>
          <div className="about-grid"><Reveal><h2>Curious by nature.<br/><em>Creative by practice.</em></h2></Reveal><Reveal className="about-copy"><p>I'm an aspiring VFX artist interested in the worlds of film and games. I enjoy learning how visual ideas are built — from modelling and lighting a 3D scene to shaping a story through editing.</p><p>This portfolio brings together the skills I'm developing, experiments I'm making and tools I'm building along the way.</p></Reveal></div>
          <div className="about-bottom"><span>BASED IN INDIA</span><span>ALWAYS LEARNING <b>✳</b></span></div>
        </section>
        <section className="resume-section skills-section" id="skills">
          <Reveal className="section-label"><span>02 / CREATIVE TOOLKIT</span><i>WHAT I WORK WITH</i></Reveal>
          <Reveal><h2>Tools are only the beginning.<br/><em>It's what you create with them.</em></h2></Reveal>
          <div className="continuous-tabs" role="tablist" aria-label="Creative skill categories" style={{ '--active-tab-index': skillTabs.findIndex((tab) => tab.id === activeSkill) } as React.CSSProperties}>
            <span className="continuous-tabs-indicator" aria-hidden="true" />
            {skillTabs.map((tab, index) => (
              <button
                key={tab.id}
                id={`skill-tab-${tab.id}`}
                className="continuous-tab ripple-target"
                type="button"
                onPointerDown={triggerRipple}
                role="tab"
                aria-selected={activeSkill === tab.id}
                aria-controls="skill-panel"
                tabIndex={activeSkill === tab.id ? 0 : -1}
                onClick={() => {
                  setActiveSkill(tab.id)
                  setOpenedSkill(null)
                  setClosingSkill(null)
                  setShakingSkill(null)
                }}
                onKeyDown={(event) => {
                  if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft' && event.key !== 'Home' && event.key !== 'End') return
                  event.preventDefault()
                  const nextIndex = event.key === 'Home' ? 0 : event.key === 'End' ? skillTabs.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : -1) + skillTabs.length) % skillTabs.length
                  const nextTab = skillTabs[nextIndex]
                  setActiveSkill(nextTab.id)
                  setOpenedSkill(null)
                  setClosingSkill(null)
                  setShakingSkill(null)
                  document.getElementById(`skill-tab-${nextTab.id}`)?.focus()
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <div className="skill-grid skill-grid-single" id="skill-panel" role="tabpanel" aria-labelledby={`skill-tab-${activeSkill}`}>
            {[
              { id: '3d', number: '01', symbol: '◈', title: '3D CREATION', tools: 'Blender', summary: 'Modelling · Materials · Lighting · Scene building', brief: 'Building objects and environments in Blender, then bringing them to life through materials, lighting and atmosphere.', focus: 'MODELLING  /  MATERIALS  /  LIGHTING' },
              { id: 'editing', number: '02', symbol: '✳', title: 'VIDEO EDITING', tools: 'CapCut · DaVinci Resolve (learning)', summary: 'Keyframing · Visual storytelling · Editing', brief: 'Shaping visuals into a story through timing, keyframes and transitions, while developing stronger pacing and sound design.', focus: 'PACING  /  KEYFRAMES  /  SOUND' },
              { id: 'creative-tech', number: '03', symbol: '⌘', title: 'CREATIVE TECHNOLOGY', tools: 'Blender AI Assistant · Resolve Companion', summary: 'AI-assisted workflows · Creative tool concepts', brief: 'Exploring ways to connect AI with creative software through assistant and companion tool concepts.', focus: 'AI WORKFLOWS  /  TOOL BUILDING' },
            ].filter((skill) => skill.id === activeSkill).map((skill) => (
              <Reveal key={skill.id} className="skill-card-reveal">
                <div className={`skill-card skill-relic ${shakingSkill === skill.id ? 'is-shaking' : ''} ${openedSkill === skill.id ? 'is-awakened' : ''} ${closingSkill === skill.id ? 'is-sealing' : ''}`}>
                <button
                  className="skill-card-trigger"
                  type="button"
                  aria-label={`Double-click to reveal ${skill.title} details`}
                  onPointerMove={(event) => {
                    if (event.pointerType !== 'mouse') return
                    const card = event.currentTarget.closest('.skill-relic') as HTMLElement | null
                    if (!card) return
                    // Read pointer coordinates in the button's local box. getBoundingClientRect()
                    // is an axis-aligned box after the card's 3D tilt, so it misplaces the tracer.
                    const width = event.currentTarget.offsetWidth
                    const height = event.currentTarget.offsetHeight
                    if (!width || !height) return
                    const localX = Math.max(0, Math.min(width, event.nativeEvent.offsetX))
                    const localY = Math.max(0, Math.min(height, event.nativeEvent.offsetY))
                    const x = localX / width
                    const y = localY / height
                    card.style.setProperty('--tilt-x', `${(0.5 - y) * 32}deg`)
                    card.style.setProperty('--tilt-y', `${(x - 0.5) * 32}deg`)
                    card.style.setProperty('--glare-x', `${x * 100}%`)
                    card.style.setProperty('--glare-y', `${y * 100}%`)

                    // Project the pointer ray onto the actual rectangular card perimeter.
                    const dx = localX - width / 2
                    const dy = localY - height / 2
                    const hitX = Math.abs(dx) > 0.001 ? (width / 2) / Math.abs(dx) : Number.POSITIVE_INFINITY
                    const hitY = Math.abs(dy) > 0.001 ? (height / 2) / Math.abs(dy) : Number.POSITIVE_INFINITY
                    const rayScale = Math.min(hitX, hitY)
                    let perimeterX = width / 2 + dx * rayScale
                    let perimeterY = height / 2 + dy * rayScale
                    const verticalEdge = hitX < hitY
                    const inset = 1.5
                    if (verticalEdge) perimeterX = dx > 0 ? width - inset : inset
                    else perimeterY = dy > 0 ? height - inset : inset

                    card.style.setProperty('--tracer-x', `${(perimeterX / width) * 100}%`)
                    card.style.setProperty('--tracer-y', `${(perimeterY / height) * 100}%`)
                    // Change the streak's dimensions instead of rotating it around its centre.
                    card.style.setProperty('--tracer-width', verticalEdge ? '2px' : '76px')
                    card.style.setProperty('--tracer-height', verticalEdge ? '76px' : '2px')
                    card.style.setProperty('--tracer-flow', verticalEdge ? '180deg' : '90deg')
                  }}
                  onPointerLeave={(event) => {
                    const card = event.currentTarget.closest('.skill-relic') as HTMLElement | null
                    if (!card) return
                    card.style.setProperty('--tilt-x', '0deg')
                    card.style.setProperty('--tilt-y', '0deg')
                    card.style.setProperty('--glare-x', '50%')
                    card.style.setProperty('--glare-y', '50%')
                  }}
                  onClick={() => {
                    setShakingSkill(skill.id)
                    window.setTimeout(() => setShakingSkill((current) => current === skill.id ? null : current), 420)
                    setClosingSkill(null)
                    setOpenedSkill(skill.id)
                  }}
                >
                  <span className="skill-number">{skill.number}</span>
                  <div className="skill-symbol">{skill.symbol}</div>
                  <h3>{skill.title}</h3>
                  <p>{skill.tools}</p>
                  <small>{skill.summary}</small>
                  <span className="skill-open-hint">CLICK TO OPEN SKILL BRIEFING</span>
                </button>
                <div className="skill-hover-tracer" aria-hidden="true" />
                <div className="skill-crack" aria-hidden="true" />
                <div className="skill-energy" aria-hidden="true"><i /><i /><i /><i /><i /><i /></div>
                {openedSkill === skill.id && (
                  <>
                    <div className="skill-awakening" aria-hidden="true"><i /><i /><i /><i /><i /><i /><i /><i /></div>
                    <div ref={skillDialogRef} className="skill-brief" role="dialog" aria-modal="true" aria-label={`${skill.title} skill briefing`} tabIndex={-1}>
                    <button className="skill-brief-close" type="button" onClick={closeSkillBrief} aria-label="Close skill briefing">×</button>
                    <span className="skill-brief-kicker">✦ SEALED KNOWLEDGE UNLOCKED</span>
                    <div className="skill-brief-symbol">{skill.symbol}</div>
                    <h3>{skill.title}</h3>
                    <p>{skill.brief}</p>
                    <span className="skill-brief-focus">{skill.focus}</span>
                    </div>
                  </>
                )}
                </div>
              </Reveal>
            ))}
          </div>
        </section>
        <section className="resume-section journey-section" id="journey">
          <Reveal className="section-label"><span>03 / THE JOURNEY</span><i>LEARNING IN PUBLIC</i></Reveal>
          <div className="journey-heading"><Reveal><h2>Building skills<br/>one experiment at a time.</h2></Reveal><Reveal><p>My focus is on practical projects: learning a technique, applying it, reviewing the result and improving the next iteration.</p></Reveal></div>
          <div className="journey-list">
            <Reveal className="journey-item"><span>01</span><div><h3>3D & ENVIRONMENT ART</h3><p>Learning Blender through hands-on scenes, props, materials and lighting.</p></div><small>IN PROGRESS</small></Reveal>
            <Reveal className="journey-item"><span>02</span><div><h3>VISUAL EFFECTS</h3><p>Developing the foundations for film and game VFX, including procedural thinking and simulations.</p></div><small>IN PROGRESS</small></Reveal>
            <Reveal className="journey-item"><span>03</span><div><h3>EDITING & MOTION</h3><p>Building on editing experience while improving pacing, sound design and motion workflows.</p></div><small>IN PROGRESS</small></Reveal>
          </div>
        </section>
        <section className="descent-section" aria-label="Transition to 3D portfolio">
          <div className="descent-clouds" aria-hidden="true">
            <div className="cloud-bank cloud-back" />
            <div className="cloud-bank cloud-mid" />
            <div className="cloud-bank cloud-front" />
          </div>
          <div className="descent-stars" />
          <div className="descent-copy">
            <Reveal><span className="resume-kicker"><i /> 04 / THE PORTFOLIO</span><h2>Words can only tell<br/>you <em>so much.</em></h2><p>Now, step into the world where the work lives.</p><div className="descent-link descent-scroll-prompt">SCROLL TO DESCEND <span>↓</span></div></Reveal>
            <div className="descent-coordinate">THE NEXT CHAPTER <span>↓</span></div>
          </div>
        </section>
      </section>
      <section ref={worldSectionRef} className="world-section" id="world">
        <div className="world-section-label"><span>THE INTERACTIVE PORTFOLIO</span><a href="#top">↑ BACK TO RESUME</a></div>
      <div className={`loading-screen${isLoading ? ' is-visible' : ''}`} aria-live="polite" aria-hidden={!isLoading}>
        <div className="loading-content">
          <div className="loading-sigil">✦</div>
          <span className="eyebrow">THE REALM OF CREATION</span>
          <strong>{isLoading ? 'RESTORING THE REALM' : 'THE WORLD IS READY'}</strong>
          <div className="loading-track"><i /></div>
          <small>Gathering the light…</small>
        </div>
      </div>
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
      {nearbyProject && !selected && !selectedProjectId && <div className="interaction-hint"><span className="key-large">E</span><div><strong>{nearbyProject.title}</strong><small>Enter project</small></div></div>}
      {!nearbyProject && nearby && !selected && !selectedProjectId && <div className="interaction-hint"><span className="key-large">E</span><div><strong>{nearby.title}</strong><small>Enter this realm</small></div></div>}
      {zoneToConfirm && <div ref={zoneConfirmationRef} className="zone-modal entry-confirm-modal" role="dialog" aria-modal="true" aria-label={`Confirm entry to ${zoneToConfirm.title}`} tabIndex={-1}>
        <span className="eyebrow" style={{ color: zoneToConfirm.color }}>REALM GATEWAY</span>
        <h2>Enter {zoneToConfirm.title}?</h2>
        <p>{zoneToConfirm.detail}</p>
        <p className="entry-confirm-note">You are about to leave the island hub and enter another realm.</p>
        <div className="entry-confirm-actions">
          <button className="entry-cancel-button" type="button" onClick={() => setZoneToConfirm(null)}>CANCEL</button>
          <button className="return-button" type="button" onClick={() => { setSelected(zoneToConfirm); setZoneToConfirm(null) }}>ENTER REALM</button>
        </div>
      </div>}
      {projectToConfirm && <div ref={projectConfirmationRef} className="zone-modal entry-confirm-modal" role="dialog" aria-modal="true" aria-label={`Confirm entry to ${projectToConfirm.title}`} tabIndex={-1}>
        <span className="eyebrow">PROJECT GATEWAY</span>
        <h2>Enter {projectToConfirm.title}?</h2>
        {projectToConfirm.subtitle && <p className="project-entry-subtitle">{projectToConfirm.subtitle}</p>}
        <p>{projectToConfirm.summary || 'You are about to open this project scene.'}</p>
        <p className="entry-confirm-note">The project scene will load only after you confirm.</p>
        <div className="entry-confirm-actions">
          <button className="entry-cancel-button" type="button" onClick={() => setProjectToConfirm(null)}>CANCEL</button>
          <button className="return-button" type="button" onClick={confirmProjectEntry}>ENTER PROJECT</button>
        </div>
      </div>}
      {selected && <div ref={zoneDetailsRef} className="zone-modal" role="dialog" aria-modal="true" aria-label={`${selected.title} realm details`} tabIndex={-1}>
        <button className="close-button" onClick={() => { setSelected(null); setSelectedProjectId(null); setSelectedSceneId(null); setPendingProjectEntryId(null) }} aria-label="Close">×</button>
        <span className="eyebrow" style={{ color: selected.color }}>REALM DISCOVERED</span>
        <h2>{selected.title}</h2><p>{selected.detail}</p>
        <div className="published-projects">
          <div className="published-projects-heading">PROJECT EXHIBITION</div>
          <p className="projects-message">Published work is displayed as physical entrances in the stone hallway beyond the central monument. Each door leads to a project.</p>
        </div>
        <button className="return-button ripple-target" onPointerDown={triggerRipple} onClick={() => { setSelected(null); setSelectedProjectId(null); setSelectedSceneId(null); setPendingProjectEntryId(null) }}>RETURN TO THE ISLAND</button>
      </div>}
      {!selected && selectedProjectId && selectedProject && (
        <div ref={projectDetailsRef} className="zone-modal project-entry-modal" role="dialog" aria-modal="true" aria-label={`${selectedProject.title} project entry`} tabIndex={-1}>
          <button className="close-button" onClick={() => { setSelectedProjectId(null); setSelectedSceneId(null); setPendingProjectEntryId(null) }} aria-label="Close">×</button>
          <span className="eyebrow">PROJECT DISCOVERED</span>
          <h2>{selectedProject.title}</h2>
          {selectedProject.subtitle && <p className="project-entry-subtitle">{selectedProject.subtitle}</p>}
          {selectedProject.summary && <p>{selectedProject.summary}</p>}
          <div className="published-projects" aria-live="polite">
            <div className="published-projects-heading">AVAILABLE SCENES <span>{scenesStatus === 'ready' ? scenes.length : '—'}</span></div>
            {loadedProjectId !== selectedProjectId && <p className="projects-message">Unlocking the project…</p>}
            {loadedProjectId === selectedProjectId && scenesStatus === 'loading' && <p className="projects-message">Unlocking the project…</p>}
            {loadedProjectId === selectedProjectId && scenesStatus === 'unconfigured' && <p className="projects-message">The project database is not configured.</p>}
            {loadedProjectId === selectedProjectId && scenesStatus === 'error' && <p className="projects-message">Scenes could not be loaded. <span>{scenesError}</span></p>}
            {loadedProjectId === selectedProjectId && scenesStatus === 'ready' && scenes.length === 0 && <p className="projects-message">No published scenes are available for this project yet.</p>}
            {loadedProjectId === selectedProjectId && scenesStatus === 'ready' && scenes.length > 0 && (
              <div className="published-project-list">
                {scenes.map((scene) => (
                  <article className="published-project-item" key={scene.id}>
                    <div className="published-project-copy">
                      <h3>{scene.title}</h3>
                      <span>{scene.scene_kind}{scene.is_entry_scene ? ' · ENTRY SCENE' : ''}</span>
                    </div>
                    {scene.assets.some((asset) => asset.asset_type === 'model') ? (
                      <button type="button" className="return-button" onClick={() => setSelectedSceneId(scene.id)}>
                        {scene.is_entry_scene ? 'ENTER PROJECT' : 'OPEN SCENE'}
                      </button>
                    ) : <small>NO MODEL</small>}
                  </article>
                ))}
              </div>
            )}
          </div>
          <button className="return-button" onClick={() => { setSelectedProjectId(null); setSelectedSceneId(null); setPendingProjectEntryId(null) }}>RETURN TO HALL</button>
        </div>
      )}
      {selectedScene && selectedSceneModel && (
        <SceneModelViewer
          title={selectedScene.title}
          url={selectedSceneModel.url}
          onClose={() => { setSelectedSceneId(null); setSelectedProjectId(null); setPendingProjectEntryId(null) }}
        />
      )}
      <footer><span>✦ &nbsp; A PERSONAL CREATIVE UNIVERSE</span><span>PROTOTYPE 01 — THE HUB ISLAND</span></footer>
    </section>
    </main>
  )
}

export default App
