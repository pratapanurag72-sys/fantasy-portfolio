import { supabase } from './supabase'
import { getPublicStorageUrl } from './storage'

export type PublishedProject = {
  id: string
  slug: string
  title: string
  subtitle: string | null
  summary: string | null
  category: string | null
  sort_order: number
  thumbnail_bucket: string | null
  thumbnail_path: string | null
  thumbnail_url: string | null
  published_at: string | null
}

export async function getPublishedProjects(): Promise<PublishedProject[]> {
  if (!supabase) {
    throw new Error('Supabase is not configured. Add the required Vite environment variables.')
  }

  const { data, error } = await supabase
    .from('projects')
    .select('id, slug, title, subtitle, summary, category, sort_order, thumbnail_bucket, thumbnail_path, published_at')
    .eq('status', 'published')
    .order('sort_order', { ascending: true })
    .order('published_at', { ascending: false })

  if (error) throw error

  return (data ?? []).map((project) => ({
    ...project,
    thumbnail_url: getPublicStorageUrl(project.thumbnail_bucket, project.thumbnail_path),
  }))
}
