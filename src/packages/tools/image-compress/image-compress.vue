<template>
<view class="shell sky-page">
<NavigationBar title="图片压缩" scene="compress" />
<scroll-view class="page-scroll" :scroll-y="true" :enhanced="true" :show-scrollbar="false">
<view class="page">

<view class="compress-hero">
  <text>本地压缩图片</text>
  <text class="compress-note">减小图片体积，节省空间</text>
</view>
<view class="card compress-source">
<view class="compress-source-heading"><text>选择图片</text><text>JPG / JPEG / PNG</text></view>

<template v-if="image">
<view :class="`preview-row ${busy ? 'is-disabled' : ''}`">
<image class="preview-thumb" :src="image.path" mode="aspectFill" @tap="handleAction1()">
</image>
<view class="preview-meta">
<text class="preview-title">原图已就绪</text>
<text class="preview-desc">{{ formatFileSize(image.size) }}{{ image.width && image.height ? ` / ${image.width} × ${image.height}` : '' }}</text>
</view>
<view class="change-btn" @tap="onPick">更换</view>
</view>
</template>
<template v-else>
<view class="compress-pick" @tap="onPick">
  <text class="compress-pick-add">＋</text>
  <view><text>选择一张图片</text><text>仅支持 JPG、JPEG、PNG</text></view>
</view>
<text class="compress-example" @tap="onPick(true)">使用示例图片</text>
</template>
</view>
<view class="card">
<text class="card__title">压缩设置</text>
<view class="block">
<text class="setting-label">压缩方式</text>
<view class="chip-row">
<view :class="`chip ${displayMode === 'quality' ? 'is-active' : ''}`" @tap="handleAction2()">
<text class="chip__title">按质量</text>
</view>
<view :class="`chip ${params.mode === 'target_size' ? 'is-active' : ''}`" @tap="handleAction3()">
<text class="chip__title">按大小</text>
</view>
<view :class="['chip', { 'is-active': displayMode === 'size' }]" @tap="pickMode('size')"><text class="chip__title">按尺寸</text></view>
</view>
</view>
<template v-if="displayMode === 'quality'">
<view class="block">
<text class="setting-label">质量 {{ params.quality }}%</text>
<slider :value="params.quality" :min="20" :max="95" :step="1" active-color="#1677ff" background-color="#f2f3f5" :block-size="22" :disabled="busy" @change="handleAction4($event)">
</slider>
<text class="compress-tip">推荐使用 70%–80% 质量</text>
</view>
</template>
<template v-else-if="displayMode === 'target_size'">
<view class="block">
<text class="setting-label">目标大小</text>
<view class="chip-row">
<template v-for="(v, index1) in TARGET_PRESETS" :key="index1">
<template v-for="local2 in [v >= 1024 ? '1MB' : `${v}KB`]" :key="0">
<template v-for="local3 in [targetSource === 'preset' && presetKb === v]" :key="0">
<view :class="`chip ${local3 ? 'is-active' : ''}`" @tap="handleAction5(v)">
<text class="chip__title">{{ local2 }}</text>
</view>
</template>
</template>
</template>
</view>
<view class="custom-row">
<input class="field-input custom-input" type="digit" :value="customValue" placeholder="自定义数值" :disabled="busy" @input="handleAction6($event)">
</input>
<view class="unit-row">
<template v-for="(unit, index4) in (['KB', 'MB'])" :key="index4">
<view :class="`chip unit-chip ${customUnit === unit ? 'is-active' : ''}`" @tap="handleAction7(unit)">
<text class="chip__title">{{ unit }}</text>
</view>
</template>
</view>
</view>
</view>
</template>
<view class="block">
<text class="setting-label">输出格式</text>
<view class="chip-row">
<template v-for="(item, index5) in OUTPUT_FORMATS" :key="index5">
<view :class="`chip ${params.output_format === item.value ? 'is-active' : ''}`" @tap="handleAction8(item)">
<text class="chip__title">{{ item.label }}</text>
</view>
</template>
</view>
</view>
<view class="block">
<text class="setting-label">图片尺寸</text>
<view class="chip-row">
<template v-for="([value, label], index6) in ([ ['keep', '保持尺寸'], ['scale', '按比例缩小'], ['custom', '自定义像素'], ])" :key="index6">
<view :class="`chip ${params.size_mode === value ? 'is-active' : ''}`" @tap="handleAction9(value)">
<text class="chip__title">{{ label }}</text>
</view>
</template>
</view>
<template v-if="params.size_mode === 'scale'">
<view class="chip-row sub-setting">
<template v-for="(value, index7) in SCALE_PRESETS" :key="index7">
<view :class="`chip ${params.scale_percent === value ? 'is-active' : ''}`" @tap="handleAction10(value)">
<text class="chip__title">{{ value }}%</text>
</view>
</template>
</view>
</template>
<template v-if="params.size_mode === 'custom'">
<view class="custom-size-block">
<view class="custom-row">
<input class="field-input custom-input" type="number" :value="params.custom_width ? String(params.custom_width) : ''" placeholder="宽度（可留空）" :disabled="busy" @input="handleAction11($event)">
</input>
<text class="size-separator">×</text>
<input class="field-input custom-input" type="number" :value="params.custom_height ? String(params.custom_height) : ''" placeholder="高度（可留空）" :disabled="busy" @input="handleAction12($event)">
</input>
</view>
<view :class="`aspect-toggle ${params.lock_aspect ? 'is-active' : ''}`" @tap="handleAction13()">{{ params.lock_aspect ? '✓ ' : '' }}保持原图比例</view>
<template v-if="sizeInvalid">
<text class="hint">宽度和高度至少填写一个</text>
</template>
</view>
</template>
</view>
<view :class="`primary-btn ${!canCompress ? 'is-disabled' : ''}`" @tap="onCompress">{{ busy ? '压缩中…' : '开始压缩' }}</view>
<template v-if="busy">
<view class="cancel-link" @tap="onCancel">取消</view>
</template>
</view>
<view class="card">
<view class="card__head">
<text class="card__title">压缩结果</text>
<text class="card__subtitle">{{ job?.status === 'success' && job.result ? `节省 ${job.result.ratio_reduced}%` : busy ? `${job?.progress || 0}%` : '待压缩' }}</text>
</view>
<view class="compare-grid">
<view class="compare-item">
<text class="compare-label">原图</text>
<text class="compare-value">{{ image ? formatFileSize(image.size) : '--' }}</text>
<text class="compare-sub">{{ image?.width && image?.height ? `${image.width} × ${image.height}` : '--' }}</text>
</view>
<view class="compare-item">
<text class="compare-label">压缩后</text>
<text class="compare-value">{{ job?.result ? formatBytes(job.result.output.size_bytes) : '--' }}</text>
<text class="compare-sub">{{ job?.result ? `${job.result.output.width} × ${job.result.output.height}` : '--' }}</text>
</view>
</view>
<template v-if="resultPath">
<image class="result-preview" :src="resultPath" mode="aspectFit" @tap="handleAction14()">
</image>
</template>
<template v-else>
<text class="result-empty">选择图片并压缩后，这里会显示对比与预览。</text>
</template>
<template v-if="job?.result?.message">
<text class="hint">{{ job.result.message }}</text>
</template>
<template v-if="job?.status === 'failed'">
<text class="hint">{{ job.error }}</text>
</template>
<template v-if="job?.result">
<text class="hint">耗时 {{ formatDuration(job.result.elapsed_ms) }}</text>
</template>
<MediaResultActions :available="Boolean(resultPath)" :busy="saving" :title="resultPath ? '压缩图已生成' : '生成后可' + mediaSaveLabel" desc="压缩结果在本地生成" @save="onSave">
</MediaResultActions>
</view>
<canvas type="2d" id="compressCanvas" canvas-id="compressCanvas" class="hidden-canvas">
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

import { CompressCancelledError, localCompress } from './localCompress'

import {
  CompressJob,
  CompressParams,
  DEFAULT_PARAMS,
  LocalImage,
  OUTPUT_FORMATS,
  SCALE_PRESETS,
  SizeUnit,
  SUPPORTED_INPUT,
  TARGET_PRESETS,
} from '@/types/compress'

import { formatFileSize } from '@/utils/canvas'

import { formatBytes, formatDuration, guessFormat } from '@/utils/format'

import { chooseImages } from '@/utils/image-picker'

import { isSaveCancel, saveImageToAlbum } from '@/utils/image-save'

function presetToTarget(presetKb: number): { target_size_value: number; target_size_unit: SizeUnit } {
  if (presetKb >= 1024) return { target_size_value: 1, target_size_unit: 'MB' }
  return { target_size_value: presetKb, target_size_unit: 'KB' }
}

function targetToBytes(value: number, unit: SizeUnit): number {
  return unit === 'MB' ? value * 1024 * 1024 : value * 1024
}

async function toLocalImage(path: string, size: number, width?: number, height?: number, originalName?: string): Promise<LocalImage | null> {
  if (size > 50 * 1024 * 1024) {
    uni.showToast({ title: '图片超过 50MB，请选择更小的文件', icon: 'none' })
    return null
  }

  let w = width
  let h = height
  let typeHint = ''
  try {
    const info = await uni.getImageInfo({ src: path })
    w = info.width
    h = info.height
    typeHint = info.type || ''
  } catch {
    // ignore
  }

  const name = originalName || path.split('/').pop() || `image_${Date.now()}.jpg`
  const fromName = (guessFormat(name) || '').toLowerCase().replace(/^jpeg$/, 'jpg')
  const fromType = typeHint.toLowerCase().replace(/^jpeg$/, 'jpg')
  const format = SUPPORTED_INPUT.has(fromName)
    ? fromName
    : SUPPORTED_INPUT.has(fromType)
      ? fromType
      : ''
  if (!format) {
    uni.showToast({ title: '仅支持 JPG、PNG', icon: 'none' })
    return null
  }

  return {
    path,
    size,
    name,
    width: w,
    height: h,
    format: format === 'png' ? 'PNG' : 'JPG',
  }
}

const image = shallowRef<LocalImage | null>(null)
const params = shallowRef<CompressParams>({
    ...DEFAULT_PARAMS,
    mode: 'quality',
    quality: 80,
  })
const targetSource = shallowRef<'preset' | 'custom'>('preset')
const presetKb = shallowRef(200)
const customValue = shallowRef('')
const customUnit = shallowRef<SizeUnit>('KB')
const busy = shallowRef(false)
const saving = shallowRef(false)
const job = shallowRef<CompressJob | null>(null)
const resultPath = shallowRef('')
let cancel = { cancelled: false }

let runIdRef = 0

const resolvedTarget = computed(() => {
    if (targetSource.value === 'preset') return presetToTarget(presetKb.value)
    const n = Number(customValue.value)
    return {
      target_size_value: Number.isFinite(n) ? n : 0,
      target_size_unit: customUnit.value,
    }
  })

const targetBytes = computed(() => targetToBytes(resolvedTarget.value.target_size_value, resolvedTarget.value.target_size_unit))

const targetInvalid = computed(() => (params.value.mode === 'target_size' &&
    (!(resolvedTarget.value.target_size_value > 0) ||
      targetBytes.value < 5 * 1024 ||
      (!!image.value && targetBytes.value >= image.value.size))))

const sizeInvalid = computed(() => (params.value.size_mode === 'custom' &&
    !(Number(params.value.custom_width) > 0 || Number(params.value.custom_height) > 0)))

const canCompress = computed(() => (!!image.value && !busy.value && !targetInvalid.value && !sizeInvalid.value))

const invalidateResult = () => {
    job.value = null
    resultPath.value = ''
  }

const patch = (partial: Partial<CompressParams>) => {
    params.value = ({ ...params.value, ...partial })
    invalidateResult()
  }

const onPick = async (sample: unknown = false) => {
    if (busy.value) return
    const files = await chooseImages({ sample: sample === true })
    const file = files[0]
    if (!file?.tempFilePath) return

    const next = await toLocalImage(file.tempFilePath, file.size, file.width, file.height, file.name)
    if (!next) return
    image.value = next
    job.value = null
    resultPath.value = ''
  }

const onCompress = async () => {
    if (!image.value || !canCompress.value) return

    const runId = runIdRef + 1
    runIdRef = runId
    cancel = { cancelled: false }
    const signal = cancel
    busy.value = true
    resultPath.value = ''
    job.value = {
      status: 'processing',
      progress: 0,
      step_label: '准备中',
      warnings: [],
    }

    try {
      const submitParams: CompressParams = {
        ...params.value,
        ...(params.value.mode === 'target_size' ? resolvedTarget.value : {}),
      }

      const result = await localCompress(image.value, submitParams, {
        signal,
        onProgress: (progress, stepLabel) => {
          if (signal.cancelled || runIdRef !== runId) return
          job.value = {
            status: 'processing',
            progress,
            step_label: stepLabel,
            warnings: [],
          }
        },
      })

      if (runIdRef !== runId) return
      if (signal.cancelled) {
        job.value = { status: 'cancelled', progress: 0, error: '已取消', warnings: [] }
        return
      }

      resultPath.value = result.localPath
      job.value = {
        status: 'success',
        progress: 100,
        step_label: '完成',
        result,
        warnings: result.warnings || [],
      }
      uni.showToast({ title: '压缩完成', icon: 'success' })
    } catch (e: any) {
      if (runIdRef !== runId) return
      if (e instanceof CompressCancelledError || signal.cancelled) {
        job.value = { status: 'cancelled', progress: 0, error: '已取消', warnings: [] }
      } else {
        job.value = {
          status: 'failed',
          progress: 0,
          error: e?.message || '压缩失败，请稍后重试',
          warnings: [],
        }
      }
    } finally {
      if (runIdRef === runId) busy.value = false
    }
  }

const onCancel = () => {
    cancel.cancelled = true
    runIdRef += 1
    busy.value = false
    job.value = { status: 'cancelled', progress: 0, error: '已取消', warnings: [] }
    uni.showToast({ title: '已取消', icon: 'none' })
  }

const onSave = async () => {
    if (!resultPath.value || saving.value) return
    saving.value = true
    try {
      await saveImageToAlbum({
        filePath: resultPath.value,
        permissionText: '打开权限后就能保存压缩后的图片。',
      })
      uni.showToast({ title: mediaSavedMessage, icon: 'success' })
    } catch (error: any) {
      if (error?.handled || isSaveCancel(error)) return
      uni.showToast({ title: error?.userMessage || '保存失败', icon: 'none' })
    } finally {
      saving.value = false
    }
  }

const onPreview = (path: string) => {
    if (!path) return
    uni.previewImage({ current: path, urls: [path] })
  }

onShareAppMessage(() => ({
    imageUrl: friendShareImage(),
    title: '图片太大不好发？试试本地图片压缩工具',
    path: '/packages/tools/image-compress/image-compress',
  }))

onShareTimeline(() => ({
    imageUrl: timelineShareImage(),
    title: '图片压缩工具：本地处理，发图更省事',
  }))

const handleAction1 = () => (onPreview(image.value?.path ?? ''))

const displayMode = shallowRef<'quality' | 'target_size' | 'size'>('quality')
function pickMode(mode: typeof displayMode.value) {
  if (busy.value) return
  displayMode.value = mode
  if (mode === 'size') patch({ mode: 'quality', size_mode: params.value.size_mode === 'keep' ? 'scale' : params.value.size_mode })
  else patch({ mode })
}

const handleAction2 = () => (pickMode('quality'))

const handleAction3 = () => (pickMode('target_size'))

const handleAction4 = (e: any) => (patch({ quality: Number(e.detail.value) }))

const handleAction5 = (captured1: any) => {
                          if (busy.value) return
                          presetKb.value = captured1
                          targetSource.value = 'preset'
                          customValue.value = ''
                          invalidateResult()
                        }

const handleAction6 = (e: any) => {
                      const next = e.detail.value.trim()
                      customValue.value = next
                      targetSource.value = next ? 'custom' : 'preset'
                      invalidateResult()
                    }

const handleAction7 = (captured1: any) => {
                          if (busy.value) return
                          customUnit.value = captured1
                          if (customValue.value.trim()) targetSource.value = 'custom'
                          invalidateResult()
                        }

const handleAction8 = (captured1: any) => (!busy.value && patch({ output_format: captured1.value }))

const handleAction9 = (captured1: any) => (!busy.value && patch({ size_mode: captured1 }))

const handleAction10 = (captured1: any) => (!busy.value && patch({ scale_percent: captured1 }))

const handleAction11 = (e: any) => (patch({ custom_width: e.detail.value ? Number(e.detail.value) : null }))

const handleAction12 = (e: any) => (patch({ custom_height: e.detail.value ? Number(e.detail.value) : null }))

const handleAction13 = () => (!busy.value && patch({ lock_aspect: !params.value.lock_aspect }))

const handleAction14 = () => (onPreview(resultPath.value))
</script>

<style lang="scss" src="./image-compress.scss"></style>
