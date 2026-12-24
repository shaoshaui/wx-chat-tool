import { isWeb } from './web-files'

// uni-app can expose a compatibility wx object on H5; it is not the native SDK.
const native = isWeb || typeof wx === 'undefined' ? undefined : wx

export const userDataEnv = native?.env
export const createSelectorQuery = native?.createSelectorQuery?.bind(native) ?? uni.createSelectorQuery
export const getFileSystemManager = native?.getFileSystemManager?.bind(native) ?? uni.getFileSystemManager

function fromCanvas(options: Record<string, unknown>) {
  const canvas = options.canvas as (HTMLCanvasElement & { toBlob?: HTMLCanvasElement['toBlob'] }) | undefined
  if (!isWeb || !canvas?.toBlob) return
  const type = options.fileType === 'jpg' ? 'image/jpeg' : 'image/png'
  return new Promise<CanvasOutput>((resolve, reject) => {
    canvas.toBlob(blob => {
      if (blob) resolve({ tempFilePath: URL.createObjectURL(blob) })
      else reject(new Error('图片导出失败'))
    }, type, typeof options.quality === 'number' ? options.quality : undefined)
  })
}
export function wxAsync<T>(method: string, options: Record<string, unknown> = {}): Promise<T> {
  return new Promise((success, fail) => {
    const fn = (native as unknown as Record<string, Function> | undefined)?.[method]
    if (!fn) return fail(new Error('请在支持此功能的微信版本中打开'))
    fn.call(native, { ...options, success, fail })
  })
}

interface CanvasOutput {
  tempFilePath: string
}
export function canvasToTempFilePath(options: Record<string, unknown> & { success: (value: CanvasOutput) => void }): void
export function canvasToTempFilePath(options: Record<string, unknown>): Promise<CanvasOutput>
export function canvasToTempFilePath(options: Record<string, unknown>) {
  if (isWeb) {
    const output = fromCanvas(options)
      ?? Promise.reject(new Error('浏览器画布未就绪，请重试'))
    if (typeof options.success === 'function') {
      output.then(options.success as (value: CanvasOutput) => void, options.fail as ((reason: unknown) => void) | undefined)
      return
    }
    return output
  }
  const callbackOptions = options as unknown as UniApp.CanvasToTempFilePathOptions
  if (typeof options.success === 'function') {
    if (native?.canvasToTempFilePath) native.canvasToTempFilePath(callbackOptions as WechatMiniprogram.CanvasToTempFilePathOption)
    else uni.canvasToTempFilePath(callbackOptions)
    return
  }
  return wxAsync<CanvasOutput>('canvasToTempFilePath', options)
}

export async function getFileInfo(options: { filePath: string }) {
  if (typeof native?.getFileSystemManager === 'function') {
    const stats = native.getFileSystemManager().statSync(options.filePath) as WechatMiniprogram.Stats
    return { size: stats.size }
  }
  if (isWeb) {
    const response = await fetch(options.filePath)
    if (!response.ok) throw new Error('无法读取文件')
    return { size: (await response.blob()).size }
  }
  return wxAsync<{ size: number }>('getFileInfo', options)
}

export function getVideoInfo(options: { src: string }) {
  return wxAsync<WechatMiniprogram.GetVideoInfoSuccessCallbackResult>('getVideoInfo', options)
}

export function compressVideo(options: Record<string, unknown>) {
  return wxAsync<WechatMiniprogram.CompressVideoSuccessCallbackResult>('compressVideo', options)
}
