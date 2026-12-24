import { canvasToTempFilePath, createSelectorQuery, getFileInfo } from '@/utils/wechat'

export type CanvasNode = {
  width: number
  height: number
  getContext: (type: '2d') => CanvasRenderingContext2D
  createImage: () => {
    src: string
    width: number
    height: number
    onload: (() => void) | null
    onerror: ((err?: unknown) => void) | null
  }
}

function webCanvasContext(canvas: HTMLCanvasElement | null | undefined) {
  const ctx = canvas?.getContext('2d')
  if (!canvas || !ctx) throw new Error('画布尚未就绪，请重试')
  const node = Object.assign(canvas, { createImage: () => new Image() }) as unknown as CanvasNode
  return { canvas: node, ctx }
}

export async function getExportCanvasNode(selector: string) {
  // Export dimensions are bitmap pixels. A uni-app DOM canvas enables its own
  // DPR scaling on the context, which crops a bitmap sized explicitly by us.
  if (typeof document !== 'undefined') return webCanvasContext(document.createElement('canvas'))
  return getCanvasNode(selector)
}

export function getCanvasNode(selector: string): Promise<{ canvas: CanvasNode; ctx: CanvasRenderingContext2D }> {
  if (typeof document !== 'undefined') {
    // H5 keeps earlier pages mounted in the route stack; their IDs may match.
    const hosts = document.querySelectorAll(selector)
    const host = hosts[hosts.length - 1]
    const canvas = host instanceof HTMLCanvasElement ? host : host?.querySelector('canvas')
    try { return Promise.resolve(webCanvasContext(canvas)) }
    catch (error) { return Promise.reject(error) }
  }
  return new Promise((resolve, reject) => {
    createSelectorQuery()
      .select(selector)
      .fields({ node: true, size: true }, () => {})
      .exec((res) => {
        const canvas = res?.[0]?.node as CanvasNode | undefined
        if (!canvas) {
          reject(new Error('canvas not found'))
          return
        }
        resolve({ canvas, ctx: canvas.getContext('2d') })
      })
  })
}

export function loadCanvasImage(canvas: CanvasNode, src: string) {
  return new Promise<ReturnType<CanvasNode['createImage']>>((resolve, reject) => {
    const image = canvas.createImage()
    image.onload = () => resolve(image)
    image.onerror = reject
    image.src = src
  })
}

export async function getFileSize(filePath: string, fallbackSize?: number): Promise<number> {
  if (fallbackSize) return fallbackSize
  const info = await getFileInfo({ filePath })
  return (info as { size: number }).size || 0
}

export function exportCanvasToTempFile(
  canvas: CanvasNode,
  options: {
    width: number
    height: number
    fileType?: 'jpg' | 'png'
    quality?: number
  },
): Promise<string> {
  const fileType = options.fileType || 'jpg'
  return new Promise((resolve, reject) => {
    canvasToTempFilePath({
      canvas: canvas as any,
      destWidth: options.width,
      destHeight: options.height,
      fileType,
      quality: fileType === 'jpg' ? options.quality ?? 0.92 : 1,
      success: (res: { tempFilePath: string }) => resolve(res.tempFilePath),
      fail: reject,
    } as any)
  })
}

export const MAX_LOCAL_IMAGE_BYTES = 12 * 1024 * 1024
export const JPG_QUALITY_THRESHOLD_BYTES = 5 * 1024 * 1024

/**
 * Export an image without changing its bitmap dimensions. JPG quality starts
 * reducing after 5 MB and must remain within the local 12 MB budget.
 */
export async function exportCanvasToTempFileWithinSize(
  canvas: CanvasNode,
  options: {
    width: number
    height: number
    fileType?: 'jpg' | 'png'
    quality?: number
  },
  maxBytes = MAX_LOCAL_IMAGE_BYTES,
): Promise<{ path: string; size: number }> {
  const fileType = options.fileType || 'jpg'
  const initialQuality = fileType === 'jpg' ? options.quality ?? 0.92 : 1
  const qualityThreshold = fileType === 'jpg'
    ? Math.min(maxBytes, JPG_QUALITY_THRESHOLD_BYTES)
    : maxBytes
  const qualities = fileType === 'jpg'
    ? [...new Set([initialQuality, 0.88, 0.8, 0.72, 0.64, 0.56, 0.48, 0.4, 0.32, 0.24, 0.16, 0.1])]
    : [1]
  let smallest: { path: string; size: number } | undefined

  for (const quality of qualities) {
    const path = await exportCanvasToTempFile(canvas, { ...options, fileType, quality })
    const size = await getFileSize(path)
    if (!smallest || size < smallest.size) smallest = { path, size }
    if (size <= qualityThreshold) return { path, size }
  }

  if (smallest && smallest.size <= maxBytes) return smallest
  throw new Error(`图片导出后超过 ${Math.round(maxBytes / 1024 / 1024)} MB，请减少图片内容后重试`)
}

/** 与原生工具页一致的体积文案 */
export function formatFileSize(size?: number): string {
  if (!size) return '--'
  if (size >= 1024 * 1024) return `${(size / 1024 / 1024).toFixed(2)} MB`
  return `${(size / 1024).toFixed(1)} KB`
}
