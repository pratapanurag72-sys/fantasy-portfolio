import { supabase } from './supabase'
import { getPublishedSceneAssets, type PublishedSceneAsset } from './storage'

export type PublishedProjectScene = {
  id: string
  project_id: string
  scene_key: string
  title: string
  scene_kind: string
  is_entry_scene: boolean
  sort_order: number
  scene_config: Record<string, unknown> | null
  assets: PublishedSceneAsset[]
}

/**
 * Fetch the published scenes for a project, then attach only public assets.
 * Row-level security remains the authority for which projects, scenes, and
 * assets a visitor is allowed to read.
 */
export async function getPublishedProjectScenes(
  projectId: string,
): Promise<PublishedProjectScene[]> {
  if (!supabase) {
    throw new Error('Supabase is not configured. Add the required Vite environment variables.')
  }

  const { data, error } = await supabase
    .from('project_scenes')
    .select('id, project_id, scene_key, title, scene_kind, is_entry_scene, sort_order, scene_config')
    .eq('project_id', projectId)
    .eq('status', 'published')
    .order('sort_order', { ascending: true })

  if (error) throw error

  const scenes = data ?? []
  return Promise.all(
    scenes.map(async (scene) => ({
      ...scene,
      scene_config:
        scene.scene_config && typeof scene.scene_config === 'object' && !Array.isArray(scene.scene_config)
          ? (scene.scene_config as Record<string, unknown>)
          : null,
      assets: await getPublishedSceneAssets(scene.id),
    })),
  )
}
