import { getPlatform } from './device'
import { featureApiBase, uploadAccountFeature } from './feature-api'

function isWechatDevtools() {
  try {
    const device = uni.getDeviceInfo?.() as { platform?: string } | undefined
    const system = uni.getSystemInfoSync?.() as { platform?: string } | undefined
    return [device?.platform, system?.platform]
      .some(platform => String(platform || '').toLowerCase() === 'devtools')
  } catch {
    return getPlatform() === 'devtools'
  }
}

export function requiresImageContentCheck() {
  return import.meta.env.PROD && import.meta.env.MODE === 'production'
    && /^https:\/\//.test(featureApiBase) && !isWechatDevtools()
}

export async function ensureImageContentSafe(filePath: string) {
  const reply = await uploadAccountFeature<{ ok: boolean }>('/content-safety/images', filePath)
  if (reply?.ok !== true) throw new Error('图片安全检测暂时不可用，请稍后重试')
}
