import { applyPalette, GIFEncoder, quantize } from 'gifenc'
// #ifdef H5
import { isWeb } from '@/utils/web-files'
import { gifFromWebVideo, trimWebVideo } from '@/utils/web-video'
// #endif
import { wxAsync } from '@/utils/wechat'

export function trimVideo(path: string, start?: number, end?: number): Promise<{ tempFilePath: string; name?: string }> {
  // #ifdef H5
  if (isWeb) return trimWebVideo(path, start, end)
  // #endif
  return wxAsync<WechatMiniprogram.OpenVideoEditorSuccessCallbackResult>('openVideoEditor', { filePath: path })
}

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))
function resizeRgba(frame: WechatMiniprogram.FrameDataOptions, width: number, height: number) {
  const source = new Uint8Array(frame.data)
  if (source.length !== frame.width * frame.height * 4) throw new Error('此设备返回的视频帧格式暂不支持，请换用支持本地解码的设备')
  const result = new Uint8Array(width * height * 4)
  for (let y = 0; y < height; y++) {
    const row = Math.floor(y * frame.height / height) * frame.width
    for (let x = 0; x < width; x++) {
      const from = (row + Math.floor(x * frame.width / width)) * 4
      const into = (y * width + x) * 4
      result[into] = source[from]
      result[into + 1] = source[from + 1]
      result[into + 2] = source[from + 2]
      result[into + 3] = 255
    }
  }
  return result
}

export async function videoGif(path: string, start: number, end: number) {
  // #ifdef H5
  if (isWeb) return gifFromWebVideo(path, start, end)
  // #endif
  if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || start >= end || end - start > 12) {
    throw new Error('请输入有效起止时间，每次最多生成 12 秒 GIF')
  }
  if (typeof wx === 'undefined' || typeof wx.createVideoDecoder !== 'function') {
    throw new Error('请在支持本地视频解码的微信手机端操作')
  }
  const decoder = wx.createVideoDecoder()
  const encoder = GIFEncoder()
  const interval = 125
  try {
    let ended = false
    decoder.on('ended', () => { ended = true })
    await decoder.start({ source: path, mode: 0, abortAudio: true })
    if (start > 0) {
      ended = false
      await decoder.seek(Math.round(start * 1000))
    }
    const maximumFrames = Math.ceil((end - start) * 1000 / interval)
    const deadline = Date.now() + maximumFrames * interval + 5000
    let width = 0, height = 0, encoded = 0
    while (encoded < maximumFrames && Date.now() < deadline) {
      const frame = decoder.getFrameData()
      if (frame?.data && frame.width && frame.height) {
        if (!width) {
          const scale = Math.min(1, 360 / Math.max(frame.width, frame.height))
          width = Math.max(1, Math.round(frame.width * scale))
          height = Math.max(1, Math.round(frame.height * scale))
        }
        const pixels = resizeRgba(frame, width, height)
        const palette = quantize(pixels, 128)
        encoder.writeFrame(applyPalette(pixels, palette), width, height, { palette, delay: interval, repeat: 0 })
        encoded++
      } else if (ended) break
      await wait(frame?.data ? interval : 35)
    }
    if (!encoded) throw new Error('无法解码选中的视频，请选择手机可播放的视频')
    encoder.finish()
    return encoder.bytes()
  } finally {
    try { await decoder.remove() } catch { /* The decoder is already released. */ }
  }
}
