import { supabase } from './supabase'

export const PUBLIC_ASSET_BUCKET = 'portfolio-public'

/**
 * Build a public URL only for assets in the portfolio's public bucket.
 * Private/source files are deliberately never exposed by this helper.
 */
export function getPublicStorageUrl(bucket: string | null, path: string | null): string | null {
  if (!supabase || bucket !== PUBLIC_ASSET_BUCKET || !path) return null

  const normalizedPath = path.replace(/^\/+/, '')
  if (!normalizedPath || normalizedPath.split('/').some((part) => part === '..')) return null

  return supabase.storage.from(PUBLIC_ASSET_BUCKET).getPublicUrl(normalizedPath).data.publicUrl
}

export type PublishedSceneAsset = {
  id: string
  scene_id: string
  asset_key: string
  asset_type: string
  bucket_id: string
  storage_path: string
  content_type: string | null
  file_size_bytes: number | null
  is_required: boolean
  preload: boolean
  sort_order: number
  url: string
}

/** Fetch public asset metadata for a published scene and resolve its public URL. */
export async function getPublishedSceneAssets(sceneId: string): Promise<PublishedSceneAsset[]> {
  if (!supabase) {
    throw new Error('Supabase is not configured. Add the required Vite environment variables.')
  }

  const { data, error } = await supabase
    .from('scene_assets')
    .select('id, scene_id, asset_key, asset_type, bucket_id, storage_path, content_type, file_size_bytes, is_required, preload, sort_order')
    .eq('scene_id', sceneId)
    .eq('visibility', 'public')
    .order('sort_order', { ascending: true })

  if (error) throw error

  return (data ?? []).flatMap((asset) => {
    const url = getPublicStorageUrl(asset.bucket_id, asset.storage_path)
    return url ? [{ ...asset, url }] : []
  })
}
