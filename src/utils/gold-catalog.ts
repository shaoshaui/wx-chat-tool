import { toolCatalog, type ToolItem } from './tool-catalog'
import catalog from './design-catalog.json'
import { assessmentCards } from './assessment-catalog'
import { shallowRef } from 'vue'
import { featureApiBase, publicFeature } from './feature-api'
import categoryCatalog from './tool-categories.json'

type CategoryState = { enabled: boolean; children: Record<string, boolean> }
type CategoryConfig = { version: number; categories: Record<string, CategoryState> }
const categoryConfig = shallowRef<CategoryConfig>()
const categoryStorageKey = 'gold:tool-category-visibility:' + featureApiBase
const categoryBySection = new Map(categoryCatalog.flatMap(category => category.sections.map(section => [section.id, category] as const)))
const categoryById = new Map(categoryCatalog.map(category => [category.id, category]))
let categoryRequest: Promise<void> | undefined
let categoryStorageRead = false

function categoryVisibilitySupported() {
  // #ifdef MP-WEIXIN
  return true
  // #endif
  return false
}

export function categoryEnabled(id: string) {
  const category = categoryById.get(id)
  if (!category) return true
  // The visibility configuration belongs to the mini program. H5 and PC
  // keep the complete catalog regardless of the mini program defaults.
  if (!categoryVisibilitySupported()) return true
  return categoryConfig.value?.categories[id]?.enabled ?? category.enabled
}

export function sectionVisible(id: string) {
  const category = categoryBySection.get(id)
  if (!category || !categoryEnabled(category.id)) return false
  if (!categoryVisibilitySupported()) return true
  return categoryConfig.value?.categories[category.id]?.children[id] ?? true
}

export function toolVisible(id: string) {
  const tool = toolById(id)
  if (!tool || !sectionVisible(tool.group) || !categoryVisibilitySupported()) return Boolean(tool)
  const category = categoryBySection.get(tool.group)
  return categoryConfig.value?.categories[category?.id ?? '']?.children[id] ?? true
}

export function loadCategoryVisibility() {
  if (!categoryVisibilitySupported()) return Promise.resolve()
  if (!categoryStorageRead) {
    categoryStorageRead = true
    try {
      const cached = uni.getStorageSync(categoryStorageKey) as CategoryConfig | undefined
      if (cached?.categories) categoryConfig.value = cached
    } catch { /* Bundled defaults remain available. */ }
  }
  if (categoryRequest) return categoryRequest
  categoryRequest = publicFeature<CategoryConfig>('/tool-category-visibility').then(result => {
    if (typeof result?.version !== 'number' || !result.categories) return
    categoryConfig.value = result
    uni.setStorageSync(categoryStorageKey, result)
  }).catch(() => {}).finally(() => { categoryRequest = undefined })
  return categoryRequest
}

export const groups = categoryCatalog.map(({ sections, ...group }) => ({ ...group, sections: sections.map(section => section.id) }))
const assessmentGroup = groups.find(group => group.id === 'assessment')!

const iconFor = (name: string) => '/static/design/' + name + '.png'
const base = new Map(toolCatalog.map(item => [item.id, item]))
export type GoldTool = ToolItem & { group: string }
type Extra = [id: string, title: string, desc: string, route: string, icon: string]
const fileTools: Extra[] = [
  ['word-pdf', 'Word 转 PDF', '支持在线保留排版或本地导出正文', 'office', 'badge-word'],
  ['pdf-images', 'PDF 转图片', '按页导出图片', 'office', 'badge-pdf'],
  ['images-pdf', '图片转 PDF', '多张图片按顺序生成 PDF', 'office', 'badge-pdf'],
  ['pdf-merge', 'PDF 合并', '多份 PDF 合成一份', 'office', 'badge-pdf'],
  ['pdf-split', 'PDF 拆分', '选择页码，导出 PDF', 'office', 'badge-pdf'],
  ['pdf-word', 'PDF 转 Word', '导出可编辑的 DOCX', 'office', 'badge-word'],
  ['ocr', 'OCR 图片识字', '提取中文和英文文字', 'office', 'badge-ocr'],
  ['zip', '文件压缩', '将多份文件打包为 ZIP', 'office', 'badge-zip'],
]
const sectionExtras: Record<string, Extra[]> = {
  image: [
    ['image-format', '图片格式转换', 'JPG、PNG 互转', 'office', 'badge-photo'],
    ['id-photo', '证件照制作', '自动去背换底色、自定义规格和相纸排版', 'office', 'badge-id'],
    ['collage', '图片拼接', '两列照片拼图，可调整顺序', 'office', 'compress'],
  ],
  video: [
    ['video-trim', '视频裁剪', '截取指定时间的视频片段', 'office', 'video'],
    ['video-gif', '视频转 GIF', '按时间段生成动图', 'office', 'badge-gif'],
  ],
  daily: [
    ['bonus', '年终奖计算器', '对比单独计税和并入综合所得', 'daily', 'badge-profit'],
    ['tax', '个税计算器', '按年计算应纳税所得额与税额', 'daily', 'badge-calc'],
    ['fund', '公积金计算器', '测算个人与单位缴存额', 'daily', 'home-loan'],
  ],
  life: [
    ['calendar', '万年历', '查询农历、节气和节日', 'daily', 'calendar'],
    ['timer', '倒计时', '设定时间、暂停和继续', 'daily', 'timer'],
  ],
  fun: [
    ['wheel', '幸运大转盘', '管理奖池并按权重转动抽取', 'daily', 'wheel'],
    ['grid-lottery', '九宫格抽奖', '沿九宫格逐格点亮，抽出一个奖项', 'daily', 'glyph-grid_on-pink'],
  ],
}
const originalIconOverride: Record<string, string> = { 'image-compress': 'compress', 'video-watermark': 'watermark', mortgage: 'home-loan', qrcode: 'qr' }

function inheritedPath(id: string, group: string) {
  if (id === 'video-watermark') return '/packages/watermark/index'
  if (group === 'stocks') return '/packages/stock/index?mode=' + id
  if (base.get(id)?.shortLink) return '/pages/profile/index?mode=public&tool=' + id
  return base.get(id)?.path
}
function extraTools(entries: Extra[], group: string, category: string): GoldTool[] {
  return entries.map(([id, title, desc, route, icon]) => ({
    id, title, desc, group, category, keywords: [],
    iconImage: iconFor(icon), path: extraPath(id, route),
  }))
}

function extraPath(id: string, route: string) {
  if (id === 'id-photo') return '/packages/office/id-photo'
  if (id === 'wheel' || id === 'grid-lottery') return '/packages/daily/lottery?mode=' + id
  if (assessmentCards.some(item => item.id === id)) return '/packages/daily/assessment?mode=' + id
  return '/packages/' + route + '/index?mode=' + id
}

const assessmentSection = {
  id: assessmentGroup.id,
  name: assessmentGroup.name,
  tools: extraTools(assessmentCards.map(item => [
    item.id, item.title, item.count + ' 道题 · ' + item.desc, 'daily', item.icon,
  ]), assessmentGroup.id, assessmentGroup.name),
}

export const searchSections = catalog.map(section => {
  const tools = section.tools.map((entry): GoldTool => ({
    ...base.get(entry.id),
    id: entry.id,
    title: entry.title,
    desc: entry.description,
    group: section.id,
    category: section.name,
    iconImage: iconFor(originalIconOverride[entry.id] ?? 'glyph-' + entry.glyph + '-' + entry.tone),
    keywords: [...entry.keywords, ...(base.get(entry.id)?.keywords ?? [])],
    path: inheritedPath(entry.id, section.id),
  }))
  const additions = extraTools(sectionExtras[section.id] ?? [], section.id, section.name)
  const insertAt = section.id === 'image' ? tools.findIndex(tool => tool.id === 'document-copy') + 1 : tools.length
  tools.splice(insertAt, 0, ...additions)
  return { id: section.id, name: section.name, tools }
}).concat(assessmentSection)
const filesSection = { id: 'files', name: '文件工具', tools: extraTools(fileTools, 'files', '文件工具') }
const guide = base.get('guide')
const guides = guide ? [{ ...guide, group: 'guide', iconImage: iconFor('badge-guide') }] : []
export const allTools: GoldTool[] = [...searchSections, filesSection].flatMap(section => section.tools).concat(guides)
export const toolById = (id: string) => allTools.find(tool => tool.id === id)
export const visibleToolById = (id: string) => {
  const tool = toolById(id)
  return tool && toolVisible(tool.id) ? tool : undefined
}
export function districtSections(id: string, includeExtras = true) {
  const group = groups.find(item => item.id === id)
  if (!group || !categoryEnabled(id)) return []
  const sections = group.sections.flatMap(key => searchSections
    .filter(section => section.id === key && sectionVisible(key))
    .map(section => ({ ...section, tools: section.tools.filter(tool => toolVisible(tool.id)) }))
    .filter(section => section.tools.length))
  const visibleFiles = { ...filesSection, tools: filesSection.tools.filter(tool => toolVisible(tool.id)) }
  return includeExtras && id === 'images' && sectionVisible('files') && visibleFiles.tools.length ? [...sections, visibleFiles] : sections
}
export function findTools(query: string) {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  return allTools.filter(tool => {
    const district = groups.find(group => group.sections.includes(tool.group))?.name ?? ''
    if (!toolVisible(tool.id)) return false
    const haystack = [tool.title, tool.desc, tool.category, district, ...tool.keywords].join(' ').toLowerCase()
    return words.every(word => haystack.includes(word))
  })
}

function toolRouteKey(url: string) {
  const [path, query = ''] = url.split('?')
  const mode = query.split('&').find(pair => /^(mode|tool)=/.test(pair))
  return mode ? path + '?' + mode : path
}

const sectionsByRoute = new Map(allTools.filter(tool => tool.path).map(tool => [toolRouteKey(tool.path!), tool.group]))
const sharedRouteSections: Record<string, string> = {
  '/packages/daily/assessment-list': 'assessment',
  '/packages/daily/assessment': 'assessment',
  '/packages/daily/lottery': 'fun',
  '/packages/daily/index?mode=wheel': 'fun',
  '/packages/office/index?mode=id-photo': 'image',
  '/packages/stock/index': 'stocks',
  '/packages/watermark/index': 'video',
  '/packages/watermark/result': 'video',
  '/packages/tools/guide/guide': 'guide',
}

export function toolPathVisible(url: string) {
  const key = toolRouteKey(url)
  const path = key.split('?')[0]
  const section = sectionsByRoute.get(key) ?? sharedRouteSections[key] ?? sharedRouteSections[path]
  const tool = allTools.find(item => item.path && toolRouteKey(item.path) === key)
  return (!section || sectionVisible(section)) && (!tool || toolVisible(tool.id))
}
export function groupedSearch(query: string) {
  const visible = new Set(findTools(query).map(tool => tool.id))
  const sections = query.trim() ? [...searchSections, filesSection, { id: 'guide', name: '使用指南', tools: guides }] : searchSections
  return sections.map(section => ({ ...section, tools: section.tools.filter(tool => visible.has(tool.id)) })).filter(section => section.tools.length)
}
