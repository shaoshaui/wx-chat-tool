export type RemovalRect = { x: number; y: number; width: number; height: number }

export function repairWatermarks(
  { data, width, height }: ImageData,
  selections: readonly RemovalRect[],
) {
  const mask = new Uint8Array(width * height)
  for (const selection of selections) {
    const left = Math.floor(selection.x * width)
    const right = Math.min(width, Math.ceil((selection.x + selection.width) * width))
    const top = Math.floor(selection.y * height)
    const bottom = Math.min(height, Math.ceil((selection.y + selection.height) * height))
    for (let row = top; row < bottom; row++) {
      mask.fill(1, row * width + left, row * width + right)
    }
  }

  // Interpolate each selected run from its nearest unselected pixels. The union
  // of the selections keeps overlapping boxes from sampling each other's marks.
  function fillLine(offset: number, length: number, stride: number, pass: number) {
    let position = 0
    while (position < length) {
      if (!mask[offset + position * stride]) {
        position++
        continue
      }
      const start = position
      while (position < length && mask[offset + position * stride]) position++
      const end = position
      if (start === 0 && end === length) continue
      const before = (offset + (start > 0 ? start - 1 : end) * stride) * 4
      const after = (offset + (end < length ? end : start - 1) * stride) * 4
      for (let index = start; index < end; index++) {
        const pixel = offset + index * stride
        const blend = (index - start + 1) / (end - start + 1)
        const average = mask[pixel] === 2 && pass === 3
        for (let channel = 0; channel < 4; channel++) {
          const value = data[before + channel] * (1 - blend) + data[after + channel] * blend
          const target = pixel * 4 + channel
          data[target] = average ? (data[target] + value) / 2 : value
        }
        mask[pixel] = pass
      }
    }
  }

  for (let row = 0; row < height; row++) fillLine(row * width, width, 1, 2)
  for (let column = 0; column < width; column++) fillLine(column, height, width, 3)
  if (mask.includes(1)) throw new RangeError('水印覆盖范围过大，无法修复')
}
