import { exportCanvasToTempFile, getExportCanvasNode, getFileSize, loadCanvasImage } from '@/utils/canvas'
import { decodeBase64, readBytes, type InputFile } from '@/utils/files'
import { isWeb, releaseWebUrl } from '@/utils/web-files'
import { convertOnline } from './service'
import { jpegAt300Dpi, sheetPlan } from './id-photo-layout'

export const backgrounds = [
  { key: 'white', name: '白', color: '#ffffff' },
  { key: 'blue', name: '蓝', color: '#438fda' },
  { key: 'red', name: '红', color: '#ec303d' },
  { key: 'light-blue', name: '浅蓝', color: '#adddf2' },
  { key: 'gray', name: '浅灰', color: '#edf1f5' },
  { key: 'gradient', name: '渐变蓝', color: '#438fda' },
  { key: 'clear', name: '透明', color: 'transparent' },
] as const

export type Background = typeof backgrounds[number]['key']
type Size = { width: number; height: number }
type Output = Size & { path: string; name: string; bytes: number; format: 'jpg' | 'png' }

const canvasSelector = '#id-photo-export'

function writeTemporary(bytes: Uint8Array, format: Output['format']): Promise<string> {
  const data = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer
  if (isWeb) return Promise.resolve(URL.createObjectURL(new Blob([data], { type: format === 'jpg' ? 'image/jpeg' : 'image/png' })))
  const path = wx.env.USER_DATA_PATH + '/id-photo-temp-' + Date.now() + '-' + Math.random().toString(36).slice(2) + '.' + format
  return new Promise((resolve, reject) => wx.getFileSystemManager().writeFile({
    filePath: path, data, success: () => resolve(path), fail: reject,
  }))
}

export function releasePortraitPath(path?: string) {
  if (isWeb) releaseWebUrl(path)
  else if (path?.startsWith(wx.env.USER_DATA_PATH + '/id-photo-temp-')) {
    wx.getFileSystemManager().unlink({ filePath: path, fail: () => {} })
  }
}

export async function extractPortrait(file: InputFile) {
  const reply = await convertOnline('id-photo-matte', file, {}, {
    title: '自动去背',
    content: '照片将发送到去背服务进行处理。选择「取消」可继续使用原图模式。',
  })
  if (!reply) return ''
  if (!reply.data) throw new Error('去背未返回图片，请重试或使用原图')
  return writeTemporary(decodeBase64(reply.data), 'png')
}

export async function renderPortrait(source: string, width: number, height: number, alignment: number, background: Background | null): Promise<Output> {
  const { canvas, ctx } = await getExportCanvasNode(canvasSelector)
  const image = await loadCanvasImage(canvas, source)
  const format = background === 'clear' ? 'png' : 'jpg'
  canvas.width = width
  canvas.height = height
  if (format === 'jpg') {
    ctx.fillStyle = backgrounds.find(option => option.key === background)?.color ?? '#ffffff'
    if (background === 'gradient') {
      const gradient = ctx.createLinearGradient(0, 0, 0, height)
      gradient.addColorStop(0, '#82b9fa')
      gradient.addColorStop(1, '#2367ba')
      ctx.fillStyle = gradient
    }
    ctx.fillRect(0, 0, width, height)
  }
  const coverScale = Math.max(width / image.width, height / image.height)
  const zoom = 1 + alignment * 0.12
  const scale = coverScale * zoom
  const cropWidth = width / scale
  const cropHeight = height / scale
  const sourceTop = (image.height - cropHeight) * alignment
  ctx.drawImage(image as unknown as CanvasImageSource, (image.width - cropWidth) / 2, sourceTop,
    cropWidth, cropHeight, 0, 0, width, height)
  const path = await exportCanvasToTempFile(canvas, { width, height, fileType: format })
  try {
    return { path, name: '证件照-' + width + 'x' + height + '.' + format, width, height, format, bytes: await getFileSize(path) }
  } catch (error) {
    releasePortraitPath(path)
    throw error
  }
}

export async function renderSheet(photo: Output, paper: Size): Promise<Output> {
  const plan = sheetPlan(photo, paper)
  if (!plan.count) throw new Error('该规格超出相纸范围，请调整规格或相纸')
  const { canvas, ctx } = await getExportCanvasNode(canvasSelector)
  const image = await loadCanvasImage(canvas, photo.path)
  canvas.width = plan.width
  canvas.height = plan.height
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, plan.width, plan.height)
  for (let row = 0; row < plan.rows; row++) {
    for (let column = 0; column < plan.columns; column++) {
      const x = plan.left + column * (photo.width + plan.gap)
      const y = plan.top + row * (photo.height + plan.gap)
      ctx.drawImage(image as unknown as CanvasImageSource, x, y, photo.width, photo.height)
    }
  }
  const encoded = await exportCanvasToTempFile(canvas, { width: plan.width, height: plan.height, fileType: 'jpg' })
  try {
    const bytes = jpegAt300Dpi(await readBytes(encoded))
    const path = await writeTemporary(bytes, 'jpg')
    return { path, name: '证件照排版-' + plan.count + '张.jpg', width: plan.width, height: plan.height, format: 'jpg', bytes: bytes.length }
  } finally {
    releasePortraitPath(encoded)
  }
}

export function printSheet(sheet: Output) {
  const tab = window.open('', '_blank', 'width=780,height=800')
  if (!tab) throw new Error('请允许弹出窗口后再打印')
  tab.opener = null
  tab.document.title = sheet.name
  const style = tab.document.createElement('style')
  const width = sheet.width / 300
  const height = sheet.height / 300
  style.textContent = '@page{size:' + width + 'in ' + height + 'in;margin:0}body{margin:0}img{display:block;width:' + width + 'in;height:' + height + 'in}'
  tab.document.head.append(style)
  const img = tab.document.createElement('img')
  img.alt = '证件照排版'
  img.onload = () => { tab.focus(); tab.print() }
  img.onerror = () => { tab.document.body.textContent = '排版图读取失败，请重新生成后打印。' }
  img.src = sheet.path
  tab.document.body.append(img)
}
