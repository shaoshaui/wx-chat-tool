const descriptions = [
  '复制链接就能解析，视频图集一起处理',
  '刷到好内容别错过，去水印后随手保存',
  '一键解析视频和图集，保存喜欢的内容',
] as const

export function randomWatermarkShare(title: string) {
  const description = descriptions[Math.floor(Math.random() * descriptions.length)]
  return { title: `${title}｜${description}`, description }
}
