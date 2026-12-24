import { LOCAL_LIMIT, localFiles, registerFile, type LocalFile } from './local-data'
import { getPrivacyErrorMessage, getWxErrorMessage } from './privacy'
import { wxAsync } from './wechat'
import { downloadWebFile, isWeb, openWebFile, readWebBlob, removeWebBlob, storeWebBlob, webMime } from './web-files'

export type InputFile = { name: string; path: string; size: number }

export function friendlyError(error: unknown, fallback = '操作失败，请重试') {
  const value = error as { userMessage?: string; message?: string; errMsg?: string } | undefined
  const message = value?.message || value?.errMsg
  return value?.userMessage || getPrivacyErrorMessage(error)
    || (message && !/^\w+(?:\.\w+)*:\s*fail\b/i.test(message) ? message : fallback)
}
export function isCancel(error: unknown) {
  return getWxErrorMessage(error).includes('cancel')
}
export function openFile(file: { path: string; name: string }) {
  if (isWeb) return openWebFile(file.path, file.name)
  const ext = file.name.split('.').pop()?.toLowerCase()
  if (['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext ?? '')) {
    return uni.previewImage({ urls: [file.path] })
  }
  if (['pdf', 'docx', 'doc', 'ppt', 'pptx', 'xls', 'xlsx'].includes(ext ?? '')) {
    return wxAsync('openDocument', { filePath: file.path, fileType: ext, showMenu: true })
  }
  return shareFile(file)
}

export function shareFile(file: { path: string; name: string }) {
  if (isWeb) return downloadWebFile(file.path, file.name)
  return wxAsync('shareFileMessage', { filePath: file.path, fileName: file.name })
}
function checkSpace(size: number) {
  if (localFiles().reduce((sum, file) => sum + file.size, 0) + size > LOCAL_LIMIT) {
    throw new Error('本机文件库已满，请删除旧文件后重试')
  }
}
function filePath(name: string, size: number) {
  checkSpace(size)
  // Keep the display name in the file record, but use an ASCII-only physical
  // name. The WeChat developer tools expose USER_DATA_PATH through a local
  // HTTP URL and non-ASCII path segments can fail in the render layer even
  // when the file itself was written successfully.
  const safeName = name
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/^\.+/, '_')
    .slice(0, 96) || 'file'
  return wx.env.USER_DATA_PATH + '/gold_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7) + '_' + safeName
}

export async function readBytes(path: string) {
  if (isWeb) return new Uint8Array(await (await readWebBlob(path)).arrayBuffer())
  const { data } = await new Promise<{ data: string | ArrayBuffer }>((resolve, reject) => {
    wx.getFileSystemManager().readFile({ filePath: path, success: resolve, fail: reject })
  })
  if (typeof data === 'string') throw new Error('文件读取失败')
  return new Uint8Array(data)
}
function saveRecord(name: string, path: string, size: number) {
  const entry: LocalFile = { name, path, size, created: Date.now() }
  try {
    registerFile(entry)
  } catch (error) {
    wx.getFileSystemManager().unlink({ filePath: path })
    throw error
  }
  return entry
}
export async function saveBytes(name: string, bytes: Uint8Array) {
  const data = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer
  if (isWeb) return saveWeb(name, new Blob([data], { type: webMime(name) }))
  const path = filePath(name, bytes.length)
  await new Promise<void>((resolve, reject) => {
    wx.getFileSystemManager().writeFile({ filePath: path, data, success: () => resolve(), fail: reject })
  })
  return saveRecord(name, path, bytes.length)
}
export async function saveTemp(name: string, source: string) {
  if (isWeb) return saveWeb(name, await readWebBlob(source))
  const fs = wx.getFileSystemManager()
  const size = (fs.statSync(source) as WechatMiniprogram.Stats).size
  const path = filePath(name, size)
  await new Promise<void>((resolve, reject) => {
    fs.copyFile({ srcPath: source, destPath: path, success: () => resolve(), fail: reject })
  })
  return saveRecord(name, path, size)
}

let webWrite = Promise.resolve()
function saveWeb(name: string, blob: Blob) {
  const save = webWrite.then(async () => {
    checkSpace(blob.size)
    const path = await storeWebBlob(name, blob)
    const entry: LocalFile = { name, path, size: blob.size, created: Date.now() }
    try { registerFile(entry) }
    catch (error) { await removeWebBlob(path).catch(() => undefined); throw error }
    return entry
  })
  webWrite = save.then(() => undefined, () => undefined)
  return save
}

export function decodeBase64(value: string) {
  if (!isWeb) return new Uint8Array(wx.base64ToArrayBuffer(value))
  const raw = atob(value)
  return Uint8Array.from(raw, char => char.charCodeAt(0))
}
