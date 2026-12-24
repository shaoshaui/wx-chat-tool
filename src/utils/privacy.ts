import { ref } from 'vue'
import { isWeb } from './web-files'

type Decision = { event: 'exposureAuthorization' | 'disagree' } | { event: 'agree'; buttonId: string }
type Resolver = (decision: Decision) => void
let pending = new Set<Resolver>()
let initialized = false
export const privacyVisible = ref(false)
export const contractName = ref('《小程序用户隐私保护指引》')

export function getWxErrorMessage(error: unknown) {
  const detail = error as { errMsg?: string; message?: string } | undefined
  return String(detail?.errMsg || detail?.message || '').toLowerCase()
}

export function getPrivacyErrorMessage(error: unknown) {
  const detail = error as { errno?: number } | undefined
  const message = getWxErrorMessage(error)
  if (
    detail?.errno === 112 || message.includes('not declared in the privacy agreement') ||
    message.includes('privacy api banned') || message.includes('privacy interface is banned')
  ) {
    return '此功能暂不可用，请稍后重试'
  }
  if (
    detail?.errno === 104 || message.includes('privacy permission is not authorized') ||
    message.includes('require privacy authorize') || message.includes('privacy authorization is denied')
  ) {
    return '请先同意小程序用户隐私保护指引'
  }
}

export function startPrivacy() {
  if (isWeb || initialized || typeof wx === 'undefined' || typeof wx.onNeedPrivacyAuthorization !== 'function') return
  initialized = true
  const register = wx.onNeedPrivacyAuthorization as unknown as (listener: (resolve: Resolver) => void) => void
  register(resolve => {
    pending.add(resolve)
    resolve({ event: 'exposureAuthorization' })
    privacyVisible.value = true
    wx.getPrivacySetting?.({
      success: result => { if (result.privacyContractName) contractName.value = result.privacyContractName },
    })
  })
}

export function finishPrivacy(decision: Decision) {
  const callbacks = pending
  pending = new Set()
  privacyVisible.value = false
  for (const resolve of callbacks) resolve(decision)
}
