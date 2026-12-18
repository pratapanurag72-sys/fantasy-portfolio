import { useEffect, useState } from 'react'
import { getPublishedProjects, type PublishedProject } from '../lib/projects'
import { isSupabaseConfigured } from '../lib/supabase'

type ProjectsStatus = 'loading' | 'ready' | 'unconfigured' | 'error'

export function usePublishedProjects() {
  const [projects, setProjects] = useState<PublishedProject[]>([])
  const [status, setStatus] = useState<ProjectsStatus>('loading')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    if (!isSupabaseConfigured) {
      setStatus('unconfigured')
      return () => { cancelled = true }
    }

    getPublishedProjects()
      .then((result) => {
        if (cancelled) return
        setProjects(result)
        setStatus('ready')
      })
      .catch((reason: unknown) => {
        if (cancelled) return
        setError(reason instanceof Error ? reason.message : 'An unexpected database error occurred.')
        setStatus('error')
      })

    return () => { cancelled = true }
  }, [])

  return { projects, status, error }
}
