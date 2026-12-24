<template>
<view class="shell sky-page sky-page--planet">
<NavigationBar title="拼豆" scene="planet" />
<scroll-view class="page-scroll" :scroll-y="true" :enhanced="true" :show-scrollbar="false">
<view class="page">
<ToolIntroCard title="图片变成拼豆图纸" description="导入照片，使用 MARD 221 色板生成可编辑的拼豆图纸。">
</ToolIntroCard>
<view class="panel panel--first">
<view class="card-head">
<view>
<text class="card-title">选择图片</text>
<text class="card-subtitle">JPG、PNG 等常见格式</text>
</view>
</view>
<template v-if="hasImage">
<view :class="`image-preview ${locked ? 'is-disabled' : ''}`">
<image class="preview-thumb" :src="originalPath" mode="aspectFill">
</image>
<view class="image-info">
<text class="image-title">原图已就绪</text>
<text class="image-desc">{{ originalSize }}/ {{ originalDimensions }}</text>
</view>
<view class="change-button" @tap="onChooseImage">更换</view>
<text class="design-example gold-tag" @tap="onChooseImage(true)">使用示例</text>
</view>
</template>
<template v-else>
<view class="uploader" @tap="onChooseImage">
<view class="upload-icon">
<text class="upload-icon-text">＋</text>
</view>
<view class="upload-copy">
<text class="upload-title">选择一张图片</text>
<text class="upload-desc">仅支持 JPG、JPEG、PNG</text>
</view>
</view>
</template>
</view>
<view class="panel">
<view class="card-head">
<view>
<text class="card-title">图纸参数</text>
<text class="card-subtitle">高度会按原图比例自动计算</text>
</view>
<text class="setting-value">{{ selectedGridWidth || '--' }}格宽</text>
</view>
<view class="setting-block">
<text class="setting-label">宽度格数</text>
<view class="chip-grid">
<template v-for="(item, index1) in gridPresets" :key="index1">
<view :class="`option-chip ${selectedGridWidth === item.value ? 'is-active' : ''} ${locked ? 'is-disabled' : ''}`" @tap="handleAction1(item)">{{ item.label }}</view>
</template>
</view>
</view>
<view class="setting-block">
<text class="setting-label">限制用色</text>
<view class="chip-grid">
<template v-for="(item, index2) in colorOptions" :key="index2">
<view :class="`option-chip ${colorLimit === item.value ? 'is-active' : ''} ${locked ? 'is-disabled' : ''}`" @tap="handleAction2(item)">{{ item.label }}</view>
</template>
</view>
<text class="helper-note">颜色越少越容易备料；不限色会使用完整 MARD 色板匹配。</text>
</view>
<view :class="`switch-row ${locked ? 'is-disabled' : ''}`" @tap="handleAction3()">
<view class="switch-copy">
<text class="switch-title">去除纯白背景并自动裁边</text>
<text class="switch-desc">只从图片边缘移除接近纯白的连续区域</text>
</view>
<view :class="`switch-control ${removeWhite ? 'is-on' : ''}`">
<view class="switch-dot">
</view>
</view>
</view>
<view :class="`primary-btn generate-button ${locked ? 'is-disabled' : ''}`" @tap="onGenerate">{{ isGenerating ? '正在生成' : (hasPattern ? '重新生成图纸' : '生成拼豆图纸') }}</view>
</view>
<view class="panel editor-panel">
<view class="card-head">
<view>
<text class="card-title">图纸预览与编辑</text>
<text class="card-subtitle">{{ hasPattern ? patternDimensions : '生成后可手动微调每一颗豆' }}</text>
</view>
<text :class="`result-badge ${hasPattern ? 'is-ready' : ''}`">{{ hasPattern ? `${totalBeads} 颗` : '待生成' }}</text>
</view>
<template v-if="hasPattern">
<view class="editor-toolbar">
<view class="tool-group tool-group-primary">
<template v-for="(tool, index3) in (['pan', 'pen', 'eraser'])" :key="index3">
<view :class="`tool-button ${activeTool === tool ? 'is-active' : ''}`" @tap="handleAction4(tool)">
<text>{{ tool === 'pan' ? '移动' : tool === 'pen' ? '画笔' : '橡皮' }}</text>
</view>
</template>
</view>
</view>
<view class="color-picker-card" @tap="handleAction5()">
<view class="color-preview-shell">
<view class="color-preview" :style="{ background: selectedColorHex }">
</view>
</view>
<view class="color-picker-copy">
<text class="color-picker-label">当前拼豆颜色</text>
<text class="color-picker-value">{{ selectedColorCode }}</text>
</view>
<view class="color-picker-action">
<text>点击更换</text>
<text class="chevron">›</text>
</view>
</view>
<view class="editor-toolbar toolbar-secondary">
<view class="tool-group">
<view :class="`square-button ${canUndo ? '' : 'is-disabled'}`" @tap="onUndo">
<text>撤销</text>
</view>
<view :class="`square-button ${canRedo ? '' : 'is-disabled'}`" @tap="onRedo">
<text>重做</text>
</view>
</view>
<view class="zoom-group">
<view class="zoom-button" @tap="handleAction6()">－</view>
<text class="zoom-value">{{ editorZoom }}×</text>
<view class="zoom-button" @tap="handleAction7()">＋</view>
</view>
</view>
<view class="editor-scroll">
<view class="editor-stage">
<canvas type="2d" id="editorCanvas" canvas-id="editorCanvas" class="editor-canvas" :style="{ width: `${editorWidth}px`, height: `${editorHeight}px`, left: `${editorCanvasLeft}px`, top: `${editorCanvasTop}px`, }" @touchstart="onEditorTouchStart" @touchmove="onEditorTouchMove" @touchend="onEditorTouchEnd" @touchcancel="onEditorTouchEnd"
  @pointerdown="onEditorPointer" @pointermove="onEditorPointer" @pointerup="onEditorPointer" @pointercancel="onEditorPointer" @lostpointercapture="onEditorPointer">
</canvas>
</view>
</view>
<text class="editor-tip">移动模式可拖动画布；画笔或橡皮支持连续滑动操作。</text>
</template>
<template v-else>
<text class="result-empty">选择图片并设置格数后，拼豆网格会显示在这里。所有转换都在当前设备完成。</text>
</template>
</view>
<template v-if="hasPattern">
<view class="panel">
<view class="card-head">
<view>
<text class="card-title">MARD 色号用量</text>
<text class="card-subtitle">{{ colorStats.length }}种颜色，共 {{ totalBeads }}颗</text>
</view>
<text class="replace-hint">点色号可整版替换</text>
</view>
<view class="stats-list">
<template v-for="(item, index4) in colorStats" :key="index4">
<view class="stat-item" @tap="handleAction8(item)">
<view class="stat-swatch" :style="{ background: item.hex, color: item.textColor }">{{ item.code }}</view>
<view class="stat-main">
<text class="stat-code">MARD {{ item.code }}</text>
<text class="stat-hex">{{ item.hex }}</text>
</view>
<view class="stat-count">
<text class="stat-number">{{ item.count }}颗</text>
<text class="stat-percent">{{ item.percent }}</text>
</view>
</view>
</template>
</view>
</view>
</template>
<view class="panel export-panel">
<view class="card-head">
<view>
<text class="card-title">导出图纸</text>
<text class="card-subtitle">PNG 包含坐标、网格、色号和用量统计</text>
</view>
<text :class="`result-badge ${hasExport ? 'is-ready' : ''}`">{{ hasExport ? outputSize : '待导出' }}</text>
</view>
<template v-if="hasExport">
<view class="export-preview" @tap="onPreviewExport">
<image class="export-image" :src="outputPath" mode="aspectFit">
</image>
<text class="preview-mask">点击查看完整图纸</text>
</view>
</template>
<view :class="`primary-btn export-button ${isExporting ? 'is-disabled' : ''}`" @tap="onExport">{{ isExporting ? '正在导出' : (hasExport ? '重新导出 PNG' : '导出高清 PNG') }}</view>
<MediaResultActions :available="hasExport && Boolean(outputPath)" :busy="isSaving || isExporting || isGenerating" :title="hasExport ? '高清拼豆图纸已生成' : '导出后可' + mediaSaveLabel" :desc="hasExport ? '屏幕色仅供参考，实体豆可能存在色差' : '图纸会以 PNG 格式生成'" @save="onSave">
</MediaResultActions>
</view>
</view>
</scroll-view>
<template v-if="showPalette">
<view class="palette-overlay" @tap="handleAction9()">
<view class="palette-sheet" @tap="handleAction10($event)">
<view class="palette-head">
<view>
<text class="palette-title">{{ paletteTitle }}</text>
<text class="palette-desc">MARD 221 标准色 · 屏幕近似值</text>
</view>
<view class="palette-close" @tap="handleAction11()">关闭</view>
</view>
<scroll-view class="palette-scroll" :scroll-y="true" :enhanced="true" :show-scrollbar="false">
<view class="palette-grid">
<template v-for="(item, index5) in fullPalette" :key="index5">
<view :class="`palette-color ${selectedPaletteIndex === item.index && replaceFromPaletteIndex < 0 ? 'is-selected' : ''}`" @tap="handleAction12(item)">
<template v-if="selectedPaletteIndex === item.index && replaceFromPaletteIndex < 0">
<view class="palette-selected-mark">
<text class="palette-check">✓</text>
</view>
</template>
<view class="palette-swatch" :style="{ background: item.hex, color: item.textColor }">{{ item.code }}</view>
<text class="palette-hex">{{ item.hex }}</text>
</view>
</template>
</view>
</scroll-view>
</view>
</view>
</template>
<canvas type="2d" id="sourceCanvas" canvas-id="sourceCanvas" class="hidden-canvas">
</canvas>
<canvas type="2d" id="exportCanvas" canvas-id="exportCanvas" class="hidden-canvas">
</canvas>
</view>
</template>

<script setup lang="ts">
import { mediaSavedMessage, mediaSaveLabel } from '@/utils/image-save'
import { isWeb } from '@/utils/web-files'
import { friendShareImage, timelineShareImage } from '@/utils/share'
import { computed, onBeforeUnmount, onMounted, shallowRef, watch } from 'vue'

import { onShareAppMessage, onShareTimeline } from '@dcloudio/uni-app'

import { createSelectorQuery } from '@/utils/wechat'

import NavigationBar from '@/components/NavigationBar/index.vue'

import MediaResultActions from '@/packages/tools/components/MediaResultActions/index.vue'

import ToolIntroCard from '@/packages/tools/components/ToolIntroCard/index.vue'

import {
  CanvasNode,
  exportCanvasToTempFile,
  formatFileSize,
  getCanvasNode,
  getFileSize,
  loadCanvasImage,
} from '@/utils/canvas'

import { chooseImages } from '@/utils/image-picker'

import { isSaveCancel, saveImageToAlbum } from '@/utils/image-save'

import {
  generatePattern,
  getPatternStats,
  replacePatternColor,
  type Pattern,
  type PatternStat,
} from '@/utils/pindou-engine'

import { MARD_PALETTE, type MardColor } from '@/utils/pindou-palette'

const DEFAULT_GRID_WIDTH = 32

const MAX_GRID_HEIGHT = 120

const MAX_HISTORY = 20

const MAX_EXPORT_SIDE = 4096

const MAX_EDITOR_BACKING_SIDE = 3072

const BASE_EDITOR_CELL = 18

const EDITOR_FIT_PADDING = 12

const MIN_EDITOR_ZOOM = 0.6

const MAX_EDITOR_ZOOM = 6

const EDITOR_ZOOM_STEP = 0.5

const gridPresets = [16, 24, 32, 40, 52, 72].map((value) => ({
  label: `${value} 格`,
  value,
}))

const colorOptions = [8, 12, 16, 20, 24, 0].map((value) => ({
  label: value ? `${value} 色` : '不限',
  value,
}))

type ActiveTool = 'pan' | 'pen' | 'eraser'

interface ColorStatView extends PatternStat {
  percent: string
  textColor: string
}

interface DisplayPaletteColor extends MardColor {
  textColor: string
}

interface TouchCell {
  column: number
  row: number
}

interface PanTouch {
  x: number
  y: number
  left: number
  top: number
}

interface Viewport {
  width: number
  height: number
}

const getContrastColor = (color: { r: number; g: number; b: number }) => {
  const luminance = (color.r * 0.299) + (color.g * 0.587) + (color.b * 0.114)
  return luminance > 165 ? '#20302b' : '#ffffff'
}

const getPixelRatio = () => {
  try {
    if (uni.getWindowInfo) return uni.getWindowInfo().pixelRatio || 1
    return uni.getSystemInfoSync().pixelRatio || 1
  } catch {
    return 1
  }
}

function mountedEffect(effect: () => void | (() => void)) {
  let cleanup: void | (() => void)
  onMounted(() => { cleanup = effect() })
  onBeforeUnmount(() => { if (cleanup) cleanup() })
}

let patternRef: Pattern | null = null

let history: number[][] = []

let future: number[][] = []

let canvasCache: Record<string, { canvas: CanvasNode; ctx: CanvasRenderingContext2D }> = {}

let strokeSnapshot: number[] | null = null

let strokeChanged = false

let lastStrokeCell: TouchCell | null = null

let patternRevision = 0

let imageRequestId = 0

let imageInfoRef: { width: number; height: number } | null = null

let editorFitCell = BASE_EDITOR_CELL

let editorViewport: Viewport | null = null

let editorCanvasLeftRef: number | null = null

let editorCanvasTopRef: number | null = null

let panTouch: PanTouch | null = null

let drawTimer: ReturnType<typeof setTimeout> | null = null

const selectedGridWidth = shallowRef(DEFAULT_GRID_WIDTH)
const colorLimit = shallowRef(16)
const removeWhite = shallowRef(false)
const originalPath = shallowRef('')
const originalSize = shallowRef('--')
const originalDimensions = shallowRef('--')
const hasImage = shallowRef(false)
const isLoadingImage = shallowRef(false)
const isGenerating = shallowRef(false)
const hasPattern = shallowRef(false)
const patternDimensions = shallowRef('--')
const totalBeads = shallowRef(0)
const colorStats = shallowRef<ColorStatView[]>([])
const activeTool = shallowRef<ActiveTool>('pan')
const selectedPaletteIndex = shallowRef(-1)
const selectedColorCode = shallowRef('选择颜色')
const selectedColorHex = shallowRef('#dfe9e5')
const canUndo = shallowRef(false)
const canRedo = shallowRef(false)
const editorZoom = shallowRef(1)
const editorWidth = shallowRef(1)
const editorHeight = shallowRef(1)
const editorCanvasLeft = shallowRef(0)
const editorCanvasTop = shallowRef(0)
const showPalette = shallowRef(false)
const paletteTitle = shallowRef('选择 MARD 颜色')
const replaceFromPaletteIndex = shallowRef(-1)
const hasManualChanges = shallowRef(false)
const isExporting = shallowRef(false)
const hasExport = shallowRef(false)
const outputPath = shallowRef('')
const outputSize = shallowRef('--')
const isSaving = shallowRef(false)
const fullPalette = computed(() => (
    MARD_PALETTE.map((color) => ({
      ...color,
      textColor: getContrastColor(color),
    }))
  ))

const isPatternLocked = () => (
    isLoadingImage.value || isGenerating.value || isExporting.value || isSaving.value
  )

const getCanvas = async (selector: string) => {
    if (canvasCache[selector]) {
      return canvasCache[selector]
    }
    const value = await getCanvasNode(selector)
    canvasCache[selector] = value
    return value
  }

const drawPatternGrid = (
    ctx: CanvasRenderingContext2D,
    options: {
      originX: number
      originY: number
      cellSize: number
      showCodes: boolean
      beadStyle: boolean
    },
  ) => {
    const pattern = patternRef
    if (!pattern) return

    const { originX, originY, cellSize, showCodes, beadStyle } = options
    const fontSize = Math.max(7, Math.floor(cellSize * 0.28))
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = `600 ${fontSize}px sans-serif`

    pattern.cells.forEach((paletteIndex, index) => {
      const column = index % pattern.width
      const row = Math.floor(index / pattern.width)
      const x = originX + (column * cellSize)
      const y = originY + (row * cellSize)

      if (paletteIndex < 0) {
        ctx.fillStyle = (column + row) % 2 ? '#f7eee8' : '#ffffff'
        ctx.fillRect(x, y, cellSize, cellSize)
      } else {
        const color = MARD_PALETTE[paletteIndex]
        ctx.fillStyle = color.hex
        ctx.fillRect(x, y, cellSize, cellSize)

        if (beadStyle && cellSize >= 12) {
          ctx.beginPath()
          ctx.fillStyle = 'rgba(255, 255, 255, 0.42)'
          ctx.arc(x + (cellSize / 2), y + (cellSize / 2), Math.max(1.2, cellSize * 0.12), 0, Math.PI * 2)
          ctx.fill()
        }

        if (showCodes) {
          ctx.fillStyle = getContrastColor(color)
          ctx.fillText(color.code, x + (cellSize / 2), y + (cellSize / 2))
        }
      }

      ctx.strokeStyle = (column % 5 === 0 || row % 5 === 0)
        ? 'rgba(112, 56, 40, 0.32)'
        : 'rgba(112, 56, 40, 0.14)'
      ctx.lineWidth = (column % 5 === 0 || row % 5 === 0) ? 1 : 0.5
      ctx.strokeRect(x, y, cellSize, cellSize)
    })
  }

const drawEditor = async () => {
    if (!patternRef || !hasPattern.value) return

    try {
      const { canvas, ctx } = await getCanvas('#editorCanvas')
      const width = editorWidth.value
      const height = editorHeight.value
      const renderScale = Math.min(
        getPixelRatio(),
        MAX_EDITOR_BACKING_SIDE / width,
        MAX_EDITOR_BACKING_SIDE / height,
      )
      canvas.width = Math.max(1, Math.round(width * renderScale))
      canvas.height = Math.max(1, Math.round(height * renderScale))
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.scale(renderScale, renderScale)
      drawPatternGrid(ctx, {
        originX: 0,
        originY: 0,
        cellSize: width / patternRef.width,
        showCodes: width / patternRef.width >= 27,
        beadStyle: true,
      })
    } catch {
      // canvas may not be mounted yet
    }
  }

const getEditorPanBounds = (canvasWidth: number, canvasHeight: number) => {
    const viewport = editorViewport || {
      width: canvasWidth,
      height: canvasHeight,
    }
    const horizontalSpace = viewport.width - canvasWidth
    const verticalSpace = viewport.height - canvasHeight
    return {
      minLeft: Math.min(0, horizontalSpace),
      maxLeft: Math.max(0, horizontalSpace),
      minTop: Math.min(0, verticalSpace),
      maxTop: Math.max(0, verticalSpace),
    }
  }

const refreshPatternView = (options: {
    anchor?: { x: number; y: number }
    resetPosition?: boolean
    zoom?: number
  } = {}) => {
    const pattern = patternRef
    if (!pattern) return

    const usage = getPatternStats(pattern.cells)
    pattern.stats = usage.stats
    pattern.totalBeads = usage.totalBeads

    const nextColorStats: ColorStatView[] = usage.stats.map((item) => ({
      ...item,
      percent: usage.totalBeads
        ? `${(item.count * 100 / usage.totalBeads).toFixed(1)}%`
        : '0%',
      textColor: getContrastColor(item),
    }))

    const zoomValue = options.zoom ?? editorZoom.value
    const cellSize = (editorFitCell || BASE_EDITOR_CELL) * zoomValue
    const nextEditorWidth = Math.max(1, Math.round(pattern.width * cellSize))
    const nextEditorHeight = Math.max(1, Math.round(pattern.height * cellSize))
    const viewport = editorViewport || {
      width: nextEditorWidth,
      height: nextEditorHeight,
    }
    const bounds = getEditorPanBounds(nextEditorWidth, nextEditorHeight)

    let nextLeft = Number.isFinite(editorCanvasLeftRef as number)
      ? (editorCanvasLeftRef as number)
      : (viewport.width - nextEditorWidth) / 2
    let nextTop = Number.isFinite(editorCanvasTopRef as number)
      ? (editorCanvasTopRef as number)
      : (viewport.height - nextEditorHeight) / 2

    if (options.anchor) {
      nextLeft = (viewport.width / 2) - (options.anchor.x * nextEditorWidth)
      nextTop = (viewport.height / 2) - (options.anchor.y * nextEditorHeight)
    } else if (options.resetPosition) {
      nextLeft = (viewport.width - nextEditorWidth) / 2
      nextTop = (viewport.height - nextEditorHeight) / 2
    }

    nextLeft = Math.min(Math.max(bounds.minLeft, nextLeft), bounds.maxLeft)
    nextTop = Math.min(Math.max(bounds.minTop, nextTop), bounds.maxTop)
    editorCanvasLeftRef = nextLeft
    editorCanvasTopRef = nextTop

    patternDimensions.value = `${pattern.width} × ${pattern.height} 格`
    totalBeads.value = usage.totalBeads
    colorStats.value = nextColorStats
    editorWidth.value = nextEditorWidth
    editorHeight.value = nextEditorHeight
    editorCanvasLeft.value = nextLeft
    editorCanvasTop.value = nextTop
    canUndo.value = history.length > 0
    canRedo.value = future.length > 0
  }

const measureEditorViewport = () => new Promise<Viewport>((resolve, reject) => {
    createSelectorQuery()
      .select('.editor-scroll')
      .fields({ size: true }, () => {})
      .exec((res) => {
        const rect = res?.[0]
        if (!rect?.width || !rect?.height) {
          reject(new Error('editor viewport not found'))
          return
        }
        resolve({ width: rect.width, height: rect.height })
      })
  })

const fitEditorView = async () => {
    const pattern = patternRef
    if (!pattern) return

    try {
      const viewport = await measureEditorViewport()
      if (patternRef !== pattern) return
      const availableWidth = Math.max(1, viewport.width - (EDITOR_FIT_PADDING * 2))
      const availableHeight = Math.max(1, viewport.height - (EDITOR_FIT_PADDING * 2))
      editorViewport = viewport
      editorFitCell = Math.max(0.1, Math.min(
        availableWidth / pattern.width,
        availableHeight / pattern.height,
      ))
      editorCanvasLeftRef = null
      editorCanvasTopRef = null
      editorZoom.value = 1
      editorCanvasLeft.value = 0
      editorCanvasTop.value = 0
      refreshPatternView({ resetPosition: true })
    } catch {
      if (patternRef !== pattern) return
      editorFitCell = BASE_EDITOR_CELL
      refreshPatternView()
    }
  }

const clearPattern = () => {
    patternRef = null
    patternRevision += 1
    history = []
    future = []
    delete canvasCache['#editorCanvas']
    hasPattern.value = false
    patternDimensions.value = '--'
    totalBeads.value = 0
    colorStats.value = []
    hasManualChanges.value = false
    hasExport.value = false
    outputPath.value = ''
    outputSize.value = '--'
    canUndo.value = false
    canRedo.value = false
  }

const markManualChange = () => {
    patternRevision += 1
    hasManualChanges.value = true
    hasExport.value = false
    outputPath.value = ''
    outputSize.value = '--'
    canUndo.value = history.length > 0
    canRedo.value = future.length > 0
  }

const pushHistory = (cells: number[]) => {
    history.push(cells)
    if (history.length > MAX_HISTORY) history.shift()
  }

const loadImage = async (filePath: string, knownSize: number | undefined, requestId: number) => {
    try {
      const info = await uni.getImageInfo({ src: filePath })
      const size = await getFileSize(filePath, knownSize)
      if (requestId !== imageRequestId) return

      imageInfoRef = { width: info.width, height: info.height }
      clearPattern()
      originalPath.value = filePath
      originalSize.value = formatFileSize(size)
      originalDimensions.value = `${info.width} × ${info.height}`
      hasImage.value = true
      isLoadingImage.value = false
    } catch {
      if (requestId !== imageRequestId) return
      isLoadingImage.value = false
      uni.showToast({ title: '仅支持 JPG、JPEG、PNG 图片', icon: 'none' })
    }
  }

const onChooseImage = async (sample: unknown = false) => {
    if (isPatternLocked()) return

    const requestId = imageRequestId + 1
    imageRequestId = requestId
    isLoadingImage.value = true

    const files = await chooseImages({ sample: sample === true })
    const file = files[0]
    if (!file?.tempFilePath) {
      if (requestId === imageRequestId) isLoadingImage.value = false
      return
    }

    await loadImage(file.tempFilePath, file.size, requestId)
  }

const generateNow = async () => {
    if (isPatternLocked()) return
    const gridWidth = Math.round(Number(selectedGridWidth.value))
    if (gridWidth < 10 || gridWidth > 100) {
      uni.showToast({ title: '宽度请输入 10–100', icon: 'none' })
      return
    }

    const sourcePath = originalPath.value
    const imageInfo = imageInfoRef
    if (!sourcePath || !imageInfo) {
      uni.showToast({ title: '请先选择图片', icon: 'none' })
      return
    }

    const gridHeight = Math.max(1, Math.round(gridWidth * imageInfo.height / imageInfo.width))
    if (gridHeight > MAX_GRID_HEIGHT) {
      uni.showToast({ title: '图片比例过长，请先裁剪原图', icon: 'none' })
      return
    }

    isGenerating.value = true

    try {
      const { canvas, ctx } = await getCanvas('#sourceCanvas')
      const image = await loadCanvasImage(canvas, sourcePath)
      canvas.width = gridWidth
      canvas.height = gridHeight
      ctx.clearRect(0, 0, gridWidth, gridHeight)
      ctx.drawImage(image as any, 0, 0, gridWidth, gridHeight)
      const imageData = ctx.getImageData(0, 0, gridWidth, gridHeight)
      const pattern = generatePattern(imageData, gridWidth, gridHeight, {
        colorLimit: colorLimit.value,
        removeWhite: removeWhite.value,
      })

      if (!pattern.cells.length) {
        throw { userMessage: '去除白底后没有可用内容' }
      }

      patternRef = pattern
      patternRevision += 1
      history = []
      future = []
      const firstColor = pattern.stats[0]

      isGenerating.value = false
      hasPattern.value = true
      hasManualChanges.value = false
      hasExport.value = false
      outputPath.value = ''
      outputSize.value = '--'
      activeTool.value = 'pan'
      selectedPaletteIndex.value = firstColor ? firstColor.paletteIndex : -1
      selectedColorCode.value = firstColor ? firstColor.code : '选择颜色'
      selectedColorHex.value = firstColor ? firstColor.hex : '#dfe9e5'
      canUndo.value = false
      canRedo.value = false
      editorZoom.value = 1
      editorCanvasLeft.value = 0
      editorCanvasTop.value = 0
      editorFitCell = 0
      editorViewport = null
      editorCanvasLeftRef = null
      editorCanvasTopRef = null
      await fitEditorView()
    } catch (error: any) {
      isGenerating.value = false
      uni.showToast({
        title: error?.userMessage || '生成失败，请重试',
        icon: 'none',
      })
    }
  }

const onGenerate = () => {
    if (!originalPath.value || !imageInfoRef) {
      uni.showToast({ title: '请先选择图片', icon: 'none' })
      return
    }
    if (isPatternLocked()) return

    if (hasPattern.value && hasManualChanges.value) {
      uni.showModal({
        title: '重新生成图纸？',
        content: '重新生成会清除当前手工修改和撤销记录。',
        confirmText: '重新生成',
        success: (res) => {
          if (res.confirm) generateNow()
        },
      })
      return
    }

    generateNow()
  }

const openPalette = (fromPaletteIndex = -1) => {
    const replaceColor = fromPaletteIndex >= 0 ? MARD_PALETTE[fromPaletteIndex] : null
    showPalette.value = true
    replaceFromPaletteIndex.value = fromPaletteIndex
    paletteTitle.value = replaceColor ? `将 ${replaceColor.code} 整版替换为` : '选择 MARD 颜色'
  }

const onPaletteColorTap = (paletteIndex: number) => {
    const color = MARD_PALETTE[paletteIndex]
    if (!color) return

    if (replaceFromPaletteIndex.value >= 0 && patternRef) {
      if (isPatternLocked()) return
      const fromIndex = replaceFromPaletteIndex.value
      if (fromIndex !== paletteIndex) {
        pushHistory(patternRef.cells.slice())
        patternRef.cells = replacePatternColor(
          patternRef.cells,
          fromIndex,
          paletteIndex,
        )
        future = []
        markManualChange()
      }
    }

    selectedPaletteIndex.value = paletteIndex
    selectedColorCode.value = color.code
    selectedColorHex.value = color.hex
    activeTool.value = 'pen'
    showPalette.value = false
    replaceFromPaletteIndex.value = -1
    if (patternRef) refreshPatternView()
  }

const changeZoom = (offset: number) => {
    const next = Math.min(Math.max(editorZoom.value + offset, MIN_EDITOR_ZOOM), MAX_EDITOR_ZOOM)
    if (next === editorZoom.value) return

    const viewport = editorViewport
    const anchor = viewport && editorWidth.value && editorHeight.value
      ? {
        x: Math.min(Math.max(((viewport.width / 2) - (editorCanvasLeftRef || 0)) / editorWidth.value, 0), 1),
        y: Math.min(Math.max(((viewport.height / 2) - (editorCanvasTopRef || 0)) / editorHeight.value, 0), 1),
      }
      : null

    const nextZoom = Number(next.toFixed(1))
    editorZoom.value = nextZoom
    refreshPatternView({ anchor: anchor || undefined, zoom: nextZoom })
  }

const applyPatternCell = (column: number, row: number) => {
    const pattern = patternRef
    if (!pattern) return
    const index = (row * pattern.width) + column
    const nextValue = activeTool.value === 'eraser' ? -1 : selectedPaletteIndex.value
    if (nextValue < -1 || pattern.cells[index] === nextValue) return
    pattern.cells[index] = nextValue
    strokeChanged = true
  }

const applyStrokeLine = (start: TouchCell, end: TouchCell) => {
    let x = start.column
    let y = start.row
    const dx = Math.abs(end.column - start.column)
    const dy = Math.abs(end.row - start.row)
    const sx = start.column < end.column ? 1 : -1
    const sy = start.row < end.row ? 1 : -1
    let error = dx - dy

    while (true) {
      applyPatternCell(x, y)
      if (x === end.column && y === end.row) break
      const doubled = error * 2
      if (doubled > -dy) {
        error -= dy
        x += sx
      }
      if (doubled < dx) {
        error += dx
        y += sy
      }
    }
  }

const scheduleEditorDraw = () => {
    if (drawTimer) return
    drawTimer = setTimeout(() => {
      drawTimer = null
      drawEditor()
    }, 16)
  }

const getEditorTouchPoint = (touch: any) => {
    if (!touch) return null
    const x = [touch.clientX, touch.pageX, touch.x].find(Number.isFinite)
    const y = [touch.clientY, touch.pageY, touch.y].find(Number.isFinite)
    return Number.isFinite(x) && Number.isFinite(y) ? { x: x as number, y: y as number } : null
  }

const applyTouch = (event: any) => {
    const touch = event.touches?.[0]
    if (!touch || !patternRef) return
    const x = Number.isFinite(touch.x) ? touch.x : touch.clientX
    const y = Number.isFinite(touch.y) ? touch.y : touch.clientY
    const column = Math.floor(x * patternRef.width / editorWidth.value)
    const row = Math.floor(y * patternRef.height / editorHeight.value)

    if (column < 0 || row < 0 || column >= patternRef.width || row >= patternRef.height) return

    const cell = { column, row }
    if (lastStrokeCell) {
      applyStrokeLine(lastStrokeCell, cell)
    } else {
      applyPatternCell(column, row)
    }
    lastStrokeCell = cell
    scheduleEditorDraw()
  }

const onEditorTouchStart = (event: any) => {
    if (!patternRef || isPatternLocked()) return
    if (activeTool.value === 'pan') {
      const touch = event.touches?.[0]
      const point = getEditorTouchPoint(touch)
      if (!point) return
      panTouch = {
        x: point.x,
        y: point.y,
        left: editorCanvasLeftRef || 0,
        top: editorCanvasTopRef || 0,
      }
      return
    }
    strokeSnapshot = patternRef.cells.slice()
    strokeChanged = false
    lastStrokeCell = null
    applyTouch(event)
  }

const onEditorTouchMove = (event: any) => {
    if (activeTool.value === 'pan') {
      const touch = event.touches?.[0]
      const point = getEditorTouchPoint(touch)
      if (!point || !panTouch) return
      const bounds = getEditorPanBounds(editorWidth.value, editorHeight.value)
      const left = Math.min(Math.max(
        bounds.minLeft,
        panTouch.left + (point.x - panTouch.x),
      ), bounds.maxLeft)
      const top = Math.min(Math.max(
        bounds.minTop,
        panTouch.top + (point.y - panTouch.y),
      ), bounds.maxTop)
      editorCanvasLeftRef = left
      editorCanvasTopRef = top
      editorCanvasLeft.value = left
      editorCanvasTop.value = top
      return
    }
    applyTouch(event)
  }

const onEditorTouchEnd = () => {
    if (activeTool.value === 'pan') {
      panTouch = null
      return
    }
    if (strokeChanged && strokeSnapshot) {
      pushHistory(strokeSnapshot)
      future = []
      markManualChange()
      refreshPatternView()
    }
    strokeSnapshot = null
    strokeChanged = false
    lastStrokeCell = null
  }

let editorPointer: number | undefined
function onEditorPointer(event: Event) {
  const pointer = event as PointerEvent
  if (!isWeb || pointer.pointerType === 'touch') return
  const target = pointer.currentTarget as HTMLElement
  if (pointer.type === 'pointerdown') {
    if (pointer.button !== 0 || !patternRef || isPatternLocked()) return
    pointer.preventDefault()
    editorPointer = pointer.pointerId
    target.setPointerCapture(pointer.pointerId)
  } else if (editorPointer !== pointer.pointerId) return
  const bounds = target.getBoundingClientRect()
  const touch = { clientX: pointer.clientX, clientY: pointer.clientY, x: pointer.clientX - bounds.left, y: pointer.clientY - bounds.top }
  if (pointer.type === 'pointerdown') onEditorTouchStart({ touches: [touch] })
  else if (pointer.type === 'pointermove') onEditorTouchMove({ touches: [touch] })
  else {
    editorPointer = undefined
    onEditorTouchEnd()
  }
}

const onUndo = () => {
    if (!patternRef || !history.length || isPatternLocked()) return
    future.push(patternRef.cells.slice())
    patternRef.cells = history.pop() || []
    markManualChange()
    refreshPatternView()
  }

const onRedo = () => {
    if (!patternRef || !future.length || isPatternLocked()) return
    pushHistory(patternRef.cells.slice())
    patternRef.cells = future.pop() || []
    markManualChange()
    refreshPatternView()
  }

const renderExport = async (canvas: CanvasNode, ctx: CanvasRenderingContext2D) => {
    const pattern = patternRef
    if (!pattern) throw new Error('no pattern')

    const stats = getPatternStats(pattern.cells).stats
    const margin = 40
    const headerHeight = 94
    const coordinateSize = 34
    const legendColumns = stats.length > 80
      ? 5
      : (stats.length > 36 ? 4 : (pattern.width < 20 ? 2 : 3))
    const legendRowHeight = 42
    const legendRows = Math.ceil(stats.length / legendColumns)
    const legendHeight = stats.length ? 54 + (legendRows * legendRowHeight) : 0
    const verticalRoom = MAX_EXPORT_SIDE - (margin * 2) - headerHeight - coordinateSize - legendHeight
    const horizontalRoom = MAX_EXPORT_SIDE - (margin * 2) - coordinateSize
    const cellSize = Math.floor(Math.min(
      36,
      horizontalRoom / pattern.width,
      verticalRoom / pattern.height,
    ))

    if (cellSize < 12) {
      throw { userMessage: '图纸过大，请减少网格尺寸' }
    }

    const gridWidth = pattern.width * cellSize
    const gridHeight = pattern.height * cellSize
    const legendMinimumWidth = legendColumns * 230
    const width = Math.ceil(Math.min(
      MAX_EXPORT_SIDE,
      Math.max(
        (margin * 2) + coordinateSize + gridWidth,
        (margin * 2) + legendMinimumWidth,
      ),
    ))
    const height = Math.ceil((margin * 2) + headerHeight + coordinateSize + gridHeight + legendHeight)
    const gridX = Math.max(
      margin + coordinateSize,
      Math.round((width - gridWidth + coordinateSize) / 2),
    )
    const gridY = margin + headerHeight + coordinateSize

    canvas.width = width
    canvas.height = height
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, width, height)
    ctx.fillStyle = '#8f3f2e'
    ctx.font = '700 34px sans-serif'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'top'
    ctx.fillText('拼豆图纸 · MARD 221 色板', margin, margin)
    ctx.fillStyle = '#806b63'
    ctx.font = '500 18px sans-serif'
    ctx.fillText(
      `${pattern.width} × ${pattern.height} 格  ·  ${pattern.totalBeads} 颗  ·  ${stats.length} 种颜色`,
      margin,
      margin + 48,
    )

    ctx.fillStyle = '#7c6860'
    ctx.font = '600 11px sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    for (let column = 0; column < pattern.width; column += 1) {
      if (pattern.width > 52 && column % 5 !== 0) continue
      ctx.fillText(String(column + 1), gridX + (column * cellSize) + (cellSize / 2), gridY - 17)
    }
    ctx.textAlign = 'right'
    for (let row = 0; row < pattern.height; row += 1) {
      if (pattern.height > 52 && row % 5 !== 0) continue
      ctx.fillText(String(row + 1), gridX - 9, gridY + (row * cellSize) + (cellSize / 2))
    }

    drawPatternGrid(ctx, {
      originX: gridX,
      originY: gridY,
      cellSize,
      showCodes: cellSize >= 22,
      beadStyle: false,
    })

    if (stats.length) {
      const legendY = gridY + gridHeight + 34
      const legendX = margin
      const columnWidth = (width - (margin * 2)) / legendColumns
      ctx.textAlign = 'left'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = '#8f3f2e'
      ctx.font = '700 22px sans-serif'
      ctx.fillText('MARD 色号用量', legendX, legendY)

      stats.forEach((item, index) => {
        const column = index % legendColumns
        const row = Math.floor(index / legendColumns)
        const x = legendX + (column * columnWidth)
        const y = legendY + 34 + (row * legendRowHeight)
        ctx.fillStyle = item.hex
        ctx.fillRect(x, y, 28, 28)
        ctx.strokeStyle = '#ead8ce'
        ctx.lineWidth = 1
        ctx.strokeRect(x, y, 28, 28)
        ctx.fillStyle = '#3d2a25'
        ctx.font = '600 16px sans-serif'
        ctx.fillText(`${item.code}  ${item.count} 颗`, x + 38, y + 14)
      })
    }

    return exportCanvasToTempFile(canvas, {
      width,
      height,
      fileType: 'png',
    })
  }

const onExport = async () => {
    if (!patternRef || isPatternLocked()) {
      if (!patternRef) uni.showToast({ title: '请先生成图纸', icon: 'none' })
      return
    }

    const exportRevision = patternRevision
    isExporting.value = true

    try {
      const { canvas, ctx } = await getCanvas('#exportCanvas')
      const path = await renderExport(canvas, ctx)
      const size = await getFileSize(path)
      if (exportRevision !== patternRevision) {
        throw { userMessage: '图纸已变化，请重新导出' }
      }
      isExporting.value = false
      hasExport.value = true
      outputPath.value = path
      outputSize.value = formatFileSize(size)
    } catch (error: any) {
      isExporting.value = false
      uni.showToast({
        title: error?.userMessage || '导出失败，请重试',
        icon: 'none',
      })
    }
  }

const onPreviewExport = () => {
    if (!outputPath.value) return
    uni.previewImage({ current: outputPath.value, urls: [outputPath.value] })
  }

const onSave = async () => {
    if (!outputPath.value) {
      uni.showToast({ title: '请先导出图纸', icon: 'none' })
      return
    }
    if (isSaving.value || isExporting.value || isGenerating.value) return

    isSaving.value = true
    try {
      await saveImageToAlbum({
        filePath: outputPath.value,
        permissionText: '打开权限后，就能把拼豆图纸保存到相册。',
      })
      isSaving.value = false
      uni.showToast({ title: mediaSavedMessage, icon: 'success' })
    } catch (error: any) {
      isSaving.value = false
      if (error?.handled || isSaveCancel(error)) return
      uni.showToast({
        title: error?.userMessage || '保存失败',
        icon: 'none',
      })
    }
  }

onShareAppMessage(() => ({
    imageUrl: friendShareImage(),
    title: '把图片转换成可编辑的 MARD 拼豆图纸',
    path: '/packages/tools/pindou/pindou',
  }))

onShareTimeline(() => ({
    imageUrl: timelineShareImage(),
    title: '拼豆工具：图片本地生成 MARD 色号图纸',
  }))

const locked = isPatternLocked()

mountedEffect(() => () => {
    if (drawTimer) clearTimeout(drawTimer)
    canvasCache = {}
  })

watch(() => [hasPattern.value, editorWidth.value, editorHeight.value, editorCanvasLeft.value, editorCanvasTop.value], () => {
    if (hasPattern.value) drawEditor()
  }, { immediate: true, flush: 'post' })

const handleAction1 = (captured1: any) => {
                      if (locked) return
                      selectedGridWidth.value = captured1.value
                    }

const handleAction2 = (captured1: any) => {
                      if (locked) return
                      colorLimit.value = captured1.value
                    }

const handleAction3 = () => {
                if (locked) return
                removeWhite.value = !removeWhite.value
              }

const handleAction4 = (captured1: any) => {
                          if (captured1 === 'pen' && selectedPaletteIndex.value < 0) {
                            openPalette()
                            return
                          }
                          activeTool.value = captured1
                        }

const handleAction5 = () => (openPalette())

const handleAction6 = () => (changeZoom(-EDITOR_ZOOM_STEP))

const handleAction7 = () => (changeZoom(EDITOR_ZOOM_STEP))

const handleAction8 = (captured1: any) => {
                      if (locked) return
                      openPalette(captured1.paletteIndex)
                    }

const handleAction9 = () => {
          showPalette.value = false
          replaceFromPaletteIndex.value = -1
        }

const handleAction10 = (e: any) => (e.stopPropagation())

const handleAction11 = () => {
                  showPalette.value = false
                  replaceFromPaletteIndex.value = -1
                }

const handleAction12 = (captured1: any) => (onPaletteColorTap(captured1.index))
</script>

<style lang="scss" src="./pindou.scss"></style>
