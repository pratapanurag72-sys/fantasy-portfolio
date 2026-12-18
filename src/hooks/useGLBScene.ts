import { useEffect, useState } from 'react'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

export type GLBSceneStatus = 'idle' | 'loading' | 'ready' | 'error'

export type GLBSceneState = {
  scene: THREE.Group | null
  animations: THREE.AnimationClip[]
  status: GLBSceneStatus
  progress: number | null
  error: string | null
}

/**
 * Dispose resources owned by a GLTF scene.
 * This loader does not use Three.js global caches, so the loaded resources
 * belong to this scene instance and can be released when it is no longer used.
 */
function disposeGLBScene(root: THREE.Object3D) {
  const geometries = new Set<THREE.BufferGeometry>()
  const materials = new Set<THREE.Material>()
  const textures = new Set<THREE.Texture>()

  root.traverse((object) => {
    const mesh = object as THREE.Mesh
    if (!mesh.isMesh) return

    if (mesh.geometry) geometries.add(mesh.geometry)

    const meshMaterials = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
    for (const material of meshMaterials) {
      if (!material) continue
      materials.add(material)

      for (const value of Object.values(material)) {
        if (value instanceof THREE.Texture) textures.add(value)
      }

      const shaderMaterial = material as THREE.ShaderMaterial
      if (shaderMaterial.uniforms) {
        for (const uniform of Object.values(shaderMaterial.uniforms)) {
          const value = uniform?.value
          if (value instanceof THREE.Texture) textures.add(value)
          if (Array.isArray(value)) {
            for (const item of value) {
              if (item instanceof THREE.Texture) textures.add(item)
            }
          }
        }
      }
    }

    const skinnedMesh = object as THREE.SkinnedMesh
    if (skinnedMesh.isSkinnedMesh && skinnedMesh.skeleton.boneTexture) {
      textures.add(skinnedMesh.skeleton.boneTexture)
    }
  })

  geometries.forEach((geometry) => geometry.dispose())
  materials.forEach((material) => material.dispose())
  textures.forEach((texture) => texture.dispose())
}

const emptyState: GLBSceneState = {
  scene: null,
  animations: [],
  status: 'idle',
  progress: null,
  error: null,
}

/**
 * Load a GLB from a URL without using a global model cache.
 * Progress is a percentage when the server reports a content length,
 * otherwise it remains null until loading completes.
 */
export function useGLBScene(url: string | null): GLBSceneState {
  const [state, setState] = useState<GLBSceneState>(emptyState)

  useEffect(() => {
    let cancelled = false
    let loadedScene: THREE.Group | null = null

    if (!url) {
      setState(emptyState)
      return () => {
        cancelled = true
      }
    }

    setState({
      scene: null,
      animations: [],
      status: 'loading',
      progress: 0,
      error: null,
    })

    const loader = new GLTFLoader()

    loader.load(
      url,
      (gltf) => {
        if (cancelled) {
          disposeGLBScene(gltf.scene)
          return
        }

        loadedScene = gltf.scene
        setState({
          scene: gltf.scene,
          animations: gltf.animations,
          status: 'ready',
          progress: 100,
          error: null,
        })
      },
      (event) => {
        if (cancelled) return

        const hasKnownLength = event.lengthComputable && event.total > 0
        const progress = hasKnownLength
          ? Math.min(99, Math.round((event.loaded / event.total) * 100))
          : null

        setState((current) => ({
          ...current,
          progress,
        }))
      },
      (reason: unknown) => {
        if (cancelled) return

        setState({
          scene: null,
          animations: [],
          status: 'error',
          progress: null,
          error: reason instanceof Error ? reason.message : 'Could not load the GLB scene.',
        })
      },
    )

    return () => {
      cancelled = true
      if (loadedScene) disposeGLBScene(loadedScene)
    }
  }, [url])

  return state
}
