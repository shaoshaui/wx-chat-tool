<template>
<view class="shell sky-page sky-page--planet">
<NavigationBar title="二维码生成" scene="planet" />
<scroll-view class="page-scroll" :scroll-y="true" :enhanced="true" :show-scrollbar="false">
<view class="page">
<ToolIntroCard title="把文字变成二维码" description="支持文本、链接和带 logo 的分享码。">
</ToolIntroCard>
<view class="card">
<view class="card__head">
<text class="card__title">内容</text>
<text class="card__subtitle">{{ inputValue.length }}字</text>
</view>
<view class="gold-field"><text>内容类型</text><picker :range="contentModes" :value="contentMode" @change="changeContent"><text>{{ contentModes[contentMode] }} ›</text></picker></view>
<view class="gold-field"><text>尺寸（px）</text><input :value="sizeInput" type="number" @input="changeSize" /></view>
<textarea class="field-textarea" :value="inputValue" :maxlength="500" placeholder="粘贴文字或链接，马上变成二维码" :show-confirm-bar="false" @input="handleAction1($event)">
</textarea>
</view>
<view class="card">
<view class="card__head">
<text class="card__title">中间 logo</text>
<text class="card__subtitle">可选</text>
</view>
<template v-if="logoPath">
<view class="preview-row">
<image class="preview-thumb" :src="logoPath" mode="aspectFill">
</image>
<view class="preview-meta">
<text class="preview-title">已添加 logo</text>
<text class="preview-desc">生成时会嵌入二维码中心</text>
</view>
<view class="change-btn" @tap="handleAction2()">移除</view>
</view>
</template>
<template v-else>
<view class="uploader" @tap="onChooseLogo">
<view class="upload-icon">＋</view>
<view>
<text class="upload-title">上传图片</text>
<text class="upload-desc">仅支持 JPG、JPEG、PNG 方形图标</text>
</view>
</view>
</template>
</view>
<view class="card">
<view :class="`primary-btn ${!canGenerate || generating ? 'is-disabled' : ''}`" @tap="onGenerate">{{ generating ? '生成中…' : '生成二维码' }}</view>
</view>
<view class="card">
<view class="card__head">
<text class="card__title">生成结果</text>
<text class="card__subtitle">{{ hasGenerated ? '已生成' : '等待生成' }}</text>
</view>
<view class="preview-frame">
<template v-if="hasGenerated && previewPath">
<image class="qr-preview" :src="previewPath" mode="aspectFit" :style="{ width: `${PREVIEW_SIZE}px`, height: `${PREVIEW_SIZE}px` }">
</image>
</template>
<template v-else>
<text class="result-empty">二维码会出现在这里</text>
</template>
</view>
<template v-if="qrValue">
<text class="hint">内容：{{ qrValue }}</text>
</template>
<MediaResultActions :available="hasGenerated && Boolean(previewPath)" :busy="saving" :title="hasGenerated ? '二维码图片已生成' : '生成后可' + mediaSaveLabel" :desc="hasGenerated ? '建议扫码测试后再保存' : '支持带 logo 的二维码'" @save="onSave">
</MediaResultActions>
</view>
<canvas type="2d" id="qrCanvas" canvas-id="qrCanvas" class="hidden-canvas">
</canvas>
<canvas type="2d" id="posterCanvas" canvas-id="posterCanvas" class="hidden-canvas">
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


import QRCode from 'qrcode'

import NavigationBar from '@/components/NavigationBar/index.vue'

import MediaResultActions from '@/packages/tools/components/MediaResultActions/index.vue'

import ToolIntroCard from '@/packages/tools/components/ToolIntroCard/index.vue'

import {
  CanvasNode,
  exportCanvasToTempFile,
  getCanvasNode,
  loadCanvasImage,
} from '@/utils/canvas'

import { chooseImages } from '@/utils/image-picker'

import { isSaveCancel, saveImageToAlbum } from '@/utils/image-save'

import { ensureTextEncoder, validateQrContent } from './qrcode.logic'

const contentModes = ['链接', '文字']
const contentMode = shallowRef(1)
const sizeInput = shallowRef('320')
function changeContent(event: { detail: { value: string | number } }) {
  contentMode.value = Number(event.detail.value)
  resetQrResult()
}
function changeSize(event: unknown) {
  sizeInput.value = (event as { detail: { value: string } }).detail.value
  resetQrResult()
}
function resetQrResult() {
  hasGenerated.value = false
  previewPath.value = ''
}

const PREVIEW_SIZE = 240


const QUIET_ZONE_MODULES = 4

function drawRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  const right = x + width
  const bottom = y + height
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.lineTo(right - radius, y)
  ctx.quadraticCurveTo(right, y, right, y + radius)
  ctx.lineTo(right, bottom - radius)
  ctx.quadraticCurveTo(right, bottom, right - radius, bottom)
  ctx.lineTo(x + radius, bottom)
  ctx.quadraticCurveTo(x, bottom, x, bottom - radius)
  ctx.lineTo(x, y + radius)
  ctx.quadraticCurveTo(x, y, x + radius, y)
  ctx.closePath()
}

async function drawQrMatrix(
  canvas: CanvasNode,
  ctx: CanvasRenderingContext2D,
  text: string,
  size: number,
  logoPath?: string,
) {
  ensureTextEncoder()
  const qr = QRCode.create(text, { errorCorrectionLevel: 'H' })
  const modules = qr.modules
  const count = modules.size
  const totalModules = count + QUIET_ZONE_MODULES * 2
  const cell = size / totalModules
  const offset = QUIET_ZONE_MODULES * cell

  canvas.width = size
  canvas.height = size
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, size, size)
  ctx.fillStyle = '#142a25'

  for (let row = 0; row < count; row += 1) {
    for (let col = 0; col < count; col += 1) {
      if (modules.get(row, col)) {
        ctx.fillRect(
          offset + col * cell,
          offset + row * cell,
          Math.ceil(cell),
          Math.ceil(cell),
        )
      }
    }
  }

  if (logoPath) {
    const logo = await loadCanvasImage(canvas, logoPath)
    const logoSize = Math.round(size * .15)
    const logoX = (size - logoSize) / 2
    const logoY = (size - logoSize) / 2
    const pad = 6
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(logoX - pad, logoY - pad, logoSize + pad * 2, logoSize + pad * 2)
    ctx.drawImage(logo as any, logoX, logoY, logoSize, logoSize)
  }
}

const inputValue = shallowRef('')
const qrValue = shallowRef('')
const logoPath = shallowRef('')
const previewPath = shallowRef('')
const hasGenerated = shallowRef(false)
const generating = shallowRef(false)
const saving = shallowRef(false)
const canGenerate = computed(() => (inputValue.value.trim().length > 0))

const onChooseLogo = async () => {
    const files = await chooseImages({ sizeType: ['compressed'] })
    const file = files[0]
    if (!file?.tempFilePath) return
    logoPath.value = file.tempFilePath
    if (hasGenerated.value) {
      hasGenerated.value = false
      previewPath.value = ''
    }
  }

const onGenerate = async () => {
    const text = inputValue.value.trim()
    if (!text) {
      uni.showToast({ title: '请先填写内容', icon: 'none' })
      return
    }
    if (contentMode.value === 0 && !/^https?:\/\/[^\s]+$/i.test(text)) {
      uni.showToast({ title: '请输入完整链接', icon: 'none' })
      return
    }
    const size = Number(sizeInput.value)
    if (!Number.isInteger(size) || size < 128 || size > 1024) {
      uni.showToast({ title: '尺寸范围为 128–1024 像素', icon: 'none' })
      return
    }
    if (generating.value) return

    generating.value = true
    try {
      validateQrContent(text, 500)
      const { canvas, ctx } = await getCanvasNode('#qrCanvas')
      await drawQrMatrix(canvas, ctx, text, size, logoPath.value || undefined)
      const path = await exportCanvasToTempFile(canvas, {
        width: size,
        height: size,
        fileType: 'png',
      })
      qrValue.value = text
      previewPath.value = path
      hasGenerated.value = true
    } catch (error) {
      console.error('[qrcode] generate failed', error)
      uni.showToast({ title: '生成失败', icon: 'none' })
    } finally {
      generating.value = false
    }
  }

const composePoster = async (qrPath: string) => {
    const { canvas, ctx } = await getCanvasNode('#posterCanvas')
    const width = 900
    const height = 900
    const qrImage = await loadCanvasImage(canvas, qrPath)

    canvas.width = width
    canvas.height = height
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, width, height)

    drawRoundRect(ctx, 90, 90, 720, 720, 42)
    ctx.strokeStyle = '#dfe3e8'
    ctx.lineWidth = 4
    ctx.stroke()
    ctx.drawImage(qrImage as any, 150, 150, 600, 600)

    return exportCanvasToTempFile(canvas, {
      width,
      height,
      fileType: 'png',
    })
  }

const onSave = async () => {
    if (!hasGenerated.value || !previewPath.value) {
      uni.showToast({ title: '请先生成二维码', icon: 'none' })
      return
    }
    if (saving.value) return
    saving.value = true

    try {
      const posterPath = await composePoster(previewPath.value)
      await saveImageToAlbum({
        filePath: posterPath,
        permissionText: '打开权限后就能保存二维码图片。',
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
    title: '文字或链接快速生成二维码，还能加 logo',
    path: '/packages/tools/qrcode/qrcode',
  }))

onShareTimeline(() => ({
    imageUrl: timelineShareImage(),
    title: '二维码生成工具：文字、链接一键转二维码',
  }))

const handleAction1 = (e: any) => {
                inputValue.value = e.detail.value || ''
                hasGenerated.value = false
                previewPath.value = ''
              }

const handleAction2 = () => {
                    logoPath.value = ''
                    hasGenerated.value = false
                    previewPath.value = ''
                  }
</script>

<style lang="scss" src="./qrcode.scss"></style>
