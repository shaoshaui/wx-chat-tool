<template>
<view class="shell sky-page sky-page--planet">
<NavigationBar title="长图拼接" scene="planet" />
<scroll-view class="page-scroll" :scroll-y="true" :enhanced="true" :show-scrollbar="false">
<view class="page">
<ToolIntroCard title="多张截图合成一张长图" description="适合手动分段截图，选图后直接在本地拼接。">
</ToolIntroCard>
<view class="card">
<view class="card__head">
<view>
<text class="card__title">选择截图</text>
<text class="card__subtitle">{{ images.length }}/ {{ MAX_IMAGE_COUNT }}张</text>
</view>
<template v-if="images.length">
<text class="text-action" @tap="onClearImages">清空</text>
</template>
</view>
<view class="uploader" @tap="onChooseImages">
<view class="upload-icon">＋</view>
<view>
<text class="upload-title">{{ images.length ? '继续添加图片' : '选择多张截图' }}</text>
<text class="upload-desc">仅支持 JPG、JPEG、PNG，最多 9 张</text>
</view>
</view>
<text class="design-example gold-tag" @tap="onChooseImages(true)">使用示例</text>
<template v-if="images.length">
<view class="image-list">
<template v-for="(item, index) in images" :key="index">
<view class="image-item">
<image class="list-thumb" :src="item.path" mode="aspectFill">
</image>
<view class="preview-meta">
<text class="preview-title">第 {{ index + 1 }}张</text>
<text class="preview-desc">{{ item.dimensionText }}/ {{ item.sizeText }}</text>
</view>
<view class="list-actions">
<text :class="`list-action ${index === 0 ? 'is-disabled' : ''}`" @tap="handleAction1(index)">↑</text>
<text :class="`list-action ${index === images.length - 1 ? 'is-disabled' : ''}`" @tap="handleAction2(index)">↓</text>
<text class="list-action danger" @tap="handleAction3(index)">删</text>
</view>
</view>
</template>
</view>
</template>
</view>
<view class="card">
<text class="card__title">处理设置</text>
<view class="gold-field"><text>拼接方向</text><picker :range="directionLabels" :value="direction" :disabled="generating" @change="setDirection"><text>{{ directionLabels[direction] }} ›</text></picker></view>
<view class="gold-field"><text>图片间距（px）</text><input :value="gap" type="number" :disabled="generating" @input="setGap" /></view>
<view :class="`primary-btn ${generating ? 'is-disabled' : ''}`" @tap="onGenerate">{{ generating ? '正在生成…' : outputPath ? '重新生成长图' : '生成长图' }}</view>
</view>
<view class="card">
<view class="card__head">
<text class="card__title">拼接结果</text>
<text class="card__subtitle">{{ resultNote }}</text>
</view>
<view class="compare-grid">
<view class="compare-item">
<text class="compare-label">体积</text>
<text class="compare-value">{{ outputSize }}</text>
</view>
<view class="compare-item">
<text class="compare-label">尺寸</text>
<text class="compare-value dim">{{ outputDimensions }}</text>
</view>
</view>
<template v-if="outputPath">
<image class="result-preview" :src="outputPath" mode="widthFix" @tap="handleAction4()">
</image>
</template>
<template v-else>
<text class="result-empty">至少两张图即可生成长图。</text>
</template>
<MediaResultActions :available="Boolean(outputPath)" :busy="saving" :title="outputPath ? '长图已生成' : '生成后可' + mediaSaveLabel" desc="长图只在本地生成" @save="onSave">
</MediaResultActions>
</view>
<canvas type="2d" id="stitchCanvas" canvas-id="stitchCanvas" class="hidden-canvas">
</canvas>
</view>
</scroll-view>
</view>
</template>

<script setup lang="ts">
import { mediaSavedMessage, mediaSaveLabel } from '@/utils/image-save'
import { friendShareImage, timelineShareImage } from '@/utils/share'
import { shallowRef } from 'vue'

import { onShareAppMessage, onShareTimeline } from '@dcloudio/uni-app'


import NavigationBar from '@/components/NavigationBar/index.vue'

import MediaResultActions from '@/packages/tools/components/MediaResultActions/index.vue'

import ToolIntroCard from '@/packages/tools/components/ToolIntroCard/index.vue'

import {
  MAX_LOCAL_IMAGE_BYTES,
  exportCanvasToTempFile,
  formatFileSize,
  getCanvasNode,
  getFileSize,
  loadCanvasImage,
} from '@/utils/canvas'

import { chooseImages } from '@/utils/image-picker'

import { isSaveCancel, saveImageToAlbum } from '@/utils/image-save'

import { createLongImagePlan } from './long-image.logic'

const MAX_IMAGE_COUNT = 9

const MAX_EXPORT_WIDTH = 1440

const MAX_EXPORT_HEIGHT = 16000

const MIN_EXPORT_WIDTH = 480

type LongImageItem = {
  id: string
  path: string
  width: number
  height: number
  size: number
  sizeText: string
  dimensionText: string
}

const images = shallowRef<LongImageItem[]>([])
const outputPath = shallowRef('')
const outputSize = shallowRef('--')
const outputDimensions = shallowRef('--')
const resultNote = shallowRef('等待生成')
const generating = shallowRef(false)
const saving = shallowRef(false)
const loadImage = async (
  filePath: string,
  knownSize?: number,
  knownWidth?: number,
  knownHeight?: number,
): Promise<LongImageItem> => {
    let width = knownWidth || 0
    let height = knownHeight || 0
    if (!width || !height) {
      const info = await uni.getImageInfo({ src: filePath })
      width = info.width
      height = info.height
    }
    // Some WeChat developer-tool builds return a temporary __usr__ URL but
    // omit the byte size. Do not stat that URL again because it is not a file
    // system path in the render layer.
    const size = knownSize || 0
    if (size > MAX_LOCAL_IMAGE_BYTES) throw new Error('单张图片不能超过 12 MB')
    return {
      id: `${Date.now()}_${Math.random().toString(16).slice(2)}`,
      path: filePath,
      width,
      height,
      size,
      sizeText: formatFileSize(size),
      dimensionText: `${width} x ${height}`,
    }
  }

const onChooseImages = async (sample: unknown = false) => {
    if (generating.value || saving.value) return
    const remainCount = MAX_IMAGE_COUNT - images.value.length
    if (remainCount <= 0) {
      uni.showToast({ title: `最多选择 ${MAX_IMAGE_COUNT} 张`, icon: 'none' })
      return
    }

    const files = await chooseImages({ sample: sample === true, count: Math.min(remainCount, 9) })
    if (!files.length) return
    if (files.some(file => file.size > MAX_LOCAL_IMAGE_BYTES)) {
      uni.showToast({ title: '单张图片不能超过 12 MB', icon: 'none' })
      return
    }

    try {
      const items: LongImageItem[] = []
      for (const file of files) {
        items.push(await loadImage(file.tempFilePath, file.size, file.width, file.height))
      }
      const next = images.value.concat(items)
      images.value = next
      outputPath.value = ''
      outputSize.value = '--'
      outputDimensions.value = '--'
      resultNote.value = next.length >= 2 ? '可生成长图' : '至少需要 2 张图片'
    } catch {
      uni.showToast({ title: '本地拼图仅支持 JPG、PNG 图片', icon: 'none' })
    }
  }

const moveImage = (index: number, offset: number) => {
    if (generating.value) return
    const to = index + offset
    if (index < 0 || to < 0 || index >= images.value.length || to >= images.value.length) return
    const next = images.value.slice()
    const current = next[index]
    next[index] = next[to]
    next[to] = current
    images.value = next
    outputPath.value = ''
  }

const onRemoveImage = (index: number) => {
    if (generating.value) return
    const next = images.value.filter((_, i) => i !== index)
    images.value = next
    outputPath.value = ''
    outputSize.value = '--'
    outputDimensions.value = '--'
    resultNote.value = next.length >= 2 ? '可生成长图' : next.length ? '至少需要 2 张图片' : '等待生成'
  }

const onClearImages = () => {
    if (generating.value || saving.value) return
    images.value = []
    outputPath.value = ''
    outputSize.value = '--'
    outputDimensions.value = '--'
    resultNote.value = '等待生成'
  }

const directionLabels = ['从上到下', '从左到右']
const direction = shallowRef(0)
const gap = shallowRef('0')
function invalidatePreview() {
  outputPath.value = ''
  outputSize.value = '--'
  outputDimensions.value = '--'
  resultNote.value = '等待生成'
}
function setDirection(event: { detail: { value: string | number } }) {
  direction.value = Number(event.detail.value)
  invalidatePreview()
}
function setGap(event: unknown) {
  gap.value = (event as { detail: { value: string } }).detail.value
  invalidatePreview()
}
function createRenderPlan(list: LongImageItem[]) {
  const transpose = direction.value === 1
  const spacing = Math.min(100, Math.max(0, Math.floor(Number(gap.value) || 0)))
  const sizes = list.map(item => transpose ? { width: item.height, height: item.width } : item)
  const base = Math.min(Math.max(sizes[0].width, MIN_EXPORT_WIDTH), MAX_EXPORT_WIDTH)
  const plan = createLongImagePlan(sizes, base, MAX_EXPORT_HEIGHT, MIN_EXPORT_WIDTH, spacing)
  return {
    width: transpose ? plan.height : plan.width,
    height: transpose ? plan.width : plan.height,
    scaled: plan.width < base,
    items: plan.draws.map(draw => ({
      image: list[draw.index],
      x: transpose ? draw.y : draw.x,
      y: transpose ? draw.x : draw.y,
      width: transpose ? draw.height : draw.width,
      height: transpose ? draw.width : draw.height,
    })),
  }
}

const onGenerate = async () => {
    if (images.value.length < 2) {
      uni.showToast({ title: '请至少选择 2 张图片', icon: 'none' })
      return
    }
    if (generating.value) return

    generating.value = true
    resultNote.value = '正在拼接'

    try {
      const plan = createRenderPlan(images.value)
      const { canvas, ctx } = await getCanvasNode('#stitchCanvas')
      canvas.width = plan.width
      canvas.height = plan.height
      ctx.clearRect(0, 0, plan.width, plan.height)
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, plan.width, plan.height)

      for (const item of plan.items) {
        const image = await loadCanvasImage(canvas, item.image.path)
        ctx.drawImage(
          image as any,
          0,
          0,
          item.image.width,
          item.image.height,
          item.x,
          item.y,
          item.width,
          item.height,
        )
      }

      const path = await exportCanvasToTempFile(canvas, {
        width: plan.width,
        height: plan.height,
        fileType: 'jpg',
        quality: 0.92,
      })
      const size = await getFileSize(path)
      outputPath.value = path
      outputSize.value = formatFileSize(size)
      outputDimensions.value = `${plan.width} x ${plan.height}`
      resultNote.value = plan.scaled ? '已自动压缩到可导出尺寸' : '已生成长图'
    } catch (error: any) {
      resultNote.value = '生成失败'
      uni.showToast({ title: error?.userMessage || error?.message || '拼接失败', icon: 'none' })
    } finally {
      generating.value = false
    }
  }

const onSave = async () => {
    if (!outputPath.value) {
      uni.showToast({ title: '请先生成长图', icon: 'none' })
      return
    }
    if (saving.value) return
    saving.value = true
    try {
      await saveImageToAlbum({
        filePath: outputPath.value,
        permissionText: '打开权限后，就能把拼接后的长图保存到相册。',
      })
      uni.showToast({ title: mediaSavedMessage, icon: 'success' })
    } catch (error: any) {
      if (error?.handled || isSaveCancel(error)) return
      uni.showToast({ title: error?.userMessage || '保存失败', icon: 'none' })
    } finally {
      saving.value = false
    }
  }

onShareAppMessage(() => ({
    imageUrl: friendShareImage(),
    title: '把多张截图拼成一张长图，聊天记录和订单截图更好保存',
    path: '/packages/tools/long-image/long-image',
  }))

onShareTimeline(() => ({
    imageUrl: timelineShareImage(),
    title: '长图拼接工具：多张截图合成一张长图',
  }))

const handleAction1 = (captured1: any) => (moveImage(captured1, -1))

const handleAction2 = (captured1: any) => (moveImage(captured1, 1))

const handleAction3 = (captured1: any) => (onRemoveImage(captured1))

const handleAction4 = () => (uni.previewImage({ current: outputPath.value, urls: [outputPath.value] }))
</script>

<style lang="scss" src="./long-image.scss"></style>
