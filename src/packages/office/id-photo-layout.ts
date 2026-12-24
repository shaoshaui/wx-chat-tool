type Size = { width: number; height: number }

export const photoSizes = [
  { name: '一寸', width: 295, height: 413, hint: '考试报名、简历、工牌' },
  { name: '二寸', width: 413, height: 579, hint: '档案、资格证、报名材料' },
  { name: '小一寸', width: 260, height: 378, hint: '部分证件和报名材料' },
  { name: '小二寸', width: 390, height: 567, hint: '部分签证和证件材料' },
  { name: '大一寸', width: 390, height: 567, hint: '部分旅行证件和申请材料' },
  { name: '身份证', width: 358, height: 441, hint: '请核对办证机构对尺寸和背景的要求' },
] as const

export const papers = [
  { label: '6 寸（4×6）', width: 1200, height: 1800 },
  { label: '7 寸（5×7）', width: 1500, height: 2100 },
] as const

export function sheetPlan(photo: Size, paper: Size) {
  const margin = 24
  const gap = 12
  function orientation(width: number, height: number) {
    const columns = Math.max(0, Math.floor((width - margin * 2 + gap) / (photo.width + gap)))
    const rows = Math.max(0, Math.floor((height - margin * 2 + gap) / (photo.height + gap)))
    const left = Math.round((width - columns * photo.width - (columns - 1) * gap) / 2)
    const top = Math.round((height - rows * photo.height - (rows - 1) * gap) / 2)
    return { width, height, columns, rows, count: columns * rows, left, top, gap }
  }
  const portrait = orientation(paper.width, paper.height)
  const landscape = orientation(paper.height, paper.width)
  return landscape.count > portrait.count ? landscape : portrait
}

// Canvas encoders typically default to 72 or 96 DPI. Write a JFIF DPI tag for photo labs.
export function jpegAt300Dpi(jpeg: Uint8Array) {
  if (jpeg[0] !== 0xff || jpeg[1] !== 0xd8) throw new Error('排版图导出失败')
  if (jpeg[2] === 0xff && jpeg[3] === 0xe0 && jpeg[5] >= 16
      && [74, 70, 73, 70, 0].every((byte, index) => jpeg[index + 6] === byte)) {
    jpeg.set([1, 1, 44, 1, 44], 13)
    return jpeg
  }
  const jfif = Uint8Array.of(255, 224, 0, 16, 74, 70, 73, 70, 0, 1, 1, 1, 1, 44, 1, 44, 0, 0)
  const result = new Uint8Array(jpeg.length + jfif.length)
  result.set(jpeg.subarray(0, 2))
  result.set(jfif, 2)
  result.set(jpeg.subarray(2), 2 + jfif.length)
  return result
}
