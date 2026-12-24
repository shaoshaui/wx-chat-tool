import type { RemovalRect } from './image-remove-watermark.logic'

type Bounds = { left: number; top: number; right: number; bottom: number }
type Component = Bounds & { area: number }
type TextLine = Bounds & { letters: Component[] }

const spanX = (box: Bounds) => box.right - box.left
const spanY = (box: Bounds) => box.bottom - box.top
const centerY = (box: Bounds) => (box.top + box.bottom) / 2

function components(mask: Uint8Array, width: number, height: number, flag: number, queue: Int32Array) {
  const shapes: Component[] = []
  for (let index = 0; index < mask.length; index++) {
    if (!(mask[index] & flag)) continue
    let end = 1
    queue[0] = index
    mask[index] ^= flag
    const shape = { left: width, top: height, right: 0, bottom: 0, area: 0 }
    for (let head = 0; head < end; head++) {
      const pixel = queue[head]
      const x = pixel % width
      const y = Math.floor(pixel / width)
      shape.left = Math.min(shape.left, x)
      shape.top = Math.min(shape.top, y)
      shape.right = Math.max(shape.right, x + 1)
      shape.bottom = Math.max(shape.bottom, y + 1)
      for (let row = Math.max(0, y - 1); row <= Math.min(height - 1, y + 1); row++) {
        for (let col = Math.max(0, x - 1); col <= Math.min(width - 1, x + 1); col++) {
          const neighbor = row * width + col
          if (!(mask[neighbor] & flag)) continue
          mask[neighbor] ^= flag
          queue[end++] = neighbor
        }
      }
    }
    shape.area = end
    if (end >= 3) shapes.push(shape)
  }
  return shapes
}

function textRegions(shapes: Component[], width: number, height: number): Bounds[] {
  const maxLetterHeight = Math.max(14, Math.min(width, height) * 0.095)
  const letters = shapes.filter(shape => {
    const w = spanX(shape)
    const h = spanY(shape)
    // Adjacent CJK glyphs can connect at the same luminance threshold.
    return h >= 3 && h <= maxLetterHeight && w <= h * 2.6
  }).sort((a, b) => a.left - b.left)

  const lines: TextLine[] = []
  let active: TextLine[] = []
  for (const shape of letters) {
    active = active.filter(group => shape.left - group.right <= maxLetterHeight)
    const line = active.find(group => {
      const last = group.letters[group.letters.length - 1]
      const letterHeight = Math.max(spanY(last), spanY(shape))
      return shape.left - group.right <= Math.max(4, letterHeight * 0.95)
        && Math.abs(centerY(shape) - centerY(last)) <= letterHeight * 0.44
    })
    if (!line) {
      const group = { ...shape, letters: [shape] }
      lines.push(group)
      active.push(group)
      continue
    }
    line.top = Math.min(line.top, shape.top)
    line.right = Math.max(line.right, shape.right)
    line.bottom = Math.max(line.bottom, shape.bottom)
    line.letters.push(shape)
  }

  return lines.filter(line => {
    const w = spanX(line)
    const h = spanY(line)
    const density = line.letters.reduce((area, glyph) => area + glyph.area, 0) / (w * h)
    const edgeDistance = Math.min(line.left, width - line.right, line.top, height - line.bottom)
    return line.letters.length >= 3 && w >= h * 1.55 && w < width * 0.52
      && h >= 5 && h <= maxLetterHeight && edgeDistance <= Math.min(width, height) * 0.13
      && density >= 0.075 && density <= 0.72
  })
}

export function detectWatermarkRegions({ width, height, data }: ImageData): RemovalRect[] {
  const shortest = Math.min(width, height)
  if (shortest < 24) return []
  const band = shortest * 0.22
  const radius = Math.max(2, Math.min(6, Math.round(shortest / 95)))
  const luminance = new Uint8Array(width * height)
  const mask = new Uint8Array(width * height)
  for (let pixel = 0; pixel < luminance.length; pixel++) {
    const p = pixel * 4
    luminance[pixel] = (77 * data[p] + 150 * data[p + 1] + 29 * data[p + 2]) >> 8
  }

  const offsets = [radius, radius * width, radius * (width + 1), radius * (width - 1)]
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (Math.min(x, width - 1 - x, y, height - 1 - y) > band) continue
      const pixel = y * width + x
      const p = 4 * pixel
      if (data[p + 3] < 208) continue
      const r = data[p]
      const g = data[p + 1]
      const b = data[p + 2]
      if (r >= 146 && r - g >= 65 && r - b >= 49) mask[pixel] |= 4
      if (Math.max(r, g, b) - Math.min(r, g, b) > 48) continue
      const value = luminance[pixel]
      for (let direction = 0; direction < offsets.length; direction++) {
        if (direction !== 1 && (x < radius || x >= width - radius)) continue
        if (direction !== 0 && (y < radius || y >= height - radius)) continue
        const offset = offsets[direction]
        const before = luminance[pixel - offset]
        const after = luminance[pixel + offset]
        if (value >= 152 && value - Math.max(before, after) >= 17) mask[pixel] |= 1
        if (value <= 103 && Math.min(before, after) - value >= 22) mask[pixel] |= 2
      }
    }
  }

  const queue = new Int32Array(mask.length)
  const light = textRegions(components(mask, width, height, 1, queue), width, height)
  const dark = textRegions(components(mask, width, height, 2, queue), width, height)
  const badges = components(mask, width, height, 4, queue).filter(shape => {
    const w = spanX(shape)
    const h = spanY(shape)
    const density = shape.area / (w * h)
    const edgeDistance = Math.min(shape.left, width - shape.right, shape.top, height - shape.bottom)
    if (h < 9 || h > shortest * 0.105 || w < h * 1.25 || w > width * 0.28
      || density < 0.47 || density > 0.96 || edgeDistance > shortest * 0.13) return false
    let paleInk = 0
    for (let y = shape.top + 2; y < shape.bottom - 2; y++) {
      for (let x = shape.left + 2; x < shape.right - 2; x++) {
        const p = (y * width + x) * 4
        if (Math.min(data[p], data[p + 1], data[p + 2]) >= 175) paleInk++
      }
    }
    return paleInk >= w * h * 0.04 && paleInk <= w * h * 0.36
  })

  const regions: Bounds[] = []
  for (const candidate of [...light, ...dark, ...badges]) {
    // A glyph and its outline can trigger both contrast checks.
    let box = candidate
    for (let index = regions.length - 1; index >= 0; index--) {
      const other = regions[index]
      if (box.left >= other.right || other.left >= box.right
        || box.top >= other.bottom || other.top >= box.bottom) continue
      box = {
        left: Math.min(box.left, other.left),
        top: Math.min(box.top, other.top),
        right: Math.max(box.right, other.right),
        bottom: Math.max(box.bottom, other.bottom),
      }
      regions.splice(index, 1)
    }
    regions.push(box)
  }
  if (regions.length > 12 || regions.reduce((area, box) => area + spanX(box) * spanY(box), 0) > width * height * 0.085) {
    return []
  }
  const padding = Math.max(2, Math.round(shortest / 155))
  return regions.map(box => {
    const left = Math.max(0, box.left - padding)
    const right = Math.min(width, box.right + padding)
    const top = Math.max(0, box.top - padding)
    const bottom = Math.min(height, box.bottom + padding)
    return { x: left / width, y: top / height, width: (right - left) / width, height: (bottom - top) / height }
  })
}
