import catalog from './public-assets.json'
import { isWeb } from './web-files'

const configuredOrigin = String(import.meta.env.VITE_GOLD_ASSET_ORIGIN || '').trim().replace(/\/+$/, '')
const localOrigin = isWeb && import.meta.env.DEV && /^https?:\/\//.test(configuredOrigin) ? '/_gold-dev/assets' : configuredOrigin
const previewOrigin = String(import.meta.env.VITE_GOLD_STATIC_PREVIEW_ORIGIN || '').replace(/\/+$/, '')
const siteOrigin = String(import.meta.env.VITE_GOLD_API_URL || '').trim().replace(/\/+$/, '')
const keys: Record<string, string> = catalog
const paths: Record<string, string> = Object.fromEntries(Object.entries(catalog).map(([path, key]) => [key, path]))

export function assetUrl(localPath: string) {
  const key = keys[localPath]
  if (!key || localPath.startsWith('/static/design/')) return ''
  if (previewOrigin) return previewOrigin + localPath
  if (localOrigin) return localOrigin + '/' + key
  return isWeb ? localPath : siteOrigin + localPath
}

export function assetUrlKey(key: string) {
  return assetUrl(paths[key] ?? key)
}
