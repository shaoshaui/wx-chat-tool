import { wxAsync } from '@/utils/wechat'
import { goldApi } from '@/utils/analytics'
import { isWeb } from '@/utils/web-files'

export interface MediaAsset { kind: 'video' | 'image'; url: string }
export interface MediaResult {
  id: string
  source: string
  title: string
  time: number
  items: MediaAsset[]
  cover?: MediaAsset
  publicDelivery?: true
}

const trustedHosts = String(import.meta.env.VITE_GOLD_MEDIA_HOSTS || '').split(',').map(host => host.trim().toLowerCase()).filter(Boolean)
const resolver = String(import.meta.env.VITE_GOLD_MEDIA_RESOLVER || '').trim()
const backup = String(import.meta.env.VITE_GOLD_MEDIA_BACKUP_RESOLVER || '').trim()
const historyKey = 'gold:media-results'

export function extractLink(text: string) {
  return text.match(/https:\/\/[^\s，。！、；：）】<>「」"]+/i)?.[0].replace(/[),.;!?]+$/, '') ?? ''
}
function hostOf(url: string) {
  return /^https:\/\/([a-z0-9](?:[a-z0-9.-]*[a-z0-9])?)(?=\/|[?#]|$)/i.exec(url)?.[1].toLowerCase()
}
function trusted(url: string) {
  const host = hostOf(url)
  return Boolean(host && trustedHosts.includes(host))
}
export function assetKind(url: string): MediaAsset['kind'] | undefined {
  const path = url.split(/[?#]/)[0]
  if (/\.(?:mp4|mov|webm)$/i.test(path)) return 'video'
  if (/\.(?:png|jpe?g|gif|webp)$/i.test(path)) return 'image'
}
function parseAsset(value: unknown, publicDelivery = false): MediaAsset | undefined {
  if (typeof value !== 'object' || value === null) return
  const item = value as Partial<MediaAsset>
  if (typeof item.url !== 'string' || !(publicDelivery ? hostOf(item.url) : trusted(item.url))) return
  if (item.kind === 'video' || item.kind === 'image') return { kind: item.kind, url: item.url }
}
export async function resolveMedia(input: string, fallback = false): Promise<MediaResult> {
  let source = goldApi ? '' : extractLink(input)
  if (!input.trim() || (!goldApi && (!source || !hostOf(source)))) throw new Error('请粘贴完整的 HTTPS 视频或图集链接。')
  const time = Date.now()
  const id = time + '-' + Math.random().toString(36).slice(2, 8)
  const directKind = assetKind(source)
  if (directKind && trusted(source)) return { id, source, time, title: directKind === 'video' ? '视频' : '图片', items: [{ kind: directKind, url: source }] }
  const endpoint = goldApi ? goldApi + '/api/v1/media/resolutions' : fallback ? backup : resolver
  if (!goldApi && !hostOf(endpoint)) throw new Error(fallback ? '备用解析线路待接入。' : '分享链接解析服务待接入。')
  const { data, statusCode } = await uni.request({ url: endpoint, method: 'POST', data: goldApi ? { input, route: fallback ? 'backup' : 'primary' } : { url: source }, timeout: 20000 })
  const payload = data as { title?: unknown; items?: unknown; cover?: unknown; source?: unknown; message?: unknown; delivery?: unknown }
  if (statusCode !== 200) throw new Error(typeof payload?.message === 'string' ? payload.message : '未解析到媒体。请检查链接是否有效，或使用备用线路。')
  if (goldApi) source = typeof payload?.source === 'string' && hostOf(payload.source) ? payload.source : ''
  const entries = payload?.items
  if (!Array.isArray(entries)) throw new Error('解析接口返回格式有误。')
  // The built-in API validates public media hosts itself. Custom resolvers still use the client allowlist.
  const publicDelivery = Boolean(goldApi && payload?.delivery === 'public')
  const items = entries.slice(0, 9).map(item => parseAsset(item, publicDelivery)).filter((item): item is MediaAsset => !!item)
  if (!items.length) throw new Error('未找到可预览的视频或图片。')
  const cover = parseAsset(typeof payload.cover === 'string' ? { url: payload.cover, kind: 'image' } : payload.cover, publicDelivery)
  return { id, source, time, title: typeof payload.title === 'string' && payload.title.trim() ? payload.title.trim().slice(0, 160) : '解析结果', items, cover: cover?.kind === 'image' ? cover : undefined, publicDelivery: publicDelivery ? true : undefined }
}
export function mediaHistory(): MediaResult[] {
  const stored = uni.getStorageSync(historyKey)
  return Array.isArray(stored) ? stored.filter(item => item?.id && Array.isArray(item.items) && item.items.length) : []
}
export function keepResult(result: MediaResult) {
  uni.setStorageSync(historyKey, [result, ...mediaHistory().filter(item => item.source !== result.source)].slice(0, 20))
}
export function clearResults() { uni.removeStorageSync(historyKey) }
export function openResult(id: string) { uni.navigateTo({ url: '/packages/watermark/result?id=' + encodeURIComponent(id) }) }
export async function downloadMedia(asset: MediaAsset, publicDelivery?: true) {
  if (!(goldApi && publicDelivery ? hostOf(asset.url) : trusted(asset.url))) throw new Error('媒体域名未配置。')
  if (isWeb) {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 60_000)
    try {
      const response = await fetch(asset.url, { signal: controller.signal, credentials: 'omit' })
      if (!response.ok) throw new Error('链接已失效或下载失败。')
      return URL.createObjectURL(await response.blob())
    } catch (error) {
      if (error instanceof TypeError) throw new Error('媒体站点未允许网页直接下载，请复制结果链接，在新标签页打开后保存。')
      throw error
    } finally { clearTimeout(timer) }
  }
  const response = await wxAsync<WechatMiniprogram.DownloadFileSuccessCallbackResult>('downloadFile', { url: asset.url, timeout: 60000 })
  if (response.statusCode !== 200 || !response.tempFilePath) throw new Error('链接已失效或下载失败。')
  return response.tempFilePath
}
