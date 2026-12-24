export const maxPrizeCount = 20
export const gridCapacity = 9
export const poolKey = 'gold:lottery-pools'
const gridOrder = [0, 1, 2, 5, 8, 7, 6, 3, 4]
const colors = ['#cbe7ff', '#dcd5ff', '#bfeef2', '#e9d7ff', '#d9e5ff']

export type Prize = { id: string; label: string; weight: number }
export type Pool = { id: string; name: string; items: Prize[] }
export const samplePool: Pool = {
  id: 'sample',
  name: '今晚吃什么',
  items: ['火锅', '烧烤', '面条', '麻辣烫', '炸鸡', '寿司', '披萨', '饺子', '汉堡']
    .map((label, i) => ({ id: 'sample-' + i, label, weight: 1 })),
}

export function readPools(value: unknown): Pool[] {
  if (!Array.isArray(value)) return []
  return value.filter((pool): pool is Pool =>
    typeof pool?.id === 'string' && typeof pool.name === 'string' && pool.id !== samplePool.id
    && Array.isArray(pool.items) && pool.items.length <= maxPrizeCount
    && pool.items.every((item: Prize) => typeof item?.id === 'string' && typeof item.label === 'string'
      && Number.isInteger(item.weight) && item.weight >= 1 && item.weight <= 100))
}

export function segments(items: readonly Prize[]) {
  const total = items.reduce((sum, item) => sum + item.weight, 0)
  let cumulative = 0
  return items.map((item, index) => {
    const start = cumulative / total * 360
    cumulative += item.weight
    const end = cumulative / total * 360
    const color = colors[index % colors.length]
    return { ...item, start, end, center: (start + end) / 2, color, cumulative, chance: item.weight / total }
  })
}

export function choosePrize(items: ReturnType<typeof segments>, random = Math.random) {
  const last = items[items.length - 1]
  if (!last) return undefined
  const target = random() * last.cumulative
  return items.find(item => target < item.cumulative) ?? last
}

export function wheelStop(rotation: number, center: number) {
  const start = rotation % 360
  return rotation + 4 * 360 + (720 - center - start) % 360
}

export function prizeCells(items: readonly Prize[]) {
  const cells = Array<Prize | undefined>(gridCapacity).fill(undefined)
  gridOrder.forEach((cell, index) => { cells[cell] = items[index] })
  return cells
}

export function gridSequence(count: number, winnerIndex: number) {
  return Array.from({ length: count * 2 + winnerIndex + 1 }, (_, index) => gridOrder[index % count])
}
