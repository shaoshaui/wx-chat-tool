export const isWeb = typeof document !== 'undefined' && typeof window !== 'undefined'
const storedPrefix = 'gold-web:'

export type WebInputFile = { name: string; path: string; size: number }
type PickerOptions = { count: number; accept?: string; capture?: boolean }

export function chooseWebFiles({ count, accept, capture }: PickerOptions): Promise<WebInputFile[]> {
  return new Promise((resolve, reject) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.hidden = true
    input.multiple = count > 1
    if (accept) input.accept = accept
    if (capture) input.setAttribute('capture', 'environment')
    input.oncancel = () => { input.remove(); resolve([]) }
    input.onchange = () => {
      try {
        const files = Array.from(input.files ?? []).slice(0, count)
        const filters = accept?.toLowerCase().split(',') ?? []
        if (filters.length && files.some(file => !filters.some(filter =>
          filter.startsWith('.') ? file.name.toLowerCase().endsWith(filter)
            : filter.endsWith('/*') ? file.type.startsWith(filter.slice(0, -1)) : file.type === filter))) {
          throw new Error('选择的文件格式不受支持')
        }
        resolve(files.map(file => ({ name: file.name, size: file.size, path: URL.createObjectURL(file) })))
      } catch (error) { reject(error) }
      finally { input.remove() }
    }
    document.body.append(input)
    try { input.click() } catch (error) { input.remove(); reject(error) }
  })
}

export function releaseWebUrl(path?: string) {
  if (isWeb && path?.startsWith('blob:')) URL.revokeObjectURL(path)
}

let database: Promise<IDBDatabase> | undefined
function db() {
  if (!database) {
    database = new Promise<IDBDatabase>((resolve, reject) => {
      if (typeof indexedDB === 'undefined') { reject(new Error('当前浏览器不支持本机文件库')); return }
      const request = indexedDB.open('gold-files', 1)
      request.onupgradeneeded = () => request.result.createObjectStore('files')
      request.onerror = () => reject(new Error('无法打开浏览器文件库'))
      request.onsuccess = () => {
        const instance = request.result
        instance.onversionchange = () => { instance.close(); database = undefined }
        resolve(instance)
      }
    }).catch(error => { database = undefined; throw error })
  }
  return database
}

async function transaction<T>(mode: IDBTransactionMode, operate: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const instance = await db()
  return new Promise((resolve, reject) => {
    const tx = instance.transaction('files', mode)
    const req = operate(tx.objectStore('files'))
    tx.oncomplete = () => resolve(req.result)
    tx.onabort = () => reject(new Error('无法访问本机文件库，浏览器存储可能已满或不可用'))
  })
}

export function webMime(name: string) {
  const ext = name.split('.').pop()?.toLowerCase()
  const types: Record<string, string> = {
    jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif', webp: 'image/webp',
    pdf: 'application/pdf', zip: 'application/zip',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    mp4: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime',
  }
  return (ext && types[ext]) || 'application/octet-stream'
}

export async function readWebBlob(path: string) {
  if (path.startsWith(storedPrefix)) {
    const blob = await transaction<Blob | undefined>('readonly', store => store.get(path))
    if (!blob) throw new Error('本机文件已不存在，请重新生成')
    return blob
  }
  let response: Response
  try { response = await fetch(path) } catch { throw new Error('浏览器无法读取该文件或下载链接，请重新选择或检查服务配置') }
  if (!response.ok) throw new Error('文件已失效或下载失败')
  return response.blob()
}

export async function storeWebBlob(name: string, blob: Blob) {
  const path = storedPrefix + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2)
  await transaction('readwrite', store => store.put(blob.slice(0, blob.size, webMime(name)), path))
  return path
}

export async function removeWebBlob(path: string) {
  if (path.startsWith(storedPrefix)) await transaction('readwrite', store => store.delete(path))
}

export async function webPreviewUrl(path: string) {
  return path.startsWith(storedPrefix) ? URL.createObjectURL(await readWebBlob(path)) : path
}

export async function downloadWebFile(path: string, name: string) {
  // Keep the original transient blob URL if possible so the click stays inside the user gesture.
  const temporary = !path.startsWith('blob:')
  const href = temporary ? URL.createObjectURL(await readWebBlob(path)) : path
  const link = document.createElement('a')
  link.href = href
  link.download = name
  document.body.append(link)
  link.click()
  link.remove()
  if (temporary) window.setTimeout(() => URL.revokeObjectURL(href), 60_000)
}

export async function openWebFile(path: string, name: string) {
  const mime = webMime(name)
  if (!/^(image\/|video\/|application\/pdf$)/.test(mime)) return downloadWebFile(path, name)
  const tab = window.open('about:blank', '_blank')
  if (!tab) return downloadWebFile(path, name)
  try {
    tab.opener = null
    const href = URL.createObjectURL((await readWebBlob(path)).slice(0, undefined, mime))
    tab.location.href = mime === 'application/pdf' ? href + '#view=Fit' : href
    const cleanup = window.setInterval(() => {
      if (!tab.closed) return
      window.clearInterval(cleanup)
      URL.revokeObjectURL(href)
    }, 5000)
  } catch (error) { tab.close(); throw error }
}

export function webShareText(url: string, title?: string, text?: string) {
  return [title, text, url].filter(Boolean).join('\n')
}

export async function shareWebPage(title: string, url = window.location.href, text?: string) {
  if (typeof navigator.share === 'function') {
    try { await navigator.share({ title, text, url }); return }
    catch (error) { if ((error as Error)?.name === 'AbortError') return }
  }
  const data = text ? webShareText(url, title, text) : url
  try { await uni.setClipboardData({ data }); return }
  catch { uni.showModal({ title: text ? '分享文案和链接' : '复制网页链接', content: data, showCancel: false }) }
}
