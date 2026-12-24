<template>
<view class="shell sky-page sky-page--planet">
<NavigationBar title="九宫格切图" scene="planet" />
<scroll-view class="page-scroll" :scroll-y="true" :enhanced="true" :show-scrollbar="false">
<view class="page">
<ToolIntroCard title="一张图切成 9 张朋友圈方图" description="在手机上生成九宫格，可按顺序保存。">
</ToolIntroCard>
<view class="card">
<view class="card__head">
<text class="card__title">选择图片</text>
<text class="card__subtitle">输出 JPG</text>
</view>
<template v-if="originalPath">
<view :class="`preview-row ${generating ? 'is-disabled' : ''}`">
<image class="preview-thumb" :src="originalPath" mode="aspectFill">
</image>
<view class="preview-meta">
<text class="preview-title">原图已就绪</text>
<text class="preview-desc">{{ originalSize }}/ {{ originalDimensions }}</text>
</view>
<view class="change-btn" @tap="onChooseImage">更换</view>
<text class="design-example gold-tag" @tap="onChooseImage(true)">使用示例</text>
</view>
</template>
<template v-else>
<view class="uploader" @tap="onChooseImage">
<view class="upload-icon">＋</view>
<view>
<text class="upload-title">选择一张图片</text>
<text class="upload-desc">仅支持 JPG、JPEG、PNG</text>
</view>
</view>
</template>
</view>
<view class="card">
<view class="card__head">
<text class="card__title">裁切预览</text>
<text class="card__subtitle">3 × 3</text>
</view>
<template v-if="originalPath">
<view class="chip-row">
<template v-for="(item, index1) in cropOptions" :key="index1">
<view :class="`option ${cropMode === item.value ? 'is-active' : ''} ${ generating ? 'is-disabled' : '' }`" @tap="handleAction1(item)">
<text class="option__title">{{ item.label }}</text>
<text class="option__desc">{{ item.desc }}</text>
</view>
</template>
</view>
<view class="preview-box">
<image class="crop-preview-image" :src="originalPath" :style="cropPreviewStyle" mode="scaleToFill">
</image>
<view class="grid-line vertical line-1">
</view>
<view class="grid-line vertical line-2">
</view>
<view class="grid-line horizontal line-1">
</view>
<view class="grid-line horizontal line-2">
</view>
</view>
<text class="hint">{{ cropMetaText }}</text>
<view :class="`primary-btn ${generating ? 'is-disabled' : ''}`" @tap="onGenerate">{{ generating ? '切图中…' : tiles.length ? '重新切图' : '生成九宫格' }}</view>
</template>
<template v-else>
<text class="result-empty">选择图片后可预览裁切区域。</text>
</template>
</view>
<view class="card">
<view class="card__head">
<text class="card__title">切图结果</text>
<text class="card__subtitle">{{ tiles.length ? generatedTileSize : '待生成' }}</text>
</view>
<template v-if="tiles.length">
<view class="tile-grid">
<template v-for="(tile, index2) in tiles" :key="index2">
<view class="tile-item" @tap="handleAction2(tile)">
<image class="tile-image" :src="tile.path" mode="aspectFill">
</image>
<text class="tile-label">{{ tile.label }}</text>
</view>
</template>
</view>
</template>
<template v-else>
<text class="result-empty">生成后按 1-9 顺序显示九张方图。</text>
</template>
<MediaResultActions :available="Boolean(tiles.length)" :busy="saving" :title="tiles.length ? saving ? `保存中 ${saveProgressText}` : '9 张切图已生成' : isWeb ? '生成后可以下载' : '生成后可以保存到相册'" :desc="isWeb ? '一次下载 9 张切图（ZIP）' : '可按 1-9 顺序一次保存到相册'" @save="onSaveAll">
</MediaResultActions>
</view>
<canvas type="2d" id="splitCanvas" canvas-id="splitCanvas" class="hidden-canvas">
</canvas>
</view>
</scroll-view>
</view>
</template>

<script setup lang="ts">
import { friendShareImage, timelineShareImage } from '@/utils/share'
import { computed, shallowRef } from 'vue'

import { onShareAppMessage, onShareTimeline } from '@dcloudio/uni-app'


import NavigationBar from '@/components/NavigationBar/index.vue'

import MediaResultActions from '@/packages/tools/components/MediaResultActions/index.vue'

import ToolIntroCard from '@/packages/tools/components/ToolIntroCard/index.vue'

import {
  exportCanvasToTempFile,
  formatFileSize,
  getCanvasNode,
  getFileSize,
  loadCanvasImage,
} from '@/utils/canvas'

import { chooseImages } from '@/utils/image-picker'

import { ensureAlbumPermission, isSaveCancel, saveImageToAlbum } from '@/utils/image-save'
import { isWeb } from '@/utils/web-files'
// #ifdef H5
import { zipSync } from 'fflate'
import { downloadWebFile, readWebBlob, releaseWebUrl } from '@/utils/web-files'
// #endif

import { getSquareCrop, type CropMode } from './nine-grid.logic'

const MAX_EXPORT_SIZE = 3072

type ImageInfo = { width: number; height: number; size: number }

type CropOption = { label: string; value: string; desc: string }

type Tile = { id: string; index: number; path: string; label: string }

const createCropOptions = (imageInfo: ImageInfo | null): CropOption[] => {
  if (!imageInfo) return []
  const { width, height } = imageInfo
  if (width === height) return [{ label: '原图', value: 'center', desc: '已是正方形' }]
  if (height > width) {
    return [
      { label: '顶部', value: 'top', desc: '保留上半部分' },
      { label: '居中', value: 'center', desc: '推荐' },
      { label: '底部', value: 'bottom', desc: '保留下半部分' },
    ]
  }
  return [
    { label: '左侧', value: 'left', desc: '保留左半部分' },
    { label: '居中', value: 'center', desc: '推荐' },
    { label: '右侧', value: 'right', desc: '保留右半部分' },
  ]
}

const getCropRect = (imageInfo: ImageInfo | null, cropMode: string) => {
  if (!imageInfo) return { x: 0, y: 0, size: 0 }
  return getSquareCrop(imageInfo.width, imageInfo.height, cropMode as CropMode)
}

const getPreviewStyle = (imageInfo: ImageInfo | null, cropMode: string) => {
  if (!imageInfo) return ''
  const { width, height } = imageInfo
  const cropRect = getCropRect(imageInfo, cropMode)
  const imageWidthPercent = (width / cropRect.size) * 100
  const imageHeightPercent = (height / cropRect.size) * 100
  const leftPercent = (-cropRect.x / cropRect.size) * 100
  const topPercent = (-cropRect.y / cropRect.size) * 100
  return [
    `width:${imageWidthPercent.toFixed(3)}%`,
    `height:${imageHeightPercent.toFixed(3)}%`,
    `left:${leftPercent.toFixed(3)}%`,
    `top:${topPercent.toFixed(3)}%`,
  ].join(';')
}

const getCropMetaText = (imageInfo: ImageInfo | null, cropOptions: CropOption[], cropMode: string) => {
  if (!imageInfo) return ''
  const cropRect = getCropRect(imageInfo, cropMode)
  const option = cropOptions.find((item) => item.value === cropMode)
  const label = option ? option.label : '居中'
  if (imageInfo.width === imageInfo.height) {
    return `原图 ${imageInfo.width} × ${imageInfo.height}，将直接切成 9 张方图`
  }
  return `${label}裁切 ${cropRect.size} × ${cropRect.size}，按 1-9 顺序输出`
}

const cropMode = shallowRef('center')
const originalPath = shallowRef('')
const originalSize = shallowRef('--')
const originalDimensions = shallowRef('--')
const generatedTileSize = shallowRef('--')
const imageInfo = shallowRef<ImageInfo | null>(null)
const tiles = shallowRef<Tile[]>([])
const generating = shallowRef(false)
const saving = shallowRef(false)
const saveProgressText = shallowRef('')
const cropOptions = computed(() => createCropOptions(imageInfo.value))

const cropPreviewStyle = computed(() => getPreviewStyle(imageInfo.value, cropMode.value))

const cropMetaText = computed(() => getCropMetaText(imageInfo.value, cropOptions.value, cropMode.value))

const loadImage = async (filePath: string, knownSize?: number, knownWidth?: number, knownHeight?: number) => {
    try {
      let width = knownWidth || 0
      let height = knownHeight || 0
      if (!width || !height) {
        const info = await uni.getImageInfo({ src: filePath })
        width = info.width
        height = info.height
      }
      const size = knownSize || 0
      const nextInfo = { width, height, size }
      const options = createCropOptions(nextInfo)
      const nextMode = options[1] ? options[1].value : options[0].value
      originalPath.value = filePath
      originalSize.value = formatFileSize(size)
      originalDimensions.value = `${width} × ${height}`
      imageInfo.value = nextInfo
      cropMode.value = nextMode
      generatedTileSize.value = '--'
      tiles.value = []
    } catch {
      uni.showToast({ title: '本地切图仅支持 JPG、PNG 图片', icon: 'none' })
    }
  }

const onChooseImage = async (sample: unknown = false) => {
    if (generating.value || saving.value) return
    const files = await chooseImages({ sample: sample === true })
    const file = files[0]
    if (!file?.tempFilePath) return
    await loadImage(file.tempFilePath, file.size, file.width, file.height)
  }

const onGenerate = async () => {
    if (!originalPath.value || !imageInfo.value) {
      uni.showToast({ title: '请先选择图片', icon: 'none' })
      return
    }
    if (generating.value) return
    generating.value = true

    try {
      const cropRect = getCropRect(imageInfo.value, cropMode.value)
      const tileSize = Math.max(300, Math.floor(Math.min(cropRect.size, MAX_EXPORT_SIZE) / 3))
      const { canvas, ctx } = await getCanvasNode('#splitCanvas')
      const image = await loadCanvasImage(canvas, originalPath.value)
      const nextTiles: Tile[] = []

      for (let index = 0; index < 9; index += 1) {
        const row = Math.floor(index / 3)
        const column = index % 3
        const sourceTileSize = cropRect.size / 3
        const sourceX = cropRect.x + column * sourceTileSize
        const sourceY = cropRect.y + row * sourceTileSize

        canvas.width = tileSize
        canvas.height = tileSize
        ctx.clearRect(0, 0, tileSize, tileSize)
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, tileSize, tileSize)
        ctx.drawImage(
          image as any,
          sourceX,
          sourceY,
          sourceTileSize,
          sourceTileSize,
          0,
          0,
          tileSize,
          tileSize,
        )

        const path = await exportCanvasToTempFile(canvas, {
          width: tileSize,
          height: tileSize,
          fileType: 'jpg',
          quality: 0.92,
        })
        nextTiles.push({
          id: `tile_${index + 1}`,
          index: index + 1,
          path,
          label: `${index + 1}`,
        })
      }

      tiles.value = nextTiles
      generatedTileSize.value = `${tileSize} × ${tileSize}`
    } catch {
      uni.showToast({ title: '切图失败', icon: 'none' })
    } finally {
      generating.value = false
    }
  }

const onPreviewTile = (path: string) => {
    const urls = tiles.value.map((item) => item.path)
    if (!path || !urls.length) return
    uni.previewImage({ current: path, urls })
  }

const onSaveAll = async () => {
    if (!tiles.value.length) {
      uni.showToast({ title: '请先生成切图', icon: 'none' })
      return
    }
    if (saving.value) return

    saving.value = true
    saveProgressText.value = `1/${tiles.value.length}`

    try {
      // #ifdef H5
      if (isWeb) {
        const files = await Promise.all(tiles.value.map(async (tile, index) => {
          const blob = await readWebBlob(tile.path)
          return [`${index + 1}.${blob.type === 'image/png' ? 'png' : 'jpg'}`, new Uint8Array(await blob.arrayBuffer())] as const
        }))
        const archive = zipSync(Object.fromEntries(files), { level: 0 })
        const path = URL.createObjectURL(new Blob([archive], { type: 'application/zip' }))
        try { await downloadWebFile(path, '九宫格切图.zip') }
        finally { setTimeout(() => releaseWebUrl(path), 60_000) }
        uni.showToast({ title: '已开始下载', icon: 'success' })
        return
      }
      // #endif
      await ensureAlbumPermission('打开权限后，就能把 9 张切图一次保存到相册。')
      for (let index = 0; index < tiles.value.length; index += 1) {
        saveProgressText.value = `${index + 1}/${tiles.value.length}`
        try {
          await saveImageToAlbum({
            filePath: tiles.value[index].path,
            permissionText: '打开权限后，就能把 9 张切图一次保存到相册。',
          })
        } catch (error: any) {
          throw { error, index, handled: error?.handled }
        }
      }
      uni.showToast({ title: '9 张已保存到相册', icon: 'success' })
    } catch (payload: any) {
      if (payload?.handled) return
      const error = payload?.error || payload
      const failedIndex = typeof payload?.index === 'number' ? payload.index + 1 : 0
      if (isSaveCancel(error)) return
      uni.showToast({
        title: error?.userMessage || (failedIndex ? `第 ${failedIndex} 张保存失败` : '保存失败'),
        icon: 'none',
      })
    } finally {
      saving.value = false
      saveProgressText.value = ''
    }
  }

onShareAppMessage(() => ({
    imageUrl: friendShareImage(),
    title: '把一张图切成朋友圈九宫格，发图更方便',
    path: '/packages/tools/nine-grid/nine-grid',
  }))

onShareTimeline(() => ({
    imageUrl: timelineShareImage(),
    title: '九宫格切图工具：一键生成朋友圈 9 张图',
  }))

const handleAction1 = (captured1: any) => {
                        if (generating.value) return
                        cropMode.value = captured1.value
                        tiles.value = []
                        generatedTileSize.value = '--'
                      }

const handleAction2 = (captured1: any) => (onPreviewTile(captured1.path))
</script>

<style lang="scss" src="./nine-grid.scss"></style>
