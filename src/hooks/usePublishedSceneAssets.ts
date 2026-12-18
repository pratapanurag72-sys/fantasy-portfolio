import { useEffect, useState } from 'react'
import { getPublishedSceneAssets, type PublishedSceneAsset } from '../lib/storage'
import { isSupabaseConfigured } from '../lib/supabase'

export type SceneAssetsStatus = 'idle' | 'loading' | 'ready' | 'error'

/**
 * Loads the public asset manifest for one published scene.
 * Changing sceneId cancels the previous request so stale results are not shown.
 */
export function usePublishedSceneAssets(sceneId: string | null) {
  const [assets, setAssets] = useState<PublishedSceneAsset[]>([])
  const [status, setStatus] = useState<SceneAssetsStatus>('idle')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    if (!sceneId) {
      setAssets([])
      setError(null)
      setStatus('idle')
      return () => { cancelled = true }
    }

    if (!isSupabaseConfigured) {
      setAssets([])
      setError('Supabase is not configured. Check the Vite environment variables.')
      setStatus('error')
      return () => { cancelled = true }
    }

    setAssets([])
    setError(null)
    setStatus('loading')

    getPublishedSceneAssets(sceneId)
      .then((result) => {
        if (cancelled) return
        setAssets(result)
        setStatus('ready')
      })
      .catch((reason: unknown) => {
        if (cancelled) return
        setError(reason instanceof Error ? reason.message : 'Could not load this scene’s assets.')
        setStatus('error')
      })

    return () => { cancelled = true }
  }, [sceneId])

  return { assets, status, error }
}
