import { APP_NAME } from './brand'
// #ifdef H5
import { isWeb } from './web-files'
// #endif

const apiBase = String(import.meta.env.VITE_GOLD_API_URL || '').trim().replace(/\/+$/, '')
const loopback = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/
const hasApi = /^https:\/\/[^/]+/.test(apiBase) || (import.meta.env.DEV && loopback.test(apiBase))
let requestBase = apiBase
// #ifdef H5
if (isWeb && import.meta.env.DEV) requestBase = '/_gold-dev/api'
// #endif
export const goldApi = hasApi ? requestBase : ''
type ClientType = 'mp-weixin' | 'h5'
let clientType: ClientType = 'h5'
// #ifdef MP-WEIXIN
clientType = 'mp-weixin'
// #endif

function metricsBase() {
  // #ifdef MP-WEIXIN
  if (import.meta.env.MODE === 'development') {
    const simulator = String(import.meta.env.VITE_GOLD_MP_SIMULATOR_API_URL || '').trim().replace(/\/+$/, '')
    if (loopback.test(simulator) && (uni.getDeviceInfo?.() ?? uni.getSystemInfoSync()).platform === 'devtools') return simulator
  }
  if (!goldApi.startsWith('https://')) return ''
  // #endif
  return goldApi
}

interface ToolClick {
  tool_id: string
  tool_name: string
}

interface MetricEvent {
  event_id: string
  event_name: 'visit' | 'tool_clicked'
  client_type: ClientType
  occurred_at: string
  page_path?: string
  tool_id?: string
  tool_name?: string
}

const pending: MetricEvent[] = []
const recentClicks = new Map<string, number>()
const requestTimeoutMs = 12_000
let lastBackground = 0
let visitStarted = false
let timer: ReturnType<typeof setTimeout> | undefined
let sending = false
let warnedMissingBase = false

function eventId() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const digit = Math.floor(Math.random() * 16)
    return (char === 'x' ? digit : (digit & 3) | 8).toString(16)
  })
}

function enqueue(event_name: MetricEvent['event_name'], tool?: ToolClick, pagePath?: string) {
  if (!metricsBase()) {
    if (!warnedMissingBase) {
      console.warn(`[${APP_NAME}埋点] 未配置当前环境的 API 地址`)
      warnedMissingBase = true
    }
    return
  }
  pending.push({ event_id: eventId(), event_name, client_type: clientType, occurred_at: new Date().toISOString(), ...(pagePath ? { page_path: pagePath } : {}), ...tool })
  if (pending.length > 100) pending.shift()
  if (!timer) timer = setTimeout(flushMetrics, 1500)
}

export function flushMetrics() {
  if (timer) clearTimeout(timer)
  timer = undefined
  if (sending || !pending.length) return
  const base = metricsBase()
  if (!base) return
  sending = true
  const events = pending.splice(0, 50)
  let retry = false
  uni.request({
    url: base + '/api/v1/events/batch',
    method: 'POST',
    data: { events },
    timeout: requestTimeoutMs,
    success: ({ statusCode, data }) => {
      retry = statusCode >= 500 || statusCode === 429
      const rejected = (data as { rejected?: Array<{ code: string }> } | null)?.rejected
      if (statusCode !== 200 || rejected?.length) {
        console.warn(`[${APP_NAME}埋点] 上报响应`, statusCode, rejected?.map(item => item.code))
      }
    },
    fail: ({ errMsg }) => {
      retry = true
      console.warn(`[${APP_NAME}埋点] 请求失败`, errMsg)
    },
    complete: () => {
      if (retry) pending.unshift(...events)
      if (pending.length > 100) pending.length = 100
      sending = false
      if (pending.length && !timer) timer = setTimeout(flushMetrics, retry ? 15_000 : 1500)
    },
  })
}

export function recordHomeVisit() {
  let pagePath = '/pages/index/index'
  // #ifdef H5
  if (isWeb) pagePath = window.location.pathname
  // #endif
  if (pagePath !== '/' && pagePath !== '/pages/index/index') return
  if (!visitStarted || (lastBackground && Date.now() - lastBackground >= 30 * 60_000)) {
    visitStarted = true
    enqueue('visit', undefined, pagePath)
    flushMetrics()
  }
  lastBackground = 0
}

export function endVisit() {
  lastBackground = Date.now()
  flushMetrics()
}

export function recordClick(toolId: string, toolName: string) {
  const now = Date.now()
  if (now - (recentClicks.get(toolId) ?? 0) < 1000) return
  recentClicks.set(toolId, now)
  enqueue('tool_clicked', { tool_id: toolId, tool_name: toolName })
  flushMetrics()
}
