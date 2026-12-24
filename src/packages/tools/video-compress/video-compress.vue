<template>
<view class="shell">
<NavigationBar title="视频压缩" background="var(--s-1-weak, #f5f7fa)">
</NavigationBar>
<scroll-view class="page-scroll" :scroll-y="true" :enhanced="true" :show-scrollbar="false">
<view class="page">
<ToolIntroCard title="本地压缩视频体积" description="适合发聊天、传资料前，把视频变小一些。">
</ToolIntroCard>
<view class="card">
<view class="card__head">
<text class="card__title">选择视频</text>
<text class="card__subtitle">本地处理</text>
</view>
<template v-if="originalPath">
<view :class="`video-preview ${compressing ? 'is-disabled' : ''}`">
<video class="preview-video" :src="originalPath" :controls="false" :show-center-play-btn="true" object-fit="cover">
</video>
<view class="preview-meta">
<text class="preview-title">原视频</text>
<text v-if="isWeb && originalName" class="preview-name">{{ originalName }}</text>
<text class="preview-desc">{{ originalSize }}/ {{ originalDimensions }}/ {{ durationText }}</text>
</view>
<view class="change-btn" @tap="onChooseVideo">更换</view>
</view>
</template>
<template v-else>
<view class="uploader" @tap="onChooseVideo">
<view class="upload-icon">▶</view>
<view>
<text class="upload-title">选择一个视频</text>
<text class="upload-desc">{{ isWeb ? '从设备选择浏览器可播放的视频' : '支持从相册选择' }}</text>
</view>
</view>
</template>
<template v-if="originalPath && !isWeb">
<text class="hint">如果这里的大小和相册里不一样，说明手机没有传入原视频。</text>
</template>
</view>
<view class="card">
<text class="card__title">压缩设置</text>
<view class="block">
<text class="setting-label">压缩质量</text>
<view class="chip-row">
<template v-for="(item, index1) in qualityOptions" :key="index1">
<view :class="`option ${qualityMode === item.value ? 'is-active' : ''} ${ compressing ? 'is-disabled' : '' }`" @tap="handleAction1(item)">
<text class="option__title">{{ item.label }}</text>
<text class="option__desc">{{ item.desc }}</text>
</view>
</template>
</view>
</view>
<!-- #ifdef H5 -->
<text v-if="isWeb" class="hint">本地按视频时长实时处理，最长 {{ WEB_VIDEO_MAX_DURATION / 60 }} 分钟。请保持页面可见，输出格式由浏览器决定。</text>
<!-- #endif -->
<view :class="`primary-btn ${compressing ? 'is-disabled' : ''}`" @tap="onCompress">{{ compressing ? (isWeb ? `压缩中… ${webProgress}%` : '压缩中…') : compressedPath ? '重新压缩' : '开始压缩' }}</view>
<!-- #ifdef H5 -->
<view v-if="isWeb && compressing" class="web-cancel" @tap="cancelCompression">取消压缩</view>
<text v-if="webError" class="hint web-error">{{ webError }}</text>
<!-- #endif -->
</view>
<view class="card">
<view class="card__head">
<view>
<text class="card__title">压缩结果</text>
<text class="compare-value">{{ compressedSize }}</text>
</view>
<text class="card__subtitle">{{ compressedPath ? compressionRatio : '待压缩' }}</text>
</view>
<view class="compare-grid">
<view class="compare-item">
<text class="compare-label">原视频</text>
<text class="compare-value">{{ originalSize }}</text>
<text class="compare-sub">{{ originalDimensions }}</text>
</view>
<view class="compare-item">
<text class="compare-label">压缩后</text>
<text class="compare-value">{{ compressedSize }}</text>
<text class="compare-sub">{{ compressedDimensions }}</text>
</view>
</view>
<template v-if="compressedPath">
<video class="result-video" :src="compressedPath" :controls="true" :show-center-play-btn="true" object-fit="contain">
</video>
</template>
<template v-else>
<text class="result-empty">选择视频并压缩后，这里显示结果。</text>
</template>
<template v-if="compressionNote">
<text class="hint">{{ compressionNote }}</text>
</template>
<MediaResultActions :available="Boolean(compressedPath) && (!isWeb || !compressing)" :busy="saving" :title="compressedPath ? '压缩视频已生成' : isWeb ? '生成后可以下载视频' : '生成后可以保存到相册'" :save-text="isWeb ? '下载视频' : '保存到相册'" desc="视频只在本地处理" @save="onSave">
</MediaResultActions>
</view>
</view>
</scroll-view>
</view>
</template>

<script setup lang="ts">
import { friendShareImage, timelineShareImage } from '@/utils/share'
import { onUnmounted, shallowRef } from 'vue'

import { onShareAppMessage, onShareTimeline } from '@dcloudio/uni-app'

import { compressVideo, getFileSystemManager, getVideoInfo as readVideoInfo, userDataEnv, wxAsync } from '@/utils/wechat'

import NavigationBar from '@/components/NavigationBar/index.vue'

import MediaResultActions from '@/packages/tools/components/MediaResultActions/index.vue'

import ToolIntroCard from '@/packages/tools/components/ToolIntroCard/index.vue'

import { formatFileSize, getFileSize } from '@/utils/canvas'

import { isDesktopPlatform } from '@/utils/device'

import { ensurePrivacyAuthorize, isSaveCancel, saveVideoToAlbum } from '@/utils/image-save'
import { getPrivacyErrorMessage, getWxErrorMessage } from '@/utils/privacy'
import { downloadWebFile, isWeb, releaseWebUrl } from '@/utils/web-files'
// #ifdef H5
import { chooseWebFiles } from '@/utils/web-files'
import { compressWebVideo, readWebVideoMetadata, WEB_VIDEO_MAX_DURATION } from '@/utils/web-video'
// #endif

const qualityOptions = [
  { label: '清晰', value: 'high', desc: '画质优先' },
  { label: '均衡', value: 'medium', desc: '推荐' },
  { label: '更小', value: 'low', desc: '体积优先' },
] as const

const qualityOrder = ['high', 'medium', 'low'] as const

type QualityMode = (typeof qualityOrder)[number]

type VideoInfo = {
  width: number
  height: number
  duration: number
  size: number
}

const kbToBytes = (size: unknown) => {
  const value = Number(size)
  return Number.isFinite(value) && value > 0 ? Math.round(value * 1024) : 0
}

const formatVideoDuration = (duration: number) => {
  const totalSeconds = Math.round(Number(duration) || 0)
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  if (minutes <= 0) return `${seconds} 秒`
  return `${minutes}:${String(seconds).padStart(2, '0')}`
}

const formatDimensions = (width?: number, height?: number) => {
  if (!width || !height) return '--'
  return `${Math.round(width)} × ${Math.round(height)}`
}

const getChooseVideoErrorMessage = (error: unknown) => {
  const message = getWxErrorMessage(error)
  if (message.includes('cancel')) return ''
  const privacyMessage = getPrivacyErrorMessage(error)
  if (privacyMessage) return privacyMessage
  if (message.includes('auth deny') || message.includes('permission denied')) return '相册权限未开启'
  return '选择视频失败，请重试'
}

const qualityMode = shallowRef<QualityMode>('medium')
const originalPath = shallowRef('')
const originalName = shallowRef('')
const compressedPath = shallowRef('')
const compressedName = shallowRef('')
const originalSize = shallowRef('--')
const compressedSize = shallowRef('--')
const originalDimensions = shallowRef('--')
const compressedDimensions = shallowRef('--')
const durationText = shallowRef('--')
const compressionRatio = shallowRef('--')
const compressionNote = shallowRef('')
const videoInfo = shallowRef<VideoInfo | null>(null)
const compressing = shallowRef(false)
const saving = shallowRef(false)
const webProgress = shallowRef(0)
const webError = shallowRef('')
let webChooseInProgress = false
let webRead: AbortController | undefined
let webCompression: AbortController | undefined
let disposed = false

const resetCompressed = () => {
  releaseWebUrl(compressedPath.value)
  compressedPath.value = ''
  compressedName.value = ''
  compressedSize.value = '--'
  compressedDimensions.value = '--'
  compressionRatio.value = '--'
  compressionNote.value = ''
}

onUnmounted(() => {
  disposed = true
  webRead?.abort()
  webCompression?.abort()
  releaseWebUrl(originalPath.value)
  releaseWebUrl(compressedPath.value)
})

const showDesktopUnsupportedToast = () => {
    uni.showToast({ title: '请在手机端使用视频压缩', icon: 'none' })
  }

const getVideoInfo = async (filePath: string) => {
    try {
      return await readVideoInfo({ src: filePath })
    } catch {
      return {}
    }
  }

const loadVideo = async (
    filePath: string,
    file: { size?: number; width?: number; height?: number; duration?: number } = {},
  ) => {
    try {
      const info = await getVideoInfo(filePath)
      const size = await getFileSize(
        filePath,
        file.size || kbToBytes((info as any).size),
      )
      const width = (info as any).width || file.width || 0
      const height = (info as any).height || file.height || 0
      const duration = (info as any).duration || file.duration || 0

      originalPath.value = filePath
      resetCompressed()
      originalSize.value = formatFileSize(size)
      originalDimensions.value = formatDimensions(width, height)
      durationText.value = formatVideoDuration(duration)
      videoInfo.value = { width, height, duration, size }
    } catch {
      uni.showToast({ title: '读取视频失败', icon: 'none' })
    }
  }

const chooseVideoByMedia = async () => {
    try {
      const res = await wxAsync<WechatMiniprogram.ChooseMediaSuccessCallbackResult>('chooseMedia', {
        count: 1,
        mediaType: ['video'],
        sourceType: ['album'],
      })
      const file = res.tempFiles?.[0]
      if (!file?.tempFilePath) return
      await loadVideo(file.tempFilePath, file)
    } catch (error: any) {
      const title = getChooseVideoErrorMessage(error)
      if (title) uni.showToast({ title, icon: 'none' })
    }
  }

const chooseVideoFromAlbum = async () => {
    try {
      if (uni.chooseVideo) {
        const res = await uni.chooseVideo({
          sourceType: ['album'],
          compressed: false,
        })
        if (!res.tempFilePath) return
        await loadVideo(res.tempFilePath, {
          size: res.size,
          width: res.width,
          height: res.height,
          duration: res.duration,
        })
        return
      }
    } catch (error) {
      const message = getWxErrorMessage(error)
      if (message.includes('cancel')) return
      if (getPrivacyErrorMessage(error) || message.includes('auth deny') || message.includes('permission denied')) {
        throw error
      }
    }

    await chooseVideoByMedia()
  }

// #ifdef H5
const chooseBrowserVideo = async () => {
  if (webChooseInProgress) return
  webChooseInProgress = true
  webError.value = ''
  let pendingPath = ''
  try {
    const [file] = await chooseWebFiles({ accept: 'video/*,.mp4,.mov,.webm,.m4v', count: 1 })
    if (!file) return
    pendingPath = file.path
    if (disposed) return
    webRead = new AbortController()
    const info = await readWebVideoMetadata(file.path, webRead.signal)
    if (disposed) return
    releaseWebUrl(originalPath.value)
    resetCompressed()
    originalPath.value = file.path
    originalName.value = file.name
    originalSize.value = formatFileSize(file.size)
    originalDimensions.value = formatDimensions(info.width, info.height)
    durationText.value = formatVideoDuration(info.duration)
    videoInfo.value = { ...info, size: file.size }
    pendingPath = ''
  } catch (error) {
    if (!disposed) webError.value = error instanceof Error ? error.message : '读取视频失败'
  } finally {
    releaseWebUrl(pendingPath)
    webRead = undefined
    webChooseInProgress = false
  }
}
// #endif

const onChooseVideo = async () => {
    if (compressing.value || saving.value) return
    // #ifdef H5
    if (isWeb) return chooseBrowserVideo()
    // #endif
    if (isDesktopPlatform()) {
      showDesktopUnsupportedToast()
      return
    }

    try {
      await ensurePrivacyAuthorize()
      await chooseVideoFromAlbum()
    } catch (error: any) {
      const title = getChooseVideoErrorMessage(error)
      if (title) uni.showToast({ title, icon: 'none' })
    }
  }

const getCompressionRatio = (compressedBytes: number) => {
    const original = videoInfo.value?.size
    if (!original || !compressedBytes) return '--'
    const percent = Math.round((1 - compressedBytes / original) * 100)
    if (isWeb && percent < 0) return `增加 ${-percent}%`
    return percent > 0 ? `节省 ${percent}%` : '体积接近'
  }

const compressVideoByQuality = async (quality: QualityMode) => {
    const res = await compressVideo({
      src: originalPath.value,
      quality,
    } as any)
    const videoPath = res.tempFilePath
    const info = await getVideoInfo(videoPath)
    const size = await getFileSize(videoPath, kbToBytes((res as any).size || (info as any).size))
    return {
      path: videoPath,
      size,
      width: (info as any).width || videoInfo.value?.width || 0,
      height: (info as any).height || videoInfo.value?.height || 0,
    }
  }

const compressBestResult = async () => {
    const originalSizeBytes = videoInfo.value?.size
    const startIndex = Math.max(qualityOrder.indexOf(qualityMode.value), 0)
    const qualities = qualityOrder.slice(startIndex)
    let smallestResult: Awaited<ReturnType<typeof compressVideoByQuality>> | null = null

    for (let index = 0; index < qualities.length; index += 1) {
      const result = await compressVideoByQuality(qualities[index])
      if (!smallestResult || result.size < smallestResult.size) {
        smallestResult = result
      }
      if (!originalSizeBytes || result.size < originalSizeBytes) {
        return {
          ...result,
          note: index > 0 ? '所选质量会让体积变大，已自动改用更低质量。' : '',
        }
      }
    }

    if (smallestResult) {
      return {
        ...smallestResult,
        note: '原视频已经足够小，已保留最小的压缩结果，体积可能略有增加。',
      }
    }

    throw new Error('compress failed')
  }

// #ifdef H5
const cancelCompression = () => webCompression?.abort()

const compressInBrowser = async () => {
  const task = new AbortController()
  webCompression = task
  webProgress.value = 0
  webError.value = ''
  compressing.value = true
  try {
    const result = await compressWebVideo(originalPath.value, {
      quality: qualityMode.value,
      inputSize: videoInfo.value?.size,
      signal: task.signal,
      onProgress: progress => { webProgress.value = progress },
    })
    if (disposed || task.signal.aborted) {
      releaseWebUrl(result.tempFilePath)
      return
    }
    releaseWebUrl(compressedPath.value)
    compressedPath.value = result.tempFilePath
    compressedName.value = result.name
    compressedSize.value = formatFileSize(result.size)
    compressedDimensions.value = formatDimensions(result.width, result.height)
    compressionRatio.value = getCompressionRatio(result.size)
    const format = result.name.split('.').pop()?.toUpperCase()
    compressionNote.value = `输出格式：${format}。` +
      (result.size >= (videoInfo.value?.size ?? Infinity) ? '所选质量未缩小体积，可尝试更低质量。' : '')
  } catch (error) {
    if (!disposed && !task.signal.aborted) webError.value = error instanceof Error ? error.message : '压缩失败，请重试'
  } finally {
    webCompression = undefined
    compressing.value = false
  }
}
// #endif

const onCompress = async () => {
    if (!originalPath.value) {
      uni.showToast({ title: '请先选择视频', icon: 'none' })
      return
    }
    if (compressing.value || (isWeb && (saving.value || webChooseInProgress))) return
    // #ifdef H5
    if (isWeb) return compressInBrowser()
    // #endif
    if (isDesktopPlatform()) {
      showDesktopUnsupportedToast()
      return
    }

    compressing.value = true
    try {
      const result = await compressBestResult()
      compressedPath.value = result.path
      compressedSize.value = formatFileSize(result.size)
      compressedDimensions.value = formatDimensions(result.width, result.height)
      compressionRatio.value = getCompressionRatio(result.size)
      compressionNote.value = result.note || ''
    } catch {
      uni.showToast({ title: '压缩失败', icon: 'none' })
    } finally {
      compressing.value = false
    }
  }

const getSavableVideoPath = async (filePath: string) => {
    const env = userDataEnv
    if (!getFileSystemManager || !env?.USER_DATA_PATH) return filePath

    const fs = getFileSystemManager()
    const targetPath = `${env.USER_DATA_PATH}/video-compress-output.mp4`

    await new Promise<void>((resolve) => {
      fs.unlink({
        filePath: targetPath,
        complete: () => resolve(),
      })
    })

    await new Promise<void>((resolve, reject) => {
      fs.copyFile({
        srcPath: filePath,
        destPath: targetPath,
        success: () => resolve(),
        fail: reject,
      })
    })

    return targetPath
  }

const onSave = async () => {
    if (!compressedPath.value) {
      uni.showToast({ title: '请先压缩视频', icon: 'none' })
      return
    }
    if (saving.value || (isWeb && compressing.value)) return
    saving.value = true

    try {
      if (isWeb) {
        await downloadWebFile(compressedPath.value, compressedName.value)
        return
      }
      const savablePath = await getSavableVideoPath(compressedPath.value)
      await saveVideoToAlbum({
        filePath: savablePath,
        permissionText: '打开权限后就能保存压缩后的视频。',
      })
      uni.showToast({ title: '已保存到相册', icon: 'success' })
    } catch (error: any) {
      if (error?.handled || isSaveCancel(error)) return
      uni.showToast({ title: error?.userMessage || '保存失败', icon: 'none' })
    } finally {
      saving.value = false
    }
  }

onShareAppMessage(() => ({
    imageUrl: friendShareImage(),
    title: '视频太大不好发？试试本地视频压缩工具',
    path: '/packages/tools/video-compress/video-compress',
  }))

onShareTimeline(() => ({
    imageUrl: timelineShareImage(),
    title: '视频压缩工具：把相册视频压小一点再发送',
  }))

const handleAction1 = (item: (typeof qualityOptions)[number]) => {
  if (compressing.value || (isWeb && saving.value)) return
  if (!isWeb && isDesktopPlatform()) {
    showDesktopUnsupportedToast()
    return
  }
  qualityMode.value = item.value
  webError.value = ''
  resetCompressed()
}
</script>

<style lang="scss" src="./video-compress.scss"></style>
