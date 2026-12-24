
export const getPlatform = () => {
  try {
    const deviceInfo = uni.getDeviceInfo?.() as { platform?: string } | undefined
    if (deviceInfo?.platform) return String(deviceInfo.platform).toLowerCase()

    const systemInfo = uni.getSystemInfoSync()
    return String(systemInfo.platform || '').toLowerCase()
  } catch {
    return ''
  }
}

export const isDesktopPlatform = () => {
  const platform = getPlatform()
  return ['windows', 'mac', 'devtools'].includes(platform)
}
