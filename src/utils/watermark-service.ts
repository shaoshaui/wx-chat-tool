import type { InputFile } from './files'
import { getPlatform } from './device'
import { isWeb, readWebBlob } from './web-files'

const configuredUrl = String(import.meta.env.VITE_GOLD_SERVICE_URL || '').trim().replace(/\/+$/, '')
const localHttp = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(configuredUrl)

function serviceOrigin() {
  if (isWeb && import.meta.env.DEV && (/^https:\/\/[^/]+/.test(configuredUrl) || localHttp)) return '/_gold-dev/service'
  if (/^https:\/\/[^/]+/.test(configuredUrl)) return configuredUrl
  if (localHttp && (import.meta.env.DEV || getPlatform() === 'devtools')) return configuredUrl
  return ''
}

type WatermarkOnlineResult = { width: number; height: number } & (
  { detected: true; name: string; data: string } | { detected: false }
)

type WatermarkResponse = {
  error?: unknown
  detected?: unknown
  name?: unknown
  data?: unknown
  width?: number
  height?: number
}

async function requestWatermark(file: InputFile, timeout: number) {
  const origin = serviceOrigin()
  if (!origin) throw new Error('去水印服务暂不可用，请稍后重试')
  const url = origin + '/convert/image-remove-watermark'
  let response: { data: string; statusCode: number }
  if (isWeb) {
    const form = new FormData()
    form.append('image', await readWebBlob(file.path), file.name)
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), timeout)
    try {
      const result = await fetch(url, { method: 'POST', body: form, signal: controller.signal })
      response = { data: await result.text(), statusCode: result.status }
    } catch {
      throw new Error(controller.signal.aborted ? '去水印服务响应超时，请重试' : '无法连接去水印服务，请检查网络')
    } finally {
      clearTimeout(timer)
    }
  } else {
    response = await new Promise<{ data: string; statusCode: number }>((resolve, reject) => {
      uni.uploadFile({ url, filePath: file.path, name: 'image', timeout, success: resolve, fail: reject })
    })
  }
  let data: WatermarkResponse | null
  try {
    data = JSON.parse(response.data)
  } catch {
    throw new Error('去水印服务未返回有效结果')
  }
  if (response.statusCode !== 200) {
    throw new Error(typeof data?.error === 'string' && data.error ? data.error : '去水印服务暂不可用')
  }
  return data
}

export async function removeWatermarkOnline(file: InputFile): Promise<WatermarkOnlineResult> {
  const data = await requestWatermark(file, 110000)
  if (!data?.width || !data.height) throw new Error('去水印服务未返回有效的图片尺寸')
  const info = { width: data.width, height: data.height }
  if (data.detected === false) return { ...info, detected: false }
  if (data?.detected !== true || typeof data.data !== 'string' || !data.data
    || typeof data.name !== 'string' || !/\.(?:jpe?g|png)$/i.test(data.name)) {
    throw new Error('去水印服务未返回图片结果')
  }
  return { ...info, detected: true, name: data.name, data: data.data }
}
