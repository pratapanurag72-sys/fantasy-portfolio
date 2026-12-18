import { useEffect, useState } from 'react'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

export type GLBSceneStatus = 'idle' | 'loading' | 'ready' | 'error'

export type GLBSceneState = {
  loadedUrl: string | null
  scene: THREE.Group | null
  animations: THREE.AnimationClip[]
  status: GLBSceneStatus
  progress: number | null
  error: string | null
}

/**
 * Collect textures nested in material properties, arrays, and shader uniforms.
 * The visited set protects against cyclic uniform structures.
 */
function collectTextures(
  value: unknown,
  textures: Set<THREE.Texture>,
  visited: WeakSet<object>,
) {
  if (value instanceof THREE.Texture) {
    textures.add(value)
    return
  }

  if (!value || typeof value !== 'object') return
  if (visited.has(value)) return
  visited.add(value)

  if (Array.isArray(value)) {
    value.forEach((item) => collectTextures(item, textures, visited))
    return
  }

  const prototype = Object.getPrototypeOf(value)
  if (prototype !== Object.prototype && prototype !== null) return

  Object.values(value).forEach((item) => collectTextures(item, textures, visited))
}

/**
 * Dispose resources belonging to every scene returned by one GLTF load.
 * Sets prevent disposing shared geometry, materials, or textures more than
 * once when a glTF contains multiple scenes.
 */
function disposeGLTFScenes(roots: THREE.Object3D[]) {
  const geometries = new Set<THREE.BufferGeometry>()
  const materials = new Set<THREE.Material>()
  const textures = new Set<THREE.Texture>()
  const visitedValues = new WeakSet<object>()

  roots.forEach((root) => {
    root.traverse((object) => {
      const renderable = object as THREE.Mesh | THREE.Line | THREE.Points
      if (
        renderable instanceof THREE.Mesh ||
        renderable instanceof THREE.Line ||
        renderable instanceof THREE.Points
      ) {
        if (renderable.geometry) geometries.add(renderable.geometry)

        const objectMaterials = Array.isArray(renderable.material)
          ? renderable.material
          : [renderable.material]

        objectMaterials.forEach((material) => {
          if (!material) return
          materials.add(material)
          Object.values(material).forEach((value) =>
            collectTextures(value, textures, visitedValues),
          )
        })
      }

      const skinnedMesh = object as THREE.SkinnedMesh
      if (skinnedMesh.isSkinnedMesh && skinnedMesh.skeleton.boneTexture) {
        textures.add(skinnedMesh.skeleton.boneTexture)
      }
    })
  })

  console.info('[GLB cleanup] disposing resources', {
    geometries: geometries.size,
    materials: materials.size,
    textures: textures.size,
    roots: roots.length,
  })

  geometries.forEach((geometry) => geometry.dispose())
  materials.forEach((material) => material.dispose())

  // Release Three.js GPU resources. Do not call ImageBitmap.close() here:
  // the renderer may still hold a reference during React Three Fiber's
  // unmount/commit lifecycle. Let the bitmap be garbage-collected instead.
  textures.forEach((texture) => texture.dispose())
}

const emptyState: GLBSceneState = {
  loadedUrl: null,
  scene: null,
  animations: [],
  status: 'idle',
  progress: null,
  error: null,
}

/**
 * Load a GLB/glTF URL without a global model cache.
 * Progress is available when the server reports a content length.
 */
export function useGLBScene(url: string | null): GLBSceneState {
  const [state, setState] = useState<GLBSceneState>(emptyState)

  useEffect(() => {
    let cancelled = false
    let loadedScenes: THREE.Object3D[] = []

    if (!url) {
      setState(emptyState)
      return () => {
        cancelled = true
      }
    }

    setState({
      loadedUrl: null,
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
        const scenes = gltf.scenes.length > 0 ? gltf.scenes : [gltf.scene]

        if (cancelled) {
          disposeGLTFScenes(scenes)
          return
        }

        loadedScenes = scenes
        setState({
          loadedUrl: url,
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
          loadedUrl: null,
          scene: null,
          animations: [],
          status: 'error',
          progress: null,
          error: reason instanceof Error ? reason.message : 'Could not load the GLTF scene.',
        })
      },
    )

    return () => {
      cancelled = true
      if (loadedScenes.length > 0) {
        console.info('[GLB cleanup] URL effect cleanup ran')
        disposeGLTFScenes(loadedScenes)
      } else {
        console.info('[GLB cleanup] URL effect cleanup ran; no loaded scenes to dispose')
      }
    }
  }, [url])

  // Never expose a scene loaded from the previous URL during the render
  // before the new URL's effect has started and cleared the old state.
  if (state.loadedUrl !== url) {
    return {
      loadedUrl: null,
      scene: null,
      animations: [],
      status: url ? 'loading' : 'idle',
      progress: url ? 0 : null,
      error: null,
    }
  }

  return state
}
