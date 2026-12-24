<template>
<view class="shell sky-page sky-page--planet">
<NavigationBar title="图片改尺寸" scene="planet" />
<scroll-view class="page-scroll" :scroll-y="true" :enhanced="true" :show-scrollbar="false">
<view class="page">
<ToolIntroCard title="裁成指定尺寸" description="报名照、头像、上传材料图，本地处理后保存。">
</ToolIntroCard>
<view class="card">
<view class="card__head">
<text class="card__title">选择图片</text>
<text class="card__subtitle">本地处理</text>
</view>
<template v-if="originalPath">
<view :class="`preview-row ${processing ? 'is-disabled' : ''}`">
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
<text class="card__title">输出尺寸</text>
<text class="card__subtitle">{{ targetText }}</text>
</view>
<view class="chip-row">
<template v-for="(item, index1) in sizeTemplates" :key="index1">
<view :class="`option ${activeTemplateId === item.id ? 'is-active' : ''} ${ processing ? 'is-disabled' : '' }`" @tap="handleAction1(item)">
<text class="option__title">{{ item.title }}</text>
<text class="option__desc">{{ item.desc }}</text>
</view>
</template>
</view>
<template v-if="activeTemplateId === 'custom'">
<view class="custom-size-row">
<view class="custom-field">
<text class="setting-label">宽度</text>
<input class="field-input" type="number" :value="customWidth" @input="handleAction2($event)">
</input>
</view>
<view class="custom-field">
<text class="setting-label">高度</text>
<input class="field-input" type="number" :value="customHeight" @input="handleAction3($event)">
</input>
</view>
</view>
</template>
<view class="block">
<text class="setting-label">适配方式</text>
<view class="chip-row">
<template v-for="(item, index2) in fitModes" :key="index2">
<view :class="`option ${fitMode === item.id ? 'is-active' : ''} ${ processing ? 'is-disabled' : '' }`" @tap="handleAction4(item)">
<text class="option__title">{{ item.title }}</text>
<text class="option__desc">{{ item.desc }}</text>
</view>
</template>
</view>
</view>
<view class="block">
<text class="setting-label">导出格式</text>
<view class="chip-row">
<template v-for="(item, index3) in exportFormats" :key="index3">
<view :class="`option ${exportFormat === item.id ? 'is-active' : ''} ${ processing ? 'is-disabled' : '' }`" @tap="handleAction5(item)">
<text class="option__title">{{ item.title }}</text>
<text class="option__desc">{{ item.desc }}</text>
</view>
</template>
</view>
</view>
<view :class="`primary-btn ${processing ? 'is-disabled' : ''}`" @tap="onProcess">{{ processing ? '处理中…' : '生成图片' }}</view>
</view>
<view class="card">
<view class="card__head">
<text class="card__title">处理结果</text>
<text class="card__subtitle">{{ outputPath ? qualityText : '待生成' }}</text>
</view>
<view class="compare-grid">
<view class="compare-item">
<text class="compare-label">原图</text>
<text class="compare-value">{{ originalSize }}</text>
<text class="compare-sub">{{ originalDimensions }}</text>
</view>
<view class="compare-item">
<text class="compare-label">输出</text>
<text class="compare-value">{{ outputSize }}</text>
<text class="compare-sub">{{ outputDimensions }}</text>
</view>
</view>
<template v-if="outputPath">
<image class="result-preview" :src="outputPath" mode="aspectFit" @tap="handleAction6()">
</image>
</template>
<template v-else>
<text class="result-empty">选择图片并生成后，这里显示预览。</text>
</template>
<MediaResultActions :available="Boolean(outputPath)" :busy="saving" :title="outputPath ? '尺寸图片已生成' : '生成后可' + mediaSaveLabel" desc="尺寸图片在本地生成" @save="onSave">
</MediaResultActions>
</view>
<canvas type="2d" id="resizeCanvas" canvas-id="resizeCanvas" class="hidden-canvas">
</canvas>
</view>
</scroll-view>
</view>
</template>

<script setup lang="ts">
import { mediaSavedMessage, mediaSaveLabel } from '@/utils/image-save'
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

import { isSaveCancel, saveImageToAlbum } from '@/utils/image-save'

import { createResizePlan, normalizeResizeSize } from './image-resize.logic'

const MAX_EXPORT_SIDE = 4096

const DEFAULT_CUSTOM = { width: '800', height: '800' }

const sizeTemplates = [
  { id: 'one-inch', title: '一寸照', desc: '295 × 413', width: 295, height: 413 },
  { id: 'two-inch', title: '二寸照', desc: '413 × 579', width: 413, height: 579 },
  { id: 'registration', title: '报名照', desc: '480 × 640', width: 480, height: 640 },
  { id: 'avatar300', title: '头像', desc: '300 × 300', width: 300, height: 300 },
  { id: 'square1080', title: '方图', desc: '1080 × 1080', width: 1080, height: 1080 },
  { id: 'custom', title: '自定义', desc: '手动输入', width: 800, height: 800 },
]

const fitModes = [
  { id: 'cover', title: '居中裁切', desc: '填满尺寸' },
  { id: 'contain', title: '留白适配', desc: '不裁内容' },
  { id: 'stretch', title: '拉伸填充', desc: '强制变形' },
] as const

const exportFormats = [
  { id: 'jpg', title: 'JPG 高清', desc: '体积更稳' },
  { id: 'png', title: 'PNG 无损', desc: '可能更大' },
] as const

type ImageInfo = { width: number; height: number; size: number }

function getCustomSize(width: string, height: string) {
  return normalizeResizeSize(Number(width) || Number(DEFAULT_CUSTOM.width), Number(height) || Number(DEFAULT_CUSTOM.height))
}

const activeTemplateId = shallowRef('one-inch')
const fitMode = shallowRef<(typeof fitModes)[number]['id']>('cover')
const exportFormat = shallowRef<(typeof exportFormats)[number]['id']>('jpg')
const customWidth = shallowRef(DEFAULT_CUSTOM.width)
const customHeight = shallowRef(DEFAULT_CUSTOM.height)
const targetWidth = shallowRef(295)
const targetHeight = shallowRef(413)
const originalPath = shallowRef('')
const outputPath = shallowRef('')
const originalSize = shallowRef('--')
const outputSize = shallowRef('--')
const originalDimensions = shallowRef('--')
const outputDimensions = shallowRef('--')
const qualityText = shallowRef('--')
const imageInfo = shallowRef<ImageInfo | null>(null)
const processing = shallowRef(false)
const saving = shallowRef(false)
const targetText = computed(() => `${targetWidth.value} × ${targetHeight.value} px`)

const loadImage = async (filePath: string, knownSize?: number) => {
    try {
      const info = await uni.getImageInfo({ src: filePath })
      const size = await getFileSize(filePath, knownSize)
      originalPath.value = filePath
      outputPath.value = ''
      originalSize.value = formatFileSize(size)
      outputSize.value = '--'
      originalDimensions.value = `${info.width} × ${info.height}`
      outputDimensions.value = '--'
      qualityText.value = '--'
      imageInfo.value = { width: info.width, height: info.height, size }
    } catch {
      uni.showToast({ title: '仅支持 JPG、JPEG、PNG 图片', icon: 'none' })
    }
  }

const onChooseImage = async (sample: unknown = false) => {
    if (processing.value || saving.value) return
    const files = await chooseImages({ sample: sample === true })
    const file = files[0]
    if (!file?.tempFilePath) return
    await loadImage(file.tempFilePath, file.size)
  }

const applyTemplate = (id: string) => {
    if (processing.value) return
    const template = sizeTemplates.find((item) => item.id === id) || sizeTemplates[0]
    const next =
      id === 'custom'
        ? getCustomSize(customWidth.value, customHeight.value)
        : { width: template.width, height: template.height }
    activeTemplateId.value = id
    targetWidth.value = next.width
    targetHeight.value = next.height
    outputPath.value = ''
    outputSize.value = '--'
    outputDimensions.value = '--'
    qualityText.value = '--'
  }

const setCustomSize = (patch: { customWidth?: string; customHeight?: string }) => {
    const nextWidth = patch.customWidth ?? customWidth.value
    const nextHeight = patch.customHeight ?? customHeight.value
    const size = getCustomSize(nextWidth, nextHeight)
    customWidth.value = nextWidth
    customHeight.value = nextHeight
    activeTemplateId.value = 'custom'
    targetWidth.value = size.width
    targetHeight.value = size.height
    outputPath.value = ''
    outputSize.value = '--'
    outputDimensions.value = '--'
    qualityText.value = '--'
  }

const drawImageToTarget = (
    ctx: CanvasRenderingContext2D,
    image: any,
    target: { width: number; height: number },
    source: ImageInfo,
  ) => {
    ctx.clearRect(0, 0, target.width, target.height)
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, target.width, target.height)

    const plan = createResizePlan(source.width, source.height, target.width, target.height, fitMode.value)
    ctx.drawImage(image, plan.sx, plan.sy, plan.sw, plan.sh, plan.dx, plan.dy, plan.dw, plan.dh)
  }

const onProcess = async () => {
    if (!originalPath.value || !imageInfo.value) {
      uni.showToast({ title: '请先选择图片', icon: 'none' })
      return
    }

    const width = Math.round(Number(targetWidth.value))
    const height = Math.round(Number(targetHeight.value))
    if (
      !Number.isFinite(width) ||
      !Number.isFinite(height) ||
      width < 50 ||
      height < 50 ||
      width > MAX_EXPORT_SIDE ||
      height > MAX_EXPORT_SIDE
    ) {
      uni.showToast({ title: '尺寸范围不太对', icon: 'none' })
      return
    }

    if (processing.value) return
    processing.value = true

    try {
      const { canvas, ctx } = await getCanvasNode('#resizeCanvas')
      const image = await loadCanvasImage(canvas, originalPath.value)
      const target = { width, height }
      canvas.width = width
      canvas.height = height
      drawImageToTarget(ctx, image, target, imageInfo.value)

      const fileType = exportFormat.value === 'png' ? 'png' : 'jpg'
      const path = await exportCanvasToTempFile(canvas, {
        width,
        height,
        fileType,
        quality: 1,
      })
      const size = await getFileSize(path)
      outputPath.value = path
      outputSize.value = formatFileSize(size)
      outputDimensions.value = `${width} × ${height}`
      qualityText.value = fileType === 'png' ? 'PNG 无损' : 'JPG 高清'
    } catch {
      uni.showToast({ title: '处理失败', icon: 'none' })
    } finally {
      processing.value = false
    }
  }

const onSave = async () => {
    if (!outputPath.value) {
      uni.showToast({ title: '请先生成图片', icon: 'none' })
      return
    }
    if (saving.value) return
    saving.value = true
    try {
      await saveImageToAlbum({
        filePath: outputPath.value,
        permissionText: '打开权限后就能保存调整后的图片。',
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
    title: '报名照、头像、材料图，快速调整成指定尺寸',
    path: '/packages/tools/image-resize/image-resize',
  }))

onShareTimeline(() => ({
    imageUrl: timelineShareImage(),
    title: '图片改尺寸工具：裁成指定像素和格式',
  }))

const handleAction1 = (captured1: any) => (applyTemplate(captured1.id))

const handleAction2 = (e: any) => (setCustomSize({ customWidth: e.detail.value }))

const handleAction3 = (e: any) => (setCustomSize({ customHeight: e.detail.value }))

const handleAction4 = (captured1: any) => {
                      if (processing.value) return
                      fitMode.value = captured1.id
                      outputPath.value = ''
                    }

const handleAction5 = (captured1: any) => {
                      if (processing.value) return
                      exportFormat.value = captured1.id
                      outputPath.value = ''
                    }

const handleAction6 = () => (uni.previewImage({ current: outputPath.value, urls: [outputPath.value] }))
</script>

<style lang="scss" src="./image-resize.scss"></style>
