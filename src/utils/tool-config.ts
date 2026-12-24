import { ref } from 'vue'
import { featureApiBase, publicFeature } from './feature-api'

export const defaultPopularIds = ['document-copy', 'id-photo', 'video-watermark', 'image-compress', 'salary', 'image-resize', 'long-image', 'nine-grid']
export interface Recommendation { id: string; title: string; cover_url: string; target_path: string }
const key = 'gold:recommended-tools:v1'
export const recommendations = ref<Recommendation[]>([])
export const popularIds = ref<string[]>(defaultPopularIds)
let pending: Promise<void> | undefined

export function coverUrl(path: string) {
  return featureApiBase + path
}

export function loadToolConfig() {
  if (pending) return pending
  const stored = uni.getStorageSync(key)
  if (Array.isArray(stored?.items)) recommendations.value = stored.items
  if (Array.isArray(stored?.tool_ids)) popularIds.value = stored.tool_ids
  pending = Promise.allSettled([
    publicFeature<{ items: Recommendation[] }>('/tool-recommendations').then(result => { recommendations.value = result.items }),
    publicFeature<{ tool_ids: string[] }>('/home-popular-tools').then(result => { popularIds.value = result.tool_ids }),
  ]).then(results => {
    if (results.some(result => result.status === 'fulfilled')) {
      uni.setStorageSync(key, { items: recommendations.value, tool_ids: popularIds.value })
    }
  }).finally(() => { pending = undefined })
  return pending
}
