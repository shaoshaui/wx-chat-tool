import { strFromU8, unzipSync, zipSync } from 'fflate'
import { readBytes, type InputFile } from '@/utils/files'
import { exportCanvasToTempFile, exportCanvasToTempFileWithinSize, getExportCanvasNode, loadCanvasImage } from '@/utils/canvas'
import { releaseWebUrl } from '@/utils/web-files'

// #ifndef H5
import { PDFDocument as StaticPDFDocument } from 'pdf-lib'
// #endif

async function loadPdfLib(): Promise<typeof import('pdf-lib')> {
  // #ifdef H5
  return import('pdf-lib')
  // #endif

  // #ifndef H5
  return { PDFDocument: StaticPDFDocument } as typeof import('pdf-lib')
  // #endif
}

async function readCanvasExport(path: string) {
  try { return await readBytes(path) }
  finally { releaseWebUrl(path) }
}

const a4 = [595.28, 841.89] as const
export function pageNumbers(text: string, count: number) {
  if (!text.trim()) throw new Error('请输入页码，例如 1,3-5')
  const pages = new Set<number>()
  for (const piece of text.replace(/，/g, ',').split(',')) {
    const match = /^\s*(\d+)\s*(?:-\s*(\d+)\s*)?$/.exec(piece)
    if (!match) throw new Error('页码格式有误，例如 1,3-5')
    const left = Number(match[1])
    const right = Number(match[2] ?? match[1])
    if (left < 1 || right < left || right > count) throw new Error('页码超出范围（共 ' + count + ' 页）')
    for (let page = left; page <= right; page++) pages.add(page - 1)
  }
  return [...pages]
}
export async function copyPdf(files: InputFile[], range?: string) {
  const { PDFDocument } = await loadPdfLib()
  const result = await PDFDocument.create()
  for (const file of files) {
    const bytes = await readBytes(file.path)
    const src = await PDFDocument.load(bytes)
    const indexes = range === undefined ? src.getPageIndices() : pageNumbers(range, src.getPageCount())
    for (const page of await result.copyPages(src, indexes)) result.addPage(page)
  }
  return result.save({ useObjectStreams: false })
}

export async function picturesPdf(files: InputFile[]) {
  const { PDFDocument } = await loadPdfLib()
  const pdf = await PDFDocument.create()
  const { canvas, ctx } = await getExportCanvasNode('#officeCanvas')
  for (const file of files) {
    const image = await loadCanvasImage(canvas, file.path)
    const scale = Math.min(1, 1800 / Math.max(image.width, image.height))
    canvas.width = Math.max(1, Math.round(image.width * scale))
    canvas.height = Math.max(1, Math.round(image.height * scale))
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(image as unknown as CanvasImageSource, 0, 0, canvas.width, canvas.height)
    const jpg = await exportCanvasToTempFile(canvas, { width: canvas.width, height: canvas.height })
    const embedded = await pdf.embedJpg(await readCanvasExport(jpg))
    const page = pdf.addPage(image.width > image.height ? [a4[1], a4[0]] : [...a4])
    const size = page.getSize()
    const dims = embedded.scaleToFit(size.width - 36, size.height - 36)
    page.drawImage(embedded, { x: (size.width - dims.width) / 2, y: (size.height - dims.height) / 2, ...dims })
  }
  return pdf.save({ useObjectStreams: false })
}

function decodeEntities(text: string) {
  const names: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }
  return text.replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (source, value: string) => {
    if (!value.startsWith('#')) return names[value] ?? source
    const code = value.startsWith('#x') ? parseInt(value.slice(2), 16) : Number(value.slice(1))
    return code <= 0x10ffff ? String.fromCodePoint(code) : source
  })
}

interface WordLine { text: string; size: number; bold: boolean; align: CanvasTextAlign }
export function docxLines(data: Uint8Array): WordLine[] {
  const files = unzipSync(data, { filter: entry => entry.name === 'word/document.xml' && entry.originalSize <= 4 * 1024 * 1024 })
  if (!files['word/document.xml']) throw new Error('无法读取 DOCX 正文，请检查文件格式')
  const xml = strFromU8(files['word/document.xml'])
  const paragraphs = xml.match(/<w:p[\s>][\s\S]*?<\/w:p>/g) ?? []
  return paragraphs.map(paragraph => {
    const text = [...paragraph.matchAll(/<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>|<w:(br|tab)\b[^>]*\/>/g)]
      .map(match => match[2] === 'br' ? '\n' : match[2] === 'tab' ? '    ' : decodeEntities(match[1])).join('')
    const size = Number(paragraph.match(/<w:sz\s+w:val="(\d+)"/)?.[1] ?? 22)
    const alignment = paragraph.match(/<w:jc\s+w:val="(center|right|left)"/)?.[1]
    return { text, size: Math.min(54, Math.max(13, size)), bold: /<w:b\s*\/>/.test(paragraph), align: (alignment ?? 'left') as CanvasTextAlign }
  })
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, width: number) {
  const result: string[] = []
  for (const part of text.split('\n')) {
    let line = ''
    for (const char of part) {
      if (line && ctx.measureText(line + char).width > width) {
        result.push(line)
        line = ''
      }
      line += char
    }
    result.push(line)
  }
  return result
}
export async function wordPdf(file: InputFile) {
  const { PDFDocument } = await loadPdfLib()
  const lines = docxLines(await readBytes(file.path))
  const { canvas, ctx } = await getExportCanvasNode('#officeCanvas')
  canvas.width = 1050
  canvas.height = 1485
  const margin = 80
  const pdf = await PDFDocument.create()
  const clear = () => {
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.fillStyle = '#191919'
    ctx.textBaseline = 'top'
  }
  const appendPage = async () => {
    if (pdf.getPageCount() >= 40) throw new Error('本地版每次最多导出 40 页')
    const jpg = await exportCanvasToTempFile(canvas, { width: canvas.width, height: canvas.height })
    const image = await pdf.embedJpg(await readCanvasExport(jpg))
    pdf.addPage([...a4]).drawImage(image, { x: 0, y: 0, width: a4[0], height: a4[1] })
  }
  let y = margin
  clear()
  for (const line of lines) {
    ctx.font = (line.bold ? 'bold ' : '') + line.size + 'px sans-serif'
    const height = Math.ceil(line.size * 1.65)
    for (const row of wrapText(ctx, line.text, canvas.width - 2 * margin)) {
      if (y + height > canvas.height - margin) {
        await appendPage()
        clear()
        y = margin
      }
      ctx.textAlign = line.align
      const x = line.align === 'center' ? canvas.width / 2 : line.align === 'right' ? canvas.width - margin : margin
      ctx.fillText(row, x, y)
      y += height
    }
    y += 8
  }
  await appendPage()
  return pdf.save({ useObjectStreams: false })
}
export async function zipFiles(inputs: InputFile[]) {
  const entries: Record<string, Uint8Array> = Object.create(null)
  for (const { name, path } of inputs) {
    const safe = name.replace(/[\\/:*?"<>|\x00-\x1f]/g, '_').replace(/^\.+$/, '_') || '文件'
    let filename = safe
    let suffix = 1
    while (entries[filename]) filename = suffix++ + '_' + safe
    entries[filename] = await readBytes(path)
  }
  return zipSync(entries, { level: 5 })
}

export async function imageOutput(mode: string, files: InputFile[], format: 'jpg' | 'png', size: number[]) {
  const { canvas, ctx } = await getExportCanvasNode('#officeCanvas')
  if (mode === 'collage') {
    const cell = 640
    const gap = 10
    canvas.width = 2 * cell + 3 * gap
    canvas.height = Math.ceil(files.length / 2) * (cell + gap) + gap
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    for (let i = 0; i < files.length; i++) {
      const image = await loadCanvasImage(canvas, files[i].path)
      drawCover(ctx, image, gap + (i % 2) * (cell + gap), gap + Math.floor(i / 2) * (cell + gap), cell, cell)
    }
  } else {
    const image = await loadCanvasImage(canvas, files[0].path)
    const scale = Math.min(1, 3600 / Math.max(image.width, image.height))
    canvas.width = mode === 'id-photo' ? size[0] : Math.max(1, Math.round(image.width * scale))
    canvas.height = mode === 'id-photo' ? size[1] : Math.max(1, Math.round(image.height * scale))
    if (format === 'jpg') {
      ctx.fillStyle = '#fff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
    }
    drawCover(ctx, image, 0, 0, canvas.width, canvas.height)
  }
  const output = await exportCanvasToTempFileWithinSize(canvas, {
    width: canvas.width,
    height: canvas.height,
    fileType: format,
    quality: 0.92,
  })
  return output.path
}
function drawCover(ctx: CanvasRenderingContext2D, image: Awaited<ReturnType<typeof loadCanvasImage>>, x: number, y: number, width: number, height: number) {
  const scale = Math.max(width / image.width, height / image.height)
  const sw = width / scale
  const sh = height / scale
  ctx.drawImage(image as unknown as CanvasImageSource, (image.width - sw) / 2, (image.height - sh) / 2, sw, sh, x, y, width, height)
}
