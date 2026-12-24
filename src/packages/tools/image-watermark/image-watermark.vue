<template>
<view class="shell sky-page sky-page--planet">
<NavigationBar title="图片加水印" scene="planet" />
<scroll-view class="page-scroll" :scroll-y="true" :enhanced="true" :show-scrollbar="false">
<view class="page">
<ToolIntroCard title="给证件照加用途水印" description="办理银行卡、入园登记、租房登记等场景，在手机上为图片加水印。">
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
<text class="upload-title">选择一张证件或材料图片</text>
<text class="upload-desc">仅支持 JPG、JPEG、PNG</text>
</view>
</view>
</template>
</view>
<view class="card">
<view class="card__head">
<text class="card__title">水印文字</text>
<text class="card__subtitle">斜向重复覆盖</text>
</view>
<textarea class="field-textarea" :value="watermarkText" :maxlength="48" :auto-height="true" placeholder="请输入水印文字，最多 3 行" @input="handleAction1($event)">
</textarea>
<text class="hint">例如「仅用于办理银行卡」「他用无效」</text>
<view class="block">
<text class="setting-label">透明度</text>
<view class="chip-row">
<template v-for="(item, index1) in opacityOptions" :key="index1">
<view :class="`chip ${opacityId === item.id ? 'is-active' : ''} ${ processing ? 'is-disabled' : '' }`" @tap="handleAction2(item)">
<text class="chip__title">{{ item.title }}</text>
</view>
</template>
</view>
</view>
<view :class="`primary-btn ${processing ? 'is-disabled' : ''}`" @tap="onGenerate">{{ processing ? '生成中…' : '生成水印图' }}</view>
</view>
<view class="card">
<view class="card__head">
<text class="card__title">生成结果</text>
<text class="card__subtitle">{{ outputPath ? '已生成' : '待生成' }}</text>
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
<image class="result-preview" :src="outputPath" mode="aspectFit" @tap="handleAction3()">
</image>
</template>
<template v-else>
<text class="result-empty">填写水印并生成后，这里显示预览。</text>
</template>
<MediaResultActions :available="Boolean(outputPath)" :busy="saving" :title="outputPath ? '水印图片已生成' : '生成后可' + mediaSaveLabel" desc="水印图片在本地生成" @save="onSave">
</MediaResultActions>
</view>
<canvas type="2d" id="watermarkCanvas" canvas-id="watermarkCanvas" class="hidden-canvas">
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
  exportCanvasToTempFileWithinSize,
  formatFileSize,
  getCanvasNode,
  getFileSize,
  loadCanvasImage,
} from '@/utils/canvas'

import { chooseImages } from '@/utils/image-picker'

import { isSaveCancel, saveImageToAlbum } from '@/utils/image-save'

import { normalizeWatermarkText } from './image-watermark.logic'

const opacityOptions = [
  { id: 'light', title: '浅', value: 0.12 },
  { id: 'medium', title: '中', value: 0.18 },
  { id: 'strong', title: '深', value: 0.26 },
]

type ImageInfo = { width: number; height: number; size: number }

const opacityId = shallowRef('medium')
const watermarkText = shallowRef('')
const originalPath = shallowRef('')
const outputPath = shallowRef('')
const originalSize = shallowRef('--')
const outputSize = shallowRef('--')
const originalDimensions = shallowRef('--')
const outputDimensions = shallowRef('--')
const imageInfo = shallowRef<ImageInfo | null>(null)
const processing = shallowRef(false)
const saving = shallowRef(false)
const loadImage = async (filePath: string, knownSize?: number) => {
    try {
      const info = await uni.getImageInfo({ src: filePath })
      const size = await getFileSize(filePath, knownSize)
      if (size > MAX_LOCAL_IMAGE_BYTES) throw new Error('单张图片不能超过 12 MB')
      originalPath.value = filePath
      outputPath.value = ''
      originalSize.value = formatFileSize(size)
      outputSize.value = '--'
      originalDimensions.value = `${info.width} × ${info.height}`
      outputDimensions.value = '--'
      imageInfo.value = { width: info.width, height: info.height, size }
    } catch (error: any) {
      const message = /12 MB/.test(error?.message || '') ? error.message : '仅支持 JPG、JPEG、PNG 图片'
      uni.showToast({ title: message, icon: 'none' })
    }
  }

const onChooseImage = async (sample: unknown = false) => {
    if (processing.value || saving.value) return
    const files = await chooseImages({ sample: sample === true })
    const file = files[0]
    if (!file?.tempFilePath) return
    await loadImage(file.tempFilePath, file.size)
  }

const getTargetSize = (info: ImageInfo) => {
    return { width: info.width, height: info.height }
  }

const drawRepeatedWatermark = (
    ctx: CanvasRenderingContext2D,
    target: { width: number; height: number },
    lines: string[],
    opacity: number,
  ) => {
    const fontSize = Math.max(24, Math.round(Math.min(target.width, target.height) * 0.045))
    const lineHeight = Math.round(fontSize * 1.35)
    const blockHeight = lineHeight * lines.length
    const stepX = Math.max(260, Math.round(target.width * 0.42))
    const stepY = Math.max(190, Math.round(target.height * 0.24))

    ctx.save()
    ctx.globalAlpha = opacity
    ctx.fillStyle = '#1f2d35'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = `500 ${fontSize}px sans-serif`
    ctx.rotate(-Math.PI / 6)

    const diagonal = Math.ceil(Math.sqrt(target.width * target.width + target.height * target.height))

    for (let x = -diagonal; x <= diagonal * 1.4; x += stepX) {
      for (let y = -diagonal; y <= diagonal * 1.4; y += stepY) {
        lines.forEach((line, index) => {
          ctx.fillText(line, x, y + index * lineHeight - blockHeight / 2)
        })
      }
    }

    ctx.restore()
  }

const onGenerate = async () => {
    if (!originalPath.value || !imageInfo.value) {
      uni.showToast({ title: '请先选择图片', icon: 'none' })
      return
    }

    const lines = normalizeWatermarkText(watermarkText.value)
    if (!lines.length) {
      uni.showToast({ title: '请填写水印文字', icon: 'none' })
      return
    }

    if (processing.value) return
    processing.value = true

    try {
      const { canvas, ctx } = await getCanvasNode('#watermarkCanvas')
      const image = await loadCanvasImage(canvas, originalPath.value)
      const target = getTargetSize(imageInfo.value)
      const opacity =
        opacityOptions.find((item) => item.id === opacityId.value)?.value || opacityOptions[1].value

      canvas.width = target.width
      canvas.height = target.height
      ctx.clearRect(0, 0, target.width, target.height)
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, target.width, target.height)
      ctx.drawImage(
        image as any,
        0,
        0,
        imageInfo.value.width,
        imageInfo.value.height,
        0,
        0,
        target.width,
        target.height,
      )
      drawRepeatedWatermark(ctx, target, lines, opacity)

      const output = await exportCanvasToTempFileWithinSize(canvas, {
        width: target.width,
        height: target.height,
        fileType: 'jpg',
        quality: 0.96,
      })
      outputPath.value = output.path
      outputSize.value = formatFileSize(output.size)
      outputDimensions.value = `${target.width} × ${target.height}`
    } catch (error: any) {
      uni.showToast({ title: error?.message || '生成失败', icon: 'none' })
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
        permissionText: '打开权限后就能保存加水印后的图片。',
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
    title: '证件照和材料图加用途水印，降低被挪用风险',
    path: '/packages/tools/image-watermark/image-watermark',
  }))

onShareTimeline(() => ({
    imageUrl: timelineShareImage(),
    title: '图片加水印工具：给证件和材料图标注用途',
  }))

const handleAction1 = (e: any) => {
                watermarkText.value = e.detail.value
                outputPath.value = ''
              }

const handleAction2 = (captured1: any) => {
                      if (processing.value) return
                      opacityId.value = captured1.id
                      outputPath.value = ''
                    }

const handleAction3 = () => (uni.previewImage({ current: outputPath.value, urls: [outputPath.value] }))
</script>

<style lang="scss" src="./image-watermark.scss"></style>
