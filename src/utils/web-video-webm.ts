// Streaming MediaRecorder WebM commonly omits Duration. Add it to the Info
// element so browser previews can seek and the output can be used as input.
const EBML = 0x1a45dfa3
const SEGMENT = 0x18538067
const INFO = 0x1549a966
const TIMESTAMP_SCALE = 0x2ad7b1
const DURATION = 0x4489
const CRC32 = 0xbf

function readVint(bytes: Uint8Array, start: number, maxWidth: number, isSize = false) {
  const first = bytes[start]
  if (!first) return
  let marker = 0x80, width = 1
  while (!(first & marker)) { marker >>= 1; width++ }
  if (width > maxWidth || start + width > bytes.length) return
  let value = isSize ? first & (marker - 1) : first
  let unknown = isSize && value === marker - 1
  for (let i = 1; i < width; i++) {
    const byte = bytes[start + i]
    unknown = unknown && byte === 0xff
    value = value * 256 + byte
  }
  if (!unknown && !Number.isSafeInteger(value)) return
  return { width, value, unknown }
}

function readElement(bytes: Uint8Array, start: number) {
  const id = readVint(bytes, start, 4)
  if (!id) return
  const sizeStart = start + id.width
  const size = readVint(bytes, sizeStart, 8, true)
  if (!size) return
  const data = sizeStart + size.width
  return { id: id.value, sizeStart, data, size, end: size.unknown ? Infinity : data + size.value }
}

function writeSize(value: number, width: number) {
  while (value >= 2 ** (7 * width) - 1) width++
  const bytes = new Uint8Array(width)
  for (let i = width - 1; i >= 0; i--) {
    bytes[i] = value % 256
    value = Math.floor(value / 256)
  }
  bytes[0] |= 1 << (8 - width)
  return bytes
}

export async function finalizeStreamingWebm(blob: Blob, durationSeconds: number) {
  if (!Number.isFinite(durationSeconds) || durationSeconds <= 0) return blob
  const bytes = new Uint8Array(await blob.slice(0, 65536).arrayBuffer())
  const ebml = readElement(bytes, 0)
  if (ebml?.id !== EBML || ebml.end >= bytes.length) return blob
  const segment = readElement(bytes, ebml.end)
  if (segment?.id !== SEGMENT || !segment.size.unknown) return blob
  const info = readElement(bytes, segment.data)
  // Only modify the streaming layout (Info directly after Segment, no SeekHead).
  if (info?.id !== INFO || info.end > bytes.length) return blob
  let scale = 1_000_000
  for (let position = info.data; position < info.end;) {
    const element = readElement(bytes, position)
    if (!element || element.end > info.end || element.id === DURATION || element.id === CRC32) return blob
    if (element.id === TIMESTAMP_SCALE) {
      scale = 0
      for (let i = element.data; i < element.end; i++) scale = scale * 256 + bytes[i]
    }
    position = element.end
  }
  if (!Number.isSafeInteger(scale) || scale < 1) return blob
  const duration = new Uint8Array([0x44, 0x89, 0x88, 0, 0, 0, 0, 0, 0, 0, 0])
  new DataView(duration.buffer).setFloat64(3, durationSeconds * 1_000_000_000 / scale)
  const size = writeSize(info.size.value + duration.length, info.size.width)
  return new Blob([
    blob.slice(0, info.sizeStart), size,
    blob.slice(info.data, info.end), duration, blob.slice(info.end),
  ], { type: blob.type })
}
