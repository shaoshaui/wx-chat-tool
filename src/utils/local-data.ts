import { isWeb, removeWebBlob } from './web-files'

export interface LocalFile {
  name: string
  path: string
  size: number
  created: number
}

export const LOCAL_LIMIT = 50 * 1024 * 1024
function getList<T>(key: string): T[] {
  try {
    const stored = uni.getStorageSync(key)
    return Array.isArray(stored) ? stored : []
  } catch {
    return []
  }
}
export const recentTools = () => getList<string>('gold:recent')
export const localFiles = () => getList<LocalFile>('gold:files')

export function recordTool(id: string) {
  uni.setStorageSync('gold:recent', [id, ...recentTools().filter(item => item !== id)].slice(0, 30))
}
export function clearRecent() {
  uni.removeStorageSync('gold:recent')
}
export function registerFile(file: LocalFile) {
  uni.setStorageSync('gold:files', [file, ...localFiles().filter(item => item.path !== file.path)])
}
export async function removeFile(file: LocalFile) {
  if (isWeb) {
    await removeWebBlob(file.path)
    uni.setStorageSync('gold:files', localFiles().filter(item => item.path !== file.path))
    return
  }
  if (typeof wx === 'undefined') return
  const fs = wx.getFileSystemManager()
  try {
    fs.unlinkSync(file.path)
  } catch {
    // A previously removed file may still be listed.
  }
  uni.setStorageSync('gold:files', localFiles().filter(item => item.path !== file.path))
}
