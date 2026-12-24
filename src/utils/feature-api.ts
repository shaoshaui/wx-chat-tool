import { ref } from 'vue'
import { isWeb } from './web-files'
import { wxAsync } from './wechat'

const configuredApi = String(import.meta.env.VITE_GOLD_API_URL || '').trim().replace(/\/+$/, '')
export const featureApiBase = isWeb && import.meta.env.DEV && configuredApi ? '/_gold-dev/api' : configuredApi
const sessionKey = 'gold:feature-session:' + featureApiBase
const browserKey = 'gold:local-browser-identity'
const simulatorKey = 'gold:local-simulator-identity'
interface Session { user_id: string; access_token: string; expires_at: string; nickname?: string }
export const sessionUserId = ref('')
export const sessionNickname = ref('')
type Method = 'GET' | 'POST' | 'PUT' | 'DELETE'
let pendingSession: Promise<Session> | undefined

export class FeatureError extends Error {
  constructor(readonly status: number, message: string) { super(message) }
}

export function publicFeature<T>(path: string, method: Method = 'GET', data?: object, header = {}): Promise<T> {
  return new Promise((resolve, reject) => {
    uni.request({
      url: featureApiBase + '/api/v1' + path, method, data, header, timeout: 10000,
      success: reply => {
        if (reply.statusCode >= 200 && reply.statusCode < 300) {
          resolve(reply.data as T)
          return
        }
        const detail = (reply.data as { detail?: unknown } | undefined)?.detail
        reject(new FeatureError(reply.statusCode, typeof detail === 'string' ? detail : '请求失败，请重试'))
      },
      fail: () => reject(new FeatureError(0, '暂时无法连接服务，请重试')),
    })
  })
}

async function connect(): Promise<Session> {
  if (isWeb) {
    let code = String(uni.getStorageSync(browserKey) || '')
    if (!code) {
      code = crypto.randomUUID() + crypto.randomUUID()
      uni.setStorageSync(browserKey, code)
    }
    const local = import.meta.env.DEV && ['127.0.0.1', 'localhost', '[::1]'].includes(location.hostname)
    return publicFeature(local ? '/auth/local-session' : '/auth/web-session', 'POST', { code })
  }
  // #ifdef MP-WEIXIN
  if (import.meta.env.MODE === 'development' && /^http:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?$/.test(configuredApi)
    && (uni.getDeviceInfo?.() ?? uni.getSystemInfoSync()).platform === 'devtools') {
    let code = String(uni.getStorageSync(simulatorKey) || '')
    if (!code) {
      const { randomValues } = await wxAsync<{ randomValues: ArrayBuffer }>('getRandomValues', { length: 32 })
      code = Array.from(new Uint8Array(randomValues), byte => byte.toString(16).padStart(2, '0')).join('')
      uni.setStorageSync(simulatorKey, code)
    }
    return publicFeature('/auth/local-session', 'POST', { code })
  }
  // #endif
  const { code } = await wxAsync<{ code: string }>('login').catch(error => {
    console.warn('[微信登录]', error)
    throw new FeatureError(0, '暂时无法完成微信登录，请重试')
  })
  if (!code) throw new FeatureError(0, '微信未返回登录凭证，请重试')
  return publicFeature('/auth/wechat-mini/session', 'POST', { code })
}

function exposeAccount(session?: Session) {
  sessionUserId.value = session?.user_id ?? ''
  sessionNickname.value = typeof session?.nickname === 'string' ? session.nickname.trim() : ''
}

export function ensureSession(): Promise<Session> {
  const saved = uni.getStorageSync(sessionKey) as Session | undefined
  if (saved?.access_token && Date.parse(saved.expires_at) > Date.now() + 30000) {
    exposeAccount(saved)
    return Promise.resolve(saved)
  }
  if (pendingSession) return pendingSession
  exposeAccount()
  pendingSession = connect().catch(error => {
    if (error instanceof FeatureError && error.status === 401 && !isWeb) return connect()
    throw error
  }).then(session => {
    uni.setStorageSync(sessionKey, session)
    exposeAccount(session)
    return session
  }).finally(() => { pendingSession = undefined })
  return pendingSession
}

export async function accountFeature<T>(path: string, method: Method = 'GET', data?: object, headers = {}): Promise<T> {
  return requestForSession<T>(await ensureSession(), path, method, data, headers)
}

async function requestForSession<T>(session: Session, path: string, method: Method, data?: object, headers = {}): Promise<T> {
  return withSessionRequest(session, token => publicFeature<T>(path, method, data, { ...headers, Authorization: 'Bearer ' + token }))
}

// #ifdef MP-WEIXIN
export async function uploadAccountFeature<T>(path: string, filePath: string): Promise<T> {
  const session = await ensureSession()
  return withSessionRequest(session, token => new Promise<T>((resolve, reject) => {
    uni.uploadFile({
      url: featureApiBase + '/api/v1' + path,
      filePath,
      name: 'file',
      header: { Authorization: 'Bearer ' + token },
      timeout: 110000,
      success: reply => {
        let data: T
        try { data = JSON.parse(reply.data) }
        catch {
          reject(new FeatureError(reply.statusCode, reply.statusCode === 413 ? '图片超过 20 MB，请选择较小的图片' : '图片安全检测暂时不可用，请稍后重试'))
          return
        }
        if (reply.statusCode >= 200 && reply.statusCode < 300) {
          resolve(data)
          return
        }
        const detail = (data as { detail?: unknown } | null)?.detail
        reject(new FeatureError(reply.statusCode, typeof detail === 'string' ? detail : '图片安全检测暂时不可用，请稍后重试'))
      },
      fail: () => reject(new FeatureError(0, '图片安全检测请求失败，请检查网络后重试')),
    })
  }))
}
// #endif

async function withSessionRequest<T>(session: Session, request: (token: string) => Promise<T>): Promise<T> {
  try {
    return await request(session.access_token)
  } catch (error) {
    if (!(error instanceof FeatureError) || error.status !== 401) throw error
    if (uni.getStorageSync(sessionKey)?.access_token === session.access_token) uni.removeStorageSync(sessionKey)
    const renewed = await ensureSession()
    if (renewed.user_id !== session.user_id) throw new Error('账号已变化，请重新打开页面')
    return request(renewed.access_token)
  }
}

export async function saveAccountNickname(nickname: string) {
  const session = await ensureSession()
  const profile = await requestForSession<{ nickname: string }>(session, '/account/profile', 'PUT', { nickname })
  const current = uni.getStorageSync(sessionKey) as Session | undefined
  if (current?.user_id !== session.user_id) throw new Error('账号已变化，请重新打开页面')
  const updated = { ...current, nickname: profile.nickname }
  uni.setStorageSync(sessionKey, updated)
  exposeAccount(updated)
}

export function submissionId() {
  return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2)
}

export interface PageOf<T> { items: T[]; next_cursor: string | null }
