import type { InputFile } from '@/utils/files'
import { getPlatform } from '@/utils/device'
import { isWeb, readWebBlob } from '@/utils/web-files'

const configuredUrl = String(import.meta.env.VITE_GOLD_SERVICE_URL || '').trim().replace(/\/+$/, '')
const localHttp = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(configuredUrl)
const CONVERSION_TIMEOUT = 110000

export function serviceOrigin() {
  if (isWeb && import.meta.env.DEV && (/^https:\/\/[^/]+/.test(configuredUrl) || localHttp)) return '/_gold-dev/service'
  if (/^https:\/\/[^/]+/.test(configuredUrl)) return configuredUrl
  if (localHttp && (import.meta.env.DEV || getPlatform() === 'devtools')) return configuredUrl
  return ''
}

export function isServiceReady() {
  return Boolean(serviceOrigin())
}

export async function convertOnline(mode: string, file: InputFile, settings: Record<string, string>, prompt?: { title: string; content: string }) {
  const serviceUrl = serviceOrigin()
  if (!serviceUrl) throw new Error('部署转换服务并配置 HTTPS 域名后即可使用')
  const confirmed = await uni.showModal({
    title: '使用在线转换',
    content: '本次选中的文件将发送到已配置的转换服务。转换结果会保存到本机。',
    confirmText: '开始转换',
    ...prompt,
  })
  if (!confirmed.confirm) return null
  const url = serviceUrl + '/convert/' + encodeURIComponent(mode)
  let response: { data: string; statusCode: number }
  if (isWeb) {
    const form = new FormData()
    form.append('file', await readWebBlob(file.path), file.name)
    for (const [key, value] of Object.entries(settings)) form.append(key, value)
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), CONVERSION_TIMEOUT)
    try {
      const result = await fetch(url, { method: 'POST', body: form, signal: controller.signal })
      response = { data: await result.text(), statusCode: result.status }
    } catch (error) {
      throw new Error(controller.signal.aborted ? '转换服务响应超时，请重试' : '浏览器无法连接转换服务，请检查网络和服务的跨域配置')
    } finally { clearTimeout(timer) }
  } else response = await new Promise<{ data: string; statusCode: number }>((resolve, reject) => {
    let task: { abort?: () => void } | undefined
    let settled = false
    const timer = setTimeout(() => {
      if (settled) return
      settled = true
      task?.abort?.()
      reject(new Error('转换服务响应超时，请重试'))
    }, CONVERSION_TIMEOUT)
    const finish = (callback: (value: any) => void, value: any) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      callback(value)
    }
    try {
      task = uni.uploadFile({
        url,
        filePath: file.path,
        name: 'file',
        formData: settings,
        timeout: CONVERSION_TIMEOUT,
        success: value => finish(resolve, value),
        fail: error => finish(reject, error),
      }) as unknown as { abort?: () => void }
    } catch (error) {
      finish(reject, error)
    }
  })
  let data: { data?: string; name?: string; text?: string; error?: string }
  try { data = JSON.parse(response.data) } catch { throw new Error('转换服务未返回有效结果') }
  if (response.statusCode !== 200) throw new Error(data?.error || '转换服务暂不可用')
  if (!data || typeof data !== 'object') throw new Error('转换服务未返回有效结果')
  return data
}
