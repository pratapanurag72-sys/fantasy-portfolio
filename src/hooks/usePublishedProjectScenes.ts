import { useEffect, useState } from 'react'
import { getPublishedProjectScenes, type PublishedProjectScene } from '../lib/scenes'
import { isSupabaseConfigured } from '../lib/supabase'

type ScenesStatus = 'idle' | 'loading' | 'ready' | 'unconfigured' | 'error'

export function usePublishedProjectScenes(projectId: string | null) {
  const [scenes, setScenes] = useState<PublishedProjectScene[]>([])
  const [status, setStatus] = useState<ScenesStatus>('idle')
  const [error, setError] = useState<string | null>(null)
  const [loadedProjectId, setLoadedProjectId] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    setScenes([])
    setError(null)
    setLoadedProjectId(null)

    if (!projectId) {
      setStatus('idle')
      return () => { cancelled = true }
    }

    if (!isSupabaseConfigured) {
      setLoadedProjectId(projectId)
      setStatus('unconfigured')
      return () => { cancelled = true }
    }

    setStatus('loading')

    getPublishedProjectScenes(projectId)
      .then((result) => {
        if (cancelled) return
        setScenes(result)
        setLoadedProjectId(projectId)
        setStatus('ready')
      })
      .catch((reason: unknown) => {
        if (cancelled) return
        setError(reason instanceof Error ? reason.message : 'An unexpected database error occurred.')
        setLoadedProjectId(projectId)
        setStatus('error')
      })

    return () => { cancelled = true }
  }, [projectId])

  return { scenes, status, error, loadedProjectId }
}
