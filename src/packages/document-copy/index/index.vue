<template>
<view class="shell sky-page sky-page--planet">
<NavigationBar title="证件材料复印排版" scene="planet" />
<scroll-view class="page-scroll" :scroll-y="true" :enhanced="true" :show-scrollbar="false">
<view class="page">
<view class="tool-intro-card">
<text class="tool-intro-card__title">身份证正反面、材料图一键排成A4</text>
<text class="tool-intro-card__description">本地排版生成 JPG 和单页 PDF，可选用途水印，不上传业务服务器。</text>
</view>
<view class="card">
<view class="card__head">
<text class="card__title">排版模式</text>
<text class="card__subtitle">A4 / 200 DPI</text>
</view>
<view class="chip-row">
<view :class="`chip ${mode === 'id-card' ? 'is-active' : ''} ${isBusy ? 'is-disabled' : ''}`" @tap="handleAction1()">
<text class="chip__title">身份证正反面</text>
</view>
<view :class="`chip ${mode === 'materials' ? 'is-active' : ''} ${isBusy ? 'is-disabled' : ''}`" @tap="handleAction2()">
<text class="chip__title">通用材料</text>
</view>
</view>
<view class="block">
<text class="setting-label">纸张方向</text>
<view class="chip-row">
<view :class="`chip ${orientation === 'portrait' ? 'is-active' : ''} ${isBusy ? 'is-disabled' : ''}`" @tap="handleAction3()">
<text class="chip__title">竖版</text>
</view>
<view :class="`chip ${orientation === 'landscape' ? 'is-active' : ''} ${isBusy ? 'is-disabled' : ''}`" @tap="handleAction4()">
<text class="chip__title">横版</text>
</view>
</view>
</view>
<template v-if="mode === 'materials' && items.length === 2">
<view class="block">
<text class="setting-label">两张布局</text>
<view class="chip-row">
<view :class="`chip ${pairLayout === 'vertical' ? 'is-active' : ''} ${isBusy ? 'is-disabled' : ''}`" @tap="handleAction5()">
<text class="chip__title">上下</text>
</view>
<view :class="`chip ${pairLayout === 'horizontal' ? 'is-active' : ''} ${isBusy ? 'is-disabled' : ''}`" @tap="handleAction6()">
<text class="chip__title">左右</text>
</view>
</view>
</view>
</template>
</view>
<view class="card">
<view class="card__head">
<view>
<text class="card__title">选择图片</text>
<text class="card__subtitle">{{ items.length }}/ {{ maxCount }}张</text>
</view>
<template v-if="items.length">
<text class="text-action" @tap="onClearImages">清空</text>
</template>
</view>
<view class="uploader" @tap="onChooseImages">
<view class="upload-icon">＋</view>
<view>
<text class="upload-title">{{ items.length ? '继续添加图片' : '添加证件或材料图' }}</text>
<text class="upload-desc">{{ mode === 'id-card' ? '需正反面两张，按真实身份证尺寸排版' : '最多 4 张，支持相册或拍照' }}，仅支持 JPG、JPEG、PNG</text>
</view>
</view>
<text class="design-example gold-tag" @tap="onChooseImages(true)">使用示例</text>
<template v-if="items.length">
<view class="image-list">
<template v-for="(item, index) in items" :key="index">
<view :class="`image-item ${activeId === item.id ? 'is-active' : ''}`" @tap="handleAction7(item)">
<image class="list-thumb" :src="item.path" mode="aspectFill">
</image>
<view class="preview-meta">
<text class="preview-title">{{ roleLabel(mode, item, index) }}</text>
<text class="preview-desc">{{ item.width }}× {{ item.height }}</text>
</view>
<view class="list-actions">
<text :class="`list-action ${index === 0 ? 'is-disabled' : ''}`" @tap="handleAction8($event, index)">↑</text>
<text :class="`list-action ${index === items.length - 1 ? 'is-disabled' : ''}`" @tap="handleAction9($event, index)">↓</text>
<text class="list-action danger" @tap="handleAction10($event, index)">删</text>
</view>
</view>
</template>
</view>
</template>
</view>
<template v-if="activeItem && activeSlot">
<view class="card">
<view class="card__head">
<text class="card__title">编辑当前图片</text>
<text class="card__subtitle">拖动定位 / 缩放 / 旋转</text>
</view>
<template v-if="mode === 'materials'">
<view class="block fit-setting">
<text class="setting-label">图片适配</text>
<view class="chip-row">
<view :class="`chip ${activeItem.crop.fit === 'contain' ? 'is-active' : ''} ${isBusy ? 'is-disabled' : ''}`" @tap="handleAction11()">
<text class="chip__title">完整显示</text>
</view>
<view :class="`chip ${activeItem.crop.fit === 'cover' ? 'is-active' : ''} ${isBusy ? 'is-disabled' : ''}`" @tap="handleAction12()">
<text class="chip__title">铺满裁切</text>
</view>
</view>
</view>
</template>
<view id="documentCopyEditorHost" class="editor-stage-shell">
<view class="editor-stage" :style="{ width: `${editorStageSize.width}px`, height: `${editorStageSize.height}px` }" @touchstart="onEditorTouchStart" @touchmove="onEditorTouchMove" @touchend="onEditorTouchEnd" @touchcancel="onEditorTouchEnd"
  @pointerdown="onEditorPointer" @pointermove="onEditorPointer" @pointerup="onEditorPointer" @pointercancel="onEditorPointer" @lostpointercapture="onEditorPointer">
<image class="editor-image" :src="activeItem.path" mode="scaleToFill" :style="editorImageStyle">
</image>
</view>
</view>
<text class="editor-hint">预览与导出使用相同位置；完整显示模式默认保留材料全部内容。</text>
<view class="editor-tools">
<view class="editor-btn" @tap="handleAction13()">放大</view>
<view class="editor-btn" @tap="handleAction14()">缩小</view>
<view class="editor-btn" @tap="handleAction15()">旋转 90°</view>
<view class="editor-btn" @tap="handleAction16()">重置</view>
</view>
</view>
</template>
<view class="card">
<view class="card__head">
<text class="card__title">用途水印</text>
<text class="card__subtitle">默认关闭</text>
</view>
<view class="chip-row">
<template v-for="(preset, index1) in WATERMARK_PRESETS" :key="index1">
<view :class="`chip ${watermarkPresetId === preset.id ? 'is-active' : ''} ${isBusy ? 'is-disabled' : ''}`" @tap="handleAction17(preset)">
<text class="chip__title">{{ preset.title }}</text>
</view>
</template>
</view>
<template v-if="watermarkPresetId === 'custom'">
<input class="field-input" :value="customWatermark" :maxlength="24" placeholder="输入自定义水印文字" :disabled="isBusy" @input="handleAction18($event)">
</input>
</template>
<template v-if="watermarkEnabled">
<view class="block">
<text class="setting-label">透明度</text>
<view class="chip-row">
<template v-for="(item, index2) in opacityOptions" :key="index2">
<view :class="`chip ${opacityId === item.id ? 'is-active' : ''} ${isBusy ? 'is-disabled' : ''}`" @tap="handleAction19(item)">
<text class="chip__title">{{ item.title }}</text>
</view>
</template>
</view>
</view>
</template>
</view>
<view class="card">
<view :class="`primary-btn ${isBusy ? 'is-disabled' : ''}`" @tap="onGenerate">{{ generating ? '正在生成…' : outputPath ? '重新生成' : '生成 A4 排版' }}</view>
</view>
<view class="card">
<view class="card__head">
<text class="card__title">生成结果</text>
<text class="card__subtitle">{{ resultNote }}</text>
</view>
<view class="compare-grid">
<view class="compare-item">
<text class="compare-label">体积</text>
<text class="compare-value">{{ outputSize }}</text>
</view>
<view class="compare-item">
<text class="compare-label">尺寸</text>
<text class="compare-value">{{ outputDimensions }}</text>
</view>
</view>
<template v-if="outputPath">
<image class="result-preview" :src="outputPath" mode="widthFix" @tap="handleAction20()">
</image>
</template>
<template v-else>
<text class="result-empty">生成后可预览大图、保存 JPG，并预览或发送 PDF。</text>
</template>
<view class="result-actions">
<view :class="`result-action is-primary ${outputPath && !saving && !isBusy ? 'is-enabled' : ''}`" @tap="onSaveImage">{{ busyAction === 'save' ? '保存中…' : '保存图片' }}</view>
<view :class="`result-action ${outputPath && !pdfGenerating ? 'is-enabled' : ''}`" @tap="onPreviewPdf">{{ busyAction === 'pdf' ? '生成 PDF…' : '预览 PDF' }}</view>
<view :class="`result-action ${outputPath && !pdfGenerating ? 'is-enabled' : ''}`" @tap="onSharePdf">{{ isWeb ? '下载 PDF' : '发送 PDF' }}</view>
<view :class="['result-action', { 'is-enabled': outputPath && !isBusy }]" @tap="savePdfLocal">保存 PDF</view>
</view>
</view>
<canvas type="2d" id="documentCopyCanvas" canvas-id="documentCopyCanvas" class="hidden-canvas">
</canvas>
</view>
</scroll-view>
</view>
</template>

<script setup lang="ts">
import { friendShareImage, timelineShareImage } from '@/utils/share'
import { friendlyError, openFile, readBytes, saveTemp, shareFile } from '@/utils/files'
import { isWeb, releaseWebUrl } from '@/utils/web-files'
import { computed, shallowRef, watch, nextTick } from 'vue'

// #ifndef H5
import { PDFDocument as StaticPDFDocument } from 'pdf-lib'
// #endif

import { onShareAppMessage, onShareTimeline, onUnload } from '@dcloudio/uni-app'

import { createSelectorQuery, getFileSystemManager, userDataEnv } from '@/utils/wechat'

import NavigationBar from '@/components/NavigationBar/index.vue'

import {
  exportCanvasToTempFile,
  formatFileSize,
  getExportCanvasNode,
  getFileSize,
  loadCanvasImage,
} from '@/utils/canvas'

import { chooseImages } from '@/utils/image-picker'

import { isSaveCancel, saveImageToAlbum } from '@/utils/image-save'

import {
  computeImagePlacement,
  CopyMode,
  createDefaultCrop,
  createLazyPdfCache,
  createLayoutSlots,
  createSlotWatermarkPlan,
  CropState,
  getA4PixelSize,
  getPdfPageSizePoints,
  getResultNote,
  ImageFit,
  JPG_QUALITY,
  MaterialItem,
  MaterialRole,
  MAX_MATERIALS,
  normalizeCropForSlot,
  PairLayout,
  PaperOrientation,
  panCrop,
  resetCrop,
  resolveWatermarkText,
  rotateCrop,
  validateMaterialsForExport,
  WatermarkOpacityId,
  WATERMARK_PRESETS,
  zoomCrop,
} from './index.logic'

const PDF_FILE_NAME = 'document-copy-output.pdf'

const EDITOR_FALLBACK_WIDTH = 240

const EDITOR_MAX_HEIGHT = 360

const opacityOptions: Array<{ id: WatermarkOpacityId; title: string }> = [
  { id: 'light', title: '浅' },
  { id: 'medium', title: '中' },
  { id: 'strong', title: '深' },
]

function createItemId() {
  return `${Date.now()}_${Math.random().toString(16).slice(2)}`
}

function roleForIndex(mode: CopyMode, index: number): MaterialRole {
  if (mode !== 'id-card') return 'material'
  return index === 0 ? 'front' : 'back'
}

function roleLabel(mode: CopyMode, item: MaterialItem, index: number) {
  if (mode === 'id-card') return item.role === 'front' ? '正面' : '反面'
  return `材料 ${index + 1}`
}

function getPdfOutputPath() {
  const env = userDataEnv
  if (!env?.USER_DATA_PATH) return ''
  return `${env.USER_DATA_PATH}/${PDF_FILE_NAME}`
}

async function removeFileQuietly(filePath: string) {
  if (isWeb) { releaseWebUrl(filePath); return }
  if (!filePath || !getFileSystemManager) return
  const fs = getFileSystemManager()
  await new Promise<void>((resolve) => {
    fs.unlink({
      filePath,
      complete: () => resolve(),
    })
  })
}

function defaultFitForMode(mode: CopyMode): ImageFit {
  return mode === 'materials' ? 'contain' : 'cover'
}

const mode = shallowRef<CopyMode>('id-card')
const orientation = shallowRef<PaperOrientation>('portrait')
const pairLayout = shallowRef<PairLayout>('vertical')
const items = shallowRef<MaterialItem[]>([])
const activeId = shallowRef('')
const watermarkPresetId = shallowRef<(typeof WATERMARK_PRESETS)[number]['id']>('off')
const customWatermark = shallowRef('')
const opacityId = shallowRef<WatermarkOpacityId>('medium')
const outputPath = shallowRef('')
const pdfPath = shallowRef('')
const outputSize = shallowRef('--')
const outputDimensions = shallowRef('--')
const resultNote = shallowRef('等待生成')
const generating = shallowRef(false)
const pdfGenerating = shallowRef(false)
const saving = shallowRef(false)
const busyAction = shallowRef('')
const editorHostWidth = shallowRef(EDITOR_FALLBACK_WIDTH)
let pdfPathRef = ''

const pdfCache = createLazyPdfCache()

let panTouch: { x: number; y: number; crop: CropState } | null = null

const isBusy = computed(() => (generating.value || pdfGenerating.value))

const watermarkEnabled = computed(() => (watermarkPresetId.value !== 'off'))

const maxCount = computed(() => (mode.value === 'id-card' ? 2 : MAX_MATERIALS))

const remainCount = computed(() => (Math.max(0, maxCount.value - items.value.length)))

const activeItem = computed(() => (items.value.find((item) => item.id === activeId.value) || null))

const layoutSlots = computed(() => {
    if (!items.value.length) return []
    try {
      return createLayoutSlots({
        mode: mode.value,
        orientation: orientation.value,
        count: mode.value === 'id-card' ? 2 : items.value.length,
        pairLayout: pairLayout.value,
      })
    } catch {
      return []
    }
  })

const activeSlot = computed(() => {
    if (!activeItem.value) return null
    const index = items.value.findIndex((item) => item.id === activeItem.value?.id)
    return layoutSlots.value[index] || null
  })

const editorStageSize = computed(() => {
    if (!activeSlot.value) return { width: editorHostWidth.value, height: 220 }
    const ratio = activeSlot.value.width / activeSlot.value.height
    const width = Math.min(editorHostWidth.value, EDITOR_MAX_HEIGHT * ratio)
    return { width, height: width / ratio }
  })

const editorPlacement = computed(() => {
    if (!activeItem.value || !activeSlot.value) return null
    return computeImagePlacement(
      activeItem.value.width,
      activeItem.value.height,
      activeSlot.value!.width,
      activeSlot.value!.height,
      activeItem.value.crop,
    )
  })

const invalidateOutputs = () => {
    invalidatePdf()
    releaseWebUrl(outputPath.value)
    outputPath.value = ''
    outputSize.value = '--'
    outputDimensions.value = '--'
  }

const invalidatePdf = () => {
    pdfCache.invalidate()
    if (isWeb && pdfPathRef) {
      releaseWebUrl(pdfPathRef)
      pdfPathRef = ''
    }
    pdfPath.value = ''
  }

onUnload(() => {
    releaseWebUrl(outputPath.value)
    if (pdfPathRef) {
      removeFileQuietly(pdfPathRef)
      pdfPathRef = ''
    }
  })

const updateItems = (next: MaterialItem[], targetMode: CopyMode = mode.value, note?: string) => {
    items.value = next
    if (!next.find((item) => item.id === activeId.value)) {
      activeId.value = next[0]?.id || ''
    }
    invalidateOutputs()
    resultNote.value = note ?? getResultNote(targetMode, next.length)
  }

const loadItem = async (
  filePath: string,
  role: MaterialRole,
  knownWidth?: number,
  knownHeight?: number,
): Promise<MaterialItem> => {
    let width = knownWidth || 0
    let height = knownHeight || 0
    if (!width || !height) {
      const info = await uni.getImageInfo({ src: filePath })
      width = info.width
      height = info.height
    }
    if (width <= 0 || height <= 0) throw new RangeError('图片尺寸无效')
    return {
      id: createItemId(),
      path: filePath,
      width,
      height,
      role,
      crop: createDefaultCrop({ fit: defaultFitForMode(mode.value) }),
    }
  }

const onChooseImages = async (sample: unknown = false) => {
    if (isBusy.value || saving.value) return
    if (remainCount.value <= 0) {
      uni.showToast({ title: mode.value === 'id-card' ? '身份证只需正反面两张' : `最多选择 ${MAX_MATERIALS} 张`, icon: 'none' })
      return
    }

    const files = await chooseImages({ sample: sample === true, count: Math.min(remainCount.value, 9) })
    if (!files.length) return

    try {
      const startIndex = items.value.length
      const nextItems: MaterialItem[] = []
      for (const [offset, file] of files.entries()) {
        nextItems.push(await loadItem(
          file.tempFilePath,
          roleForIndex(mode.value, startIndex + offset),
          file.width,
          file.height,
        ))
      }
      const next = items.value.concat(nextItems).slice(0, maxCount.value)
      updateItems(next)
      if (!activeId.value && next[0]) activeId.value = next[0].id
    } catch {
      uni.showToast({ title: '仅支持 JPG、JPEG、PNG 图片', icon: 'none' })
    }
  }

const onSwitchMode = (nextMode: CopyMode) => {
    if (isBusy.value || nextMode === mode.value) return
    mode.value = nextMode
    const limited = items.value.slice(0, nextMode === 'id-card' ? 2 : MAX_MATERIALS).map((item, index) => ({
      ...item,
      role: roleForIndex(nextMode, index),
      crop: createDefaultCrop({
        fit: defaultFitForMode(nextMode),
        rotation: item.crop.rotation,
      }),
    }))
    updateItems(limited, nextMode)
  }

const onSwitchOrientation = (next: PaperOrientation) => {
    if (isBusy.value || next === orientation.value) return
    orientation.value = next
    invalidateOutputs()
    resultNote.value = getResultNote(mode.value, items.value.length)
  }

const moveImage = (index: number, offset: number) => {
    if (isBusy.value) return
    const to = index + offset
    if (index < 0 || to < 0 || index >= items.value.length || to >= items.value.length) return
    const next = items.value.slice()
    const current = next[index]
    next[index] = next[to]
    next[to] = current
    updateItems(
      next.map((item, i) => ({
        ...item,
        role: roleForIndex(mode.value, i),
      })),
    )
  }

const onRemoveImage = (index: number) => {
    if (isBusy.value) return
    const next = items.value
      .filter((_, i) => i !== index)
      .map((item, i) => ({
        ...item,
        role: roleForIndex(mode.value, i),
      }))
    updateItems(next)
  }

const onClearImages = () => {
    if (isBusy.value || saving.value) return
    updateItems([])
    activeId.value = ''
  }

const patchActiveCrop = (updater: (crop: CropState) => CropState) => {
    if (!activeItem.value || !activeSlot.value || isBusy.value) return
    const next = items.value.map((item) => {
      if (item.id !== activeItem.value?.id) return item
      return {
        ...item,
        crop: normalizeCropForSlot(
          updater(item.crop),
          item.width,
          item.height,
          activeSlot.value!.width,
          activeSlot.value!.height,
        ),
      }
    })
    updateItems(next, mode.value, '可生成排版')
  }

const onEditorTouchStart = (event: any) => {
    if (!activeItem.value || !activeSlot.value || isBusy.value) return
    const touch = event.touches?.[0]
    if (!touch) return
    panTouch = {
      x: touch.pageX ?? touch.clientX ?? 0,
      y: touch.pageY ?? touch.clientY ?? 0,
      crop: activeItem.value.crop,
    }
  }

const onEditorTouchMove = (event: any) => {
    if (!activeItem.value || !activeSlot.value || !panTouch || isBusy.value) return
    const touch = event.touches?.[0]
    if (!touch) return
    const x = touch.pageX ?? touch.clientX ?? 0
    const y = touch.pageY ?? touch.clientY ?? 0
    const deltaX = x - panTouch.x
    const deltaY = y - panTouch.y
    const nextCrop = panCrop(
      panTouch.crop,
      deltaX * (activeSlot.value.width / editorStageSize.value.width),
      deltaY * (activeSlot.value.height / editorStageSize.value.height),
      activeItem.value.width,
      activeItem.value.height,
      activeSlot.value!.width,
      activeSlot.value!.height,
    )
    panTouch = { x, y, crop: nextCrop }
    const next = items.value.map((item) => (item.id === activeItem.value?.id ? { ...item, crop: nextCrop } : item))
    items.value = next
    invalidateOutputs()
    resultNote.value = '可生成排版'
  }

const onEditorTouchEnd = () => {
    panTouch = null
  }

function onEditorPointer(event: Event) {
  const pointer = event as PointerEvent
  if (!isWeb || pointer.pointerType === 'touch') return
  if (pointer.type === 'pointerdown') {
    if (pointer.button !== 0) return
    pointer.preventDefault()
    ;(pointer.currentTarget as HTMLElement).setPointerCapture(pointer.pointerId)
    onEditorTouchStart({ touches: [pointer] })
  } else if (pointer.type === 'pointermove') onEditorTouchMove({ touches: [pointer] })
  else onEditorTouchEnd()
}

const drawImageInSlot = async (
    canvas: any,
    ctx: CanvasRenderingContext2D,
    item: MaterialItem,
    slot: { x: number; y: number; width: number; height: number },
  ) => {
    const image = await loadCanvasImage(canvas, item.path)
    const placement = computeImagePlacement(item.width, item.height, slot.width, slot.height, item.crop)

    ctx.save()
    ctx.beginPath()
    ctx.rect(slot.x, slot.y, slot.width, slot.height)
    ctx.clip()
    ctx.translate(slot.x + placement.centerX, slot.y + placement.centerY)
    ctx.rotate((placement.rotation * Math.PI) / 180)
    ctx.drawImage(
      image as any,
      -placement.drawWidth / 2,
      -placement.drawHeight / 2,
      placement.drawWidth,
      placement.drawHeight,
    )
    ctx.restore()
  }

const drawSlotWatermark = (
    ctx: CanvasRenderingContext2D,
    slot: { x: number; y: number; width: number; height: number },
    text: string,
  ) => {
    const plan = createSlotWatermarkPlan(slot as any, text, opacityId.value)
    if (!plan.enabled) return
    ctx.save()
    ctx.beginPath()
    ctx.rect(slot.x, slot.y, slot.width, slot.height)
    ctx.clip()
    ctx.globalAlpha = plan.opacity
    ctx.fillStyle = '#1f2d35'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = `500 ${plan.fontSize}px sans-serif`
    for (const position of plan.positions) {
      ctx.save()
      ctx.translate(position.x, position.y)
      ctx.rotate(plan.rotationRadians)
      ctx.fillText(plan.text, 0, 0)
      ctx.restore()
    }
    ctx.restore()
  }

async function createPdfDocument() {
  // #ifdef H5
  const { PDFDocument } = await import('pdf-lib')
  return PDFDocument.create()
  // #endif

  // #ifndef H5
  return StaticPDFDocument.create()
  // #endif
}

const writePdfFromJpg = async (jpgPath: string) => {
    const jpgBytes = await readBytes(jpgPath)
    const pdfDoc = await createPdfDocument()
    const embedded = await pdfDoc.embedJpg(jpgBytes)
    const pageSize = getPdfPageSizePoints(orientation.value)
    const page = pdfDoc.addPage([pageSize.width, pageSize.height])
    page.drawImage(embedded, {
      x: 0,
      y: 0,
      width: pageSize.width,
      height: pageSize.height,
    })
    const pdfBytes = await pdfDoc.save()
    const pdfBuffer = pdfBytes.slice().buffer as ArrayBuffer
    if (isWeb) return URL.createObjectURL(new Blob([pdfBuffer], { type: 'application/pdf' }))
    const output = getPdfOutputPath()
    if (!output || !getFileSystemManager) throw new Error('无法写入 PDF')
    await removeFileQuietly(output)
    const fs = getFileSystemManager()
    await new Promise<void>((resolve, reject) => {
      fs.writeFile({
        filePath: output,
        data: pdfBuffer,
        success: () => resolve(),
        fail: reject,
      })
    })
    return output
  }

const ensurePdf = async () => {
    if (!outputPath.value) throw new Error('请先生成排版')
    if (pdfPath.value) return pdfPath.value

    pdfGenerating.value = true
    busyAction.value = 'pdf'
    resultNote.value = '正在生成 PDF'
    const promise = pdfCache.ensure(outputPath.value, writePdfFromJpg).then((path) => {
      pdfPathRef = path
      pdfPath.value = path
      resultNote.value = 'JPG 和 PDF 均已就绪'
      return path
    })
    try {
      return await promise
    } finally {
      pdfGenerating.value = false
      busyAction.value = ''
    }
  }

const onGenerate = async () => {
    if (isBusy.value) return
    try {
      validateMaterialsForExport(
        mode.value,
        items.value.map((item) => ({ width: item.width, height: item.height })),
      )
    } catch (error: any) {
      uni.showToast({ title: error?.message || '无法生成', icon: 'none' })
      return
    }

    const watermarkText = resolveWatermarkText({
      enabled: watermarkEnabled.value,
      presetId: watermarkPresetId.value,
      customText: customWatermark.value,
    })
    if (watermarkEnabled.value && !watermarkText) {
      uni.showToast({ title: '请填写水印文字', icon: 'none' })
      return
    }

    generating.value = true
    resultNote.value = '正在排版'
    busyAction.value = 'generate'

    try {
      const slots = createLayoutSlots({
        mode: mode.value,
        orientation: orientation.value,
        count: mode.value === 'id-card' ? 2 : items.value.length,
        pairLayout: pairLayout.value,
      })
      const page = getA4PixelSize(orientation.value)
      const { canvas, ctx } = await getExportCanvasNode('#documentCopyCanvas')
      canvas.width = page.width
      canvas.height = page.height
      ctx.clearRect(0, 0, page.width, page.height)
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, page.width, page.height)

      for (let index = 0; index < slots.length; index += 1) {
        const item = items.value[index]
        const slot = slots[index]
        if (!item || !slot) continue
        await drawImageInSlot(canvas, ctx, item, slot)
        if (watermarkText) drawSlotWatermark(ctx, slot, watermarkText)
      }

      const path = await exportCanvasToTempFile(canvas, {
        width: page.width,
        height: page.height,
        fileType: 'jpg',
        quality: JPG_QUALITY,
      })
      const size = await getFileSize(path)

      releaseWebUrl(outputPath.value)
      outputPath.value = path
      invalidatePdf()
      outputSize.value = formatFileSize(size)
      outputDimensions.value = `${page.width} × ${page.height}`
      resultNote.value = '已生成 JPG，PDF 可按需生成'
    } catch (error: any) {
      resultNote.value = '生成失败'
      uni.showToast({ title: error?.message || '导出失败', icon: 'none' })
      invalidateOutputs()
    } finally {
      generating.value = false
      busyAction.value = ''
    }
  }

const onSaveImage = async () => {
    if (!outputPath.value) {
      uni.showToast({ title: '请先生成排版', icon: 'none' })
      return
    }
    if (saving.value || isBusy.value) return
    saving.value = true
    busyAction.value = 'save'
    try {
      await saveImageToAlbum({
        filePath: outputPath.value,
        permissionText: '打开权限后，就能把排版结果保存到相册。',
      })
      uni.showToast({ title: isWeb ? '已开始下载' : '已保存到相册', icon: 'success' })
    } catch (error: any) {
      if (error?.handled || isSaveCancel(error)) return
      uni.showToast({ title: error?.userMessage || '保存失败', icon: 'none' })
    } finally {
      saving.value = false
      busyAction.value = ''
    }
  }

const onPreviewPdf = async () => {
    if (!outputPath.value) {
      uni.showToast({ title: '请先生成排版', icon: 'none' })
      return
    }
    if (pdfGenerating.value) return
    try {
      const path = await ensurePdf()
      await openFile({ path, name: '证件材料复印排版.pdf' })
    } catch (error: any) {
      resultNote.value = 'PDF 操作失败'
      uni.showToast({ title: error?.message || '预览 PDF 失败', icon: 'none' })
    }
  }

const onSharePdf = async () => {
    if (!outputPath.value) {
      uni.showToast({ title: '请先生成排版', icon: 'none' })
      return
    }
    if (pdfGenerating.value) return
    try {
      const path = await ensurePdf()
      await shareFile({ path, name: '证件材料复印排版.pdf' })
    } catch (error) {
      if (isSaveCancel(error)) return
      resultNote.value = 'PDF 操作失败'
      uni.showToast({ title: friendlyError(error), icon: 'none' })
    }
  }

async function savePdfLocal() {
  if (!outputPath.value || isBusy.value) return
  try {
    const path = await ensurePdf()
    saving.value = true
    await saveTemp('证件材料复印排版.pdf', path)
    uni.showToast({ title: '已存入我的文件', icon: 'success' })
  } catch (error) {
    uni.showToast({ title: friendlyError(error), icon: 'none' })
  } finally {
    saving.value = false
  }
}

onShareAppMessage(() => ({
    imageUrl: friendShareImage(),
    title: '身份证正反面、材料图一键排成 A4，本地生成可发送 PDF',
    path: '/packages/document-copy/index/index',
  }))

onShareTimeline(() => ({
    imageUrl: timelineShareImage(),
    title: '证件材料复印排版：一键排成 A4',
  }))

const editorImageStyle = computed(() => (activeItem.value && activeSlot.value && editorPlacement.value
    ? {
        width: `${(editorPlacement.value.drawWidth / activeSlot.value.width) * 100}%`,
        height: `${(editorPlacement.value.drawHeight / activeSlot.value.height) * 100}%`,
        left: `${(editorPlacement.value.centerX / activeSlot.value.width) * 100}%`,
        top: `${(editorPlacement.value.centerY / activeSlot.value.height) * 100}%`,
        transform: `translate(-50%, -50%) rotate(${editorPlacement.value.rotation}deg)`,
      }
    : undefined))

watch(() => [activeSlot.value?.width, activeSlot.value?.height], () => {
    if (!activeSlot.value) return
    nextTick(() => {
      const query = createSelectorQuery()
      query
        .select('#documentCopyEditorHost')
        .boundingClientRect((rect) => {
          if (rect && !Array.isArray(rect) && typeof rect.width === 'number' && rect.width > 16) editorHostWidth.value = rect.width - 16
        })
        .exec()
    })
  }, { immediate: true, flush: 'post' })

const handleAction1 = () => (onSwitchMode('id-card'))

const handleAction2 = () => (onSwitchMode('materials'))

const handleAction3 = () => (onSwitchOrientation('portrait'))

const handleAction4 = () => (onSwitchOrientation('landscape'))

const handleAction5 = () => {
                      if (isBusy.value) return
                      pairLayout.value = 'vertical'
                      invalidateOutputs()
                    }

const handleAction6 = () => {
                      if (isBusy.value) return
                      pairLayout.value = 'horizontal'
                      invalidateOutputs()
                    }

const handleAction7 = (captured1: any) => { activeId.value = captured1.id }

const handleAction8 = (e: any, captured1: any) => {
                          e.stopPropagation?.()
                          moveImage(captured1, -1)
                        }

const handleAction9 = (e: any, captured1: any) => {
                          e.stopPropagation?.()
                          moveImage(captured1, 1)
                        }

const handleAction10 = (e: any, captured1: any) => {
                          e.stopPropagation?.()
                          onRemoveImage(captured1)
                        }

const handleAction11 = () => (patchActiveCrop((crop) => createDefaultCrop({ fit: 'contain', rotation: crop.rotation })))

const handleAction12 = () => (patchActiveCrop((crop) => createDefaultCrop({ fit: 'cover', rotation: crop.rotation })))

const handleAction13 = () => (patchActiveCrop((crop) => zoomCrop(crop, crop.scale + 0.2)))

const handleAction14 = () => (patchActiveCrop((crop) => zoomCrop(crop, crop.scale - 0.2)))

const handleAction15 = () => (patchActiveCrop((crop) => rotateCrop(crop, 90)))

const handleAction16 = () => (patchActiveCrop((crop) => resetCrop(crop)))

const handleAction17 = (captured1: any) => {
                    if (isBusy.value) return
                    watermarkPresetId.value = captured1.id
                    invalidateOutputs()
                  }

const handleAction18 = (e: any) => {
                  if (isBusy.value) return
                  customWatermark.value = e.detail.value
                  invalidateOutputs()
                }

const handleAction19 = (captured1: any) => {
                        if (isBusy.value) return
                        opacityId.value = captured1.id
                        invalidateOutputs()
                      }

const handleAction20 = () => (uni.previewImage({ current: outputPath.value, urls: [outputPath.value] }))
</script>

<style lang="scss" src="./index.scss"></style>
