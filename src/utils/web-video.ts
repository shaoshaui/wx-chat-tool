import { applyPalette, GIFEncoder, quantize } from 'gifenc'
import { finalizeStreamingWebm } from './web-video-webm'

export type WebVideoMetadata = { width: number; height: number; duration: number }
export type WebVideoQuality = 'high' | 'medium' | 'low'
export type WebVideoResult = WebVideoMetadata & {
  tempFilePath: string
  name: string
  mimeType: string
  size: number
}
type ProcessingOptions = { signal?: AbortSignal; onProgress?: (progress: number) => void }
export type WebVideoCompressOptions = ProcessingOptions & { quality: WebVideoQuality; inputSize?: number }

export const WEB_VIDEO_MAX_DURATION = 600
const LOAD_TIMEOUT = 12000
const MAX_OUTPUT_SIZE = 128 * 1024 * 1024
const MAX_GIF_DURATION = 12
const GIF_INTERVAL = 125
const VIDEO_TYPES = ['video/mp4', 'video/webm;codecs=vp8,opus', 'video/webm;codecs=vp9,opus', 'video/webm']

const presets = {
  high: { edge: 1920, fps: 30, density: 0.11, max: 6000000, min: 220000, audio: 128000, ratio: 0.86 },
  medium: { edge: 1280, fps: 24, density: 0.082, max: 3200000, min: 150000, audio: 96000, ratio: 0.68 },
  low: { edge: 854, fps: 20, density: 0.065, max: 1350000, min: 90000, audio: 64000, ratio: 0.47 },
} as const

function abortError() { return new DOMException('已取消视频处理', 'AbortError') }
function checkAborted(signal?: AbortSignal) { if (signal?.aborted) throw abortError() }

export function resolveWebVideoRange(duration: number, start = 0, end = duration, maxLength = WEB_VIDEO_MAX_DURATION) {
  if (!Number.isFinite(duration) || duration <= 0 ||
    !Number.isFinite(start) || !Number.isFinite(end) || start < 0 || end <= start) {
    throw new Error('请输入有效的起止时间，结束时间必须晚于开始时间')
  }
  if (start >= duration || end > duration + 0.02) throw new Error('结束时间不能超出视频时长')
  const clampedEnd = Math.min(end, duration)
  const length = clampedEnd - start
  if (length > maxLength + 1e-6) {
    throw new Error(`本地每次最多处理 ${maxLength >= 60 ? `${maxLength / 60} 分钟` : `${maxLength} 秒`}视频`)
  }
  return { start, end: clampedEnd, length }
}

function fitDimensions(width: number, height: number, maxEdge: number, multiple = 1) {
  const scale = Math.min(1, maxEdge / Math.max(width, height))
  const fit = (dimension: number) => Math.max(multiple, Math.floor(dimension * scale / multiple) * multiple)
  return { width: fit(width), height: fit(height) }
}

export function webVideoQualitySettings(metadata: WebVideoMetadata, quality: WebVideoQuality, inputSize?: number) {
  const preset = presets[quality]
  const dimensions = fitDimensions(metadata.width, metadata.height, preset.edge, 2)
  const { fps } = preset
  const estimate = inputSize && metadata.duration > 0 ? inputSize * 8 / metadata.duration : 0
  const audioBitsPerSecond = estimate
    ? Math.max(32000, Math.round(Math.min(preset.audio, estimate * preset.ratio * 0.3)))
    : preset.audio
  const nominal = Math.min(preset.max, dimensions.width * dimensions.height * fps * preset.density)
  const budget = estimate ? estimate * preset.ratio - audioBitsPerSecond : nominal
  const videoBitsPerSecond = Math.round(Math.max(preset.min, Math.min(nominal, budget)))
  return { ...dimensions, fps, audioBitsPerSecond, videoBitsPerSecond }
}

export function webVideoOutputFormat(mime: string) {
  const mimeType = mime.split(';', 1)[0].trim().toLowerCase()
  if (mimeType === 'video/mp4') return { mimeType, extension: 'mp4' }
  if (mimeType === 'video/webm') return { mimeType, extension: 'webm' }
  throw new Error('浏览器未返回可用的 MP4 或 WebM 视频格式')
}

function createVideo() {
  const video = document.createElement('video')
  video.preload = 'auto'
  video.playsInline = true
  return video
}

function releaseVideo(video: HTMLVideoElement) {
  video.pause()
  video.removeAttribute('src')
  video.load()
}

function waitForVideo(
  video: HTMLVideoElement,
  events: string[],
  ready: () => boolean,
  signal?: AbortSignal,
  timeout = LOAD_TIMEOUT,
) {
  return new Promise<void>((resolve, reject) => {
    const cleanup = () => {
      clearTimeout(timer)
      events.forEach(event => video.removeEventListener(event, check))
      video.removeEventListener('error', onError)
      signal?.removeEventListener('abort', onAbort)
    }
    const fail = (error: Error) => { cleanup(); reject(error) }
    const onError = () => fail(new Error('浏览器无法读取此视频，请选择可播放的本地视频'))
    const onAbort = () => fail(abortError())
    const check = () => {
      if (signal?.aborted) onAbort()
      else if (video.error) onError()
      else if (ready()) { cleanup(); resolve() }
    }
    const timer = setTimeout(() => fail(new Error('读取视频超时，请重试或换用更短的视频')), timeout)
    events.forEach(event => video.addEventListener(event, check))
    video.addEventListener('error', onError)
    signal?.addEventListener('abort', onAbort, { once: true })
    check()
  })
}

async function loadVideo(video: HTMLVideoElement, path: string, signal?: AbortSignal): Promise<WebVideoMetadata> {
  checkAborted(signal)
  video.src = path
  await waitForVideo(video, ['loadedmetadata'], () => video.readyState >= 1, signal)
  // Some browser-recorded local WebM files do not declare a duration. Seeking
  // to the end of the local Blob lets the decoder discover the last timestamp.
  if (video.duration === Infinity && path.startsWith('blob:')) {
    video.currentTime = 1e9
    await waitForVideo(video, ['durationchange', 'seeked'], () => Number.isFinite(video.duration), signal)
  }
  const { videoWidth: width, videoHeight: height, duration } = video
  if (!width || !height || !Number.isFinite(duration) || duration <= 0) {
    throw new Error('无法读取视频尺寸或时长，请选择具有完整时长的本地视频')
  }
  return { width, height, duration }
}

export async function readWebVideoMetadata(path: string, signal?: AbortSignal): Promise<WebVideoMetadata> {
  const video = createVideo()
  try { return await loadVideo(video, path, signal) }
  finally { releaseVideo(video) }
}

async function seekVideo(video: HTMLVideoElement, time: number, signal?: AbortSignal, timeout?: number) {
  checkAborted(signal)
  if (Math.abs(video.currentTime - time) > 0.0001) video.currentTime = time
  await waitForVideo(video, ['seeked', 'loadeddata', 'canplay'], () => !video.seeking && video.readyState >= 2, signal, timeout)
}

function waitForPromise(promise: Promise<void>, signal?: AbortSignal, timeoutMessage = '无法启动浏览器音频，请在当前页面重新点击开始') {
  return new Promise<void>((resolve, reject) => {
    const cleanup = () => { clearTimeout(timer); signal?.removeEventListener('abort', cancel) }
    const cancel = () => { cleanup(); reject(abortError()) }
    const timer = setTimeout(() => {
      cleanup()
      reject(new Error(timeoutMessage))
    }, LOAD_TIMEOUT)
    promise.then(
      () => { cleanup(); resolve() },
      error => { cleanup(); reject(error) },
    )
    signal?.addEventListener('abort', cancel, { once: true })
    if (signal?.aborted) cancel()
  })
}

function startRecorder(stream: MediaStream, settings: MediaRecorderOptions) {
  for (const mimeType of VIDEO_TYPES) {
    if (!MediaRecorder.isTypeSupported(mimeType)) continue
    try {
      const recorder = new MediaRecorder(stream, { ...settings, mimeType })
      recorder.start(1000)
      return recorder
    } catch { /* The browser advertised this format but could not start it. */ }
  }
  throw new Error('浏览器无法编码 MP4 或 WebM 视频，请尝试较低质量或换用其他浏览器')
}

async function recordVideo(
  video: HTMLVideoElement,
  draw: () => void,
  stream: MediaStream,
  range: ReturnType<typeof resolveWebVideoRange>,
  settings: ReturnType<typeof webVideoQualitySettings>,
  { signal, onProgress }: ProcessingOptions,
) {
  checkAborted(signal)
  if (document.hidden) throw new Error('视频处理需要保持此页面可见')
  // Don't encode the paused frame and silent audio while playback is starting.
  try { await waitForPromise(video.play(), signal, '启动视频播放超时，请重试') }
  catch (error) {
    if (signal?.aborted) throw error
    throw new Error('浏览器未能播放视频，请在当前页面重新点击开始')
  }
  if (document.hidden) throw new Error('视频处理需要保持此页面可见')
  const { audioBitsPerSecond, videoBitsPerSecond } = settings
  const recorder = startRecorder(stream, { audioBitsPerSecond, videoBitsPerSecond })
  return new Promise<{ chunks: Blob[]; mime: string }>((resolve, reject) => {
    const chunks: Blob[] = []
    let resultBytes = 0
    let raf = 0
    let frameIndex = -1
    let lastProgress = -1
    let lastTime = video.currentTime
    let lastMove = performance.now()
    let finishing = false
    let settled = false
    const watchdog = setTimeout(() => fail(new Error('视频处理超时，请尝试更短的片段')), (range.length + 18) * 1000)
    let stopTimer: ReturnType<typeof setTimeout> | undefined

    function cleanup() {
      settled = true
      cancelAnimationFrame(raf)
      clearTimeout(watchdog)
      clearTimeout(stopTimer)
      document.removeEventListener('visibilitychange', onVisibility)
      signal?.removeEventListener('abort', onAbort)
      video.removeEventListener('ended', finish)
      video.removeEventListener('error', onError)
      recorder.ondataavailable = null
      recorder.onerror = null
      recorder.onstop = null
      video.pause()
    }
    function fail(error: Error) {
      if (settled) return
      cleanup()
      if (recorder.state !== 'inactive') {
        try { recorder.stop() } catch { /* Recording is already released. */ }
      }
      reject(error)
    }
    function onVisibility() { if (document.hidden) fail(new Error('页面切换到后台，已停止视频处理，返回后请重试')) }
    function onAbort() { fail(abortError()) }
    function onError() { fail(new Error('浏览器无法继续解码视频')) }
    function finish() {
      if (settled || finishing) return
      if (video.currentTime < range.end - 0.12) return onError()
      finishing = true
      cancelAnimationFrame(raf)
      video.pause()
      try { recorder.stop() }
      catch { return fail(new Error('无法完成视频编码')) }
      stopTimer = setTimeout(() => fail(new Error('视频导出超时，请重试')), LOAD_TIMEOUT)
    }
    function tick(now: number) {
      if (settled || finishing) return
      const position = video.currentTime
      if (position >= range.end || video.ended) { finish(); return }
      if (position > lastTime) { lastTime = position; lastMove = now }
      else if (now - lastMove > LOAD_TIMEOUT) { fail(new Error('视频播放停滞，请重试')); return }
      const seconds = Math.max(0, position - range.start)
      const index = Math.floor(seconds * settings.fps)
      try {
        if (index !== frameIndex) { draw(); frameIndex = index }
        const progress = Math.floor(seconds * 100 / range.length)
        if (progress !== lastProgress) { onProgress?.(progress); lastProgress = progress }
      } catch {
        fail(new Error('浏览器无法读取视频画面'))
        return
      }
      raf = requestAnimationFrame(tick)
    }

    recorder.ondataavailable = ({ data }) => {
      if (!data.size) return
      resultBytes += data.size
      if (resultBytes > MAX_OUTPUT_SIZE) { fail(new Error('生成的视频过大，请尝试更短的片段或更低质量')); return }
      chunks.push(data)
    }
    recorder.onerror = () => fail(new Error('浏览器视频编码失败，请尝试更低质量或换用其他浏览器'))
    recorder.onstop = () => {
      if (!finishing || !chunks.length) { fail(new Error('未生成视频，请尝试更长的片段或换用其他浏览器')); return }
      cleanup()
      resolve({ chunks, mime: chunks.find(chunk => chunk.type)?.type || recorder.mimeType })
    }
    document.addEventListener('visibilitychange', onVisibility)
    signal?.addEventListener('abort', onAbort, { once: true })
    video.addEventListener('ended', finish)
    video.addEventListener('error', onError)
    try {
      draw()
      raf = requestAnimationFrame(tick)
    } catch { fail(new Error('浏览器无法开始处理此视频')) }
  })
}

async function encodeWebVideo(
  path: string,
  name: string,
  options: WebVideoCompressOptions,
  start?: number,
  end?: number,
): Promise<WebVideoResult> {
  checkAborted(options.signal)
  const Audio = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  const canvas = document.createElement('canvas')
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function' ||
    typeof canvas.captureStream !== 'function' || !Audio) {
    throw new Error('当前浏览器不支持本地视频编码，请使用新版 Chrome、Edge 或其他支持录制的浏览器')
  }
  const video = createVideo()
  let audio: AudioContext | undefined
  let source: MediaElementAudioSourceNode | undefined
  let destination: MediaStreamAudioDestinationNode | undefined
  let capture: MediaStream | undefined
  const setup = new AbortController()
  const abortSetup = () => setup.abort()
  options.signal?.addEventListener('abort', abortSetup, { once: true })
  try {
    // Resume during the original click, before waiting for media metadata or seeking.
    // The destination is only used for recording: nothing is connected to the speakers.
    audio = new Audio()
    source = audio.createMediaElementSource(video)
    destination = audio.createMediaStreamDestination()
    source.connect(destination)
    const audioReady = waitForPromise(audio.resume(), setup.signal)
    const [metadata] = await Promise.all([loadVideo(video, path, setup.signal), audioReady])
    const range = resolveWebVideoRange(metadata.duration, start, end)
    if (range.length < Math.min(0.1, metadata.duration)) throw new Error('请选择至少 0.1 秒的视频片段')
    const settings = webVideoQualitySettings(metadata, options.quality, options.inputSize)
    canvas.width = settings.width
    canvas.height = settings.height
    const context = canvas.getContext('2d', { alpha: false })
    if (!context) throw new Error('浏览器无法创建视频画布')
    await seekVideo(video, range.start, options.signal)
    const draw = () => context.drawImage(video, 0, 0, settings.width, settings.height)
    draw()
    capture = canvas.captureStream(settings.fps)
    const stream = new MediaStream([...capture.getVideoTracks(), ...destination.stream.getAudioTracks()])
    const { chunks, mime } = await recordVideo(video, draw, stream, range, settings, options)
    const { mimeType, extension } = webVideoOutputFormat(mime)
    const raw = new Blob(chunks, { type: mimeType })
    const blob = extension === 'webm' ? await finalizeStreamingWebm(raw, range.length) : raw
    checkAborted(options.signal)
    options.onProgress?.(100)
    return {
      tempFilePath: URL.createObjectURL(blob),
      name: `${name}.${extension}`,
      mimeType,
      size: blob.size,
      width: settings.width,
      height: settings.height,
      duration: range.length,
    }
  } finally {
    options.signal?.removeEventListener('abort', abortSetup)
    setup.abort()
    capture?.getTracks().forEach(track => track.stop())
    destination?.stream.getTracks().forEach(track => track.stop())
    source?.disconnect()
    if (audio) void audio.close().catch(() => undefined)
    releaseVideo(video)
    canvas.width = canvas.height = 0
  }
}

export function compressWebVideo(path: string, options: WebVideoCompressOptions) {
  return encodeWebVideo(path, '视频压缩', options)
}

export function trimWebVideo(path: string, start?: number, end?: number, options?: ProcessingOptions) {
  return encodeWebVideo(path, '视频裁剪', { ...options, quality: 'high' }, start, end)
}

export async function gifFromWebVideo(path: string, start: number, end: number, signal?: AbortSignal) {
  const video = createVideo()
  const canvas = document.createElement('canvas')
  try {
    const metadata = await loadVideo(video, path, signal)
    const range = resolveWebVideoRange(metadata.duration, start, end, MAX_GIF_DURATION)
    const { width, height } = fitDimensions(metadata.width, metadata.height, 360)
    canvas.width = width
    canvas.height = height
    const context = canvas.getContext('2d', { alpha: false, willReadFrequently: true })
    if (!context) throw new Error('浏览器无法创建 GIF 画布')
    const encoder = GIFEncoder()
    const lengthMs = range.length * 1000
    const frames = Math.max(1, Math.ceil((lengthMs - 1e-6) / GIF_INTERVAL))
    const deadline = performance.now() + 45000
    for (let frame = 0; frame < frames; frame++) {
      const remaining = deadline - performance.now()
      if (remaining <= 0) throw new Error('生成 GIF 超时，请尝试更短的片段')
      await seekVideo(video, range.start + frame * GIF_INTERVAL / 1000, signal, Math.min(LOAD_TIMEOUT, remaining))
      context.drawImage(video, 0, 0, width, height)
      const { data } = context.getImageData(0, 0, width, height)
      const pixels = new Uint8Array(data.buffer, data.byteOffset, data.byteLength)
      const palette = quantize(pixels, 128)
      const rounded = (ms: number) => Math.round(ms / 10) * 10
      const delay = Math.max(20, rounded(Math.min(lengthMs, (frame + 1) * GIF_INTERVAL)) - rounded(frame * GIF_INTERVAL))
      encoder.writeFrame(applyPalette(pixels, palette), width, height, { palette, delay, repeat: 0 })
    }
    encoder.finish()
    return encoder.bytes()
  } finally {
    releaseVideo(video)
    canvas.width = canvas.height = 0
  }
}
