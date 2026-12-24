<template>
  <view class="shell sky-page sky-page--planet">
    <NavigationBar title="图片去水印" scene="planet" />
    <scroll-view class="page-scroll" scroll-y scroll-with-animation :show-scrollbar="false"
      :scroll-into-view="result ? 'remove-watermark-result' : ''">
      <view class="page watermark-removal">
        <ToolIntroCard title="一键去掉图片水印" description="上传图片，自动识别并修复水印。" />

        <view class="card">
          <view class="card__head">
            <text class="card__title">选择图片</text>
            <text class="card__subtitle">在线处理</text>
          </view>
          <view v-if="source" class="preview-row">
            <image class="preview-thumb" :src="source.path" mode="aspectFill" />
            <view class="preview-meta">
              <text class="preview-title">原图已就绪</text>
              <text class="preview-desc">{{ formatFileSize(source.size) }} / {{ dimensions(source) }}</text>
            </view>
            <button class="remove-action change-btn" :disabled="busy" @tap="selectImage">更换</button>
          </view>
          <button v-else class="remove-action uploader" :disabled="busy" @tap="selectImage">
            <text class="upload-icon">＋</text>
            <view class="upload-copy">
              <text class="upload-title">{{ choosing ? '正在读取图片…' : '选择一张图片' }}</text>
              <text class="upload-desc">{{ pickerHint }}</text>
            </view>
          </button>
          <view v-if="processing" class="anime-loading" role="status" aria-label="正在识别并修复水印">
            <view class="anime-loading__ring" aria-hidden="true">✦</view>
            <text class="anime-loading__title">水印侦探出动中</text>
          </view>
          <button v-if="source && !result" class="remove-action primary-btn full-action" :disabled="busy" @tap="generate">
            {{ processing ? '正在识别和修复水印…' : '重新处理' }}
          </button>
          <text v-if="!source" class="removal-status">选择图片后会上传至服务器自动修复。</text>
          <text v-if="status" class="removal-status" role="status">{{ status }}</text>
        </view>

        <view v-if="result && source" id="remove-watermark-result" class="card">
          <view class="card__head">
            <text class="card__title">处理结果</text>
            <text class="card__subtitle">点击图片查看大图</text>
          </view>
          <view class="result-grid">
            <view v-for="(item, index) in [source, result]" :key="item.path" class="result-item">
              <text class="compare-label">{{ index ? '去水印后' : '原图' }}</text>
              <image class="remove-result-preview" :src="item.path" mode="aspectFit" @tap="preview(index)" />
              <text class="compare-sub">{{ dimensions(item) }} · {{ formatFileSize(item.size) }}</text>
            </view>
          </view>
          <button class="remove-action primary-btn save-result" :disabled="busy" @tap="save">
            {{ saving ? '正在保存…' : saveText }}
          </button>
        </view>
      </view>
    </scroll-view>
  </view>
</template>

<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { onShareAppMessage, onShareTimeline, onUnload } from '@dcloudio/uni-app'
import NavigationBar from '@/components/NavigationBar/index.vue'
import ToolIntroCard from '@/packages/tools/components/ToolIntroCard/index.vue'
import { formatFileSize } from '@/utils/canvas'
import { chooseImages } from '@/utils/image-picker'
import { isSaveCancel, saveImageToAlbum, mediaSavedMessage, type SaveError } from '@/utils/image-save'
import { chooseWebFiles, isWeb, releaseWebUrl } from '@/utils/web-files'
import { decodeBase64, friendlyError } from '@/utils/files'
import { removeWatermarkOnline } from '@/utils/watermark-service'

type Picture = { path: string; width: number; height: number; size: number; format: 'jpg' | 'png' }

const browser = isWeb
const pickerHint = browser ? '从设备选择 · JPG、PNG' : '从相册选择或拍照 · JPG、PNG'
const saveText = browser ? '下载图片' : '保存到相册'
const dimensions = ({ width, height }: Picture) => width + ' × ' + height
const source = shallowRef<Picture>()
const result = shallowRef<Picture>()
const choosing = shallowRef(false)
const processing = shallowRef(false)
const saving = shallowRef(false)
const status = shallowRef('')
const busy = computed(() => choosing.value || processing.value || saving.value)
let unloaded = false

const resultFilePrefix = 'watermark-temp-'

function releaseResult(path?: string) {
  if (browser) {
    releaseWebUrl(path)
  } else if (path) {
    wx.getFileSystemManager().unlink({ filePath: path, fail: () => {} })
  }
}

async function writeResult(bytes: Uint8Array, format: Picture['format']) {
  const data = bytes.buffer as ArrayBuffer
  if (browser) {
    return URL.createObjectURL(new Blob([data], { type: format === 'png' ? 'image/png' : 'image/jpeg' }))
  }
  const filename = resultFilePrefix + Date.now() + '-' + Math.random().toString(36).slice(2) + '.' + format
  const path = wx.env.USER_DATA_PATH + '/' + filename
  try {
    await new Promise<void>((resolve, reject) => wx.getFileSystemManager().writeFile({
      filePath: path, data, success: () => resolve(), fail: reject,
    }))
    return path
  } catch (cause) {
    releaseResult(path)
    throw cause
  }
}

const inputFile = (picture: Picture) => ({ name: 'source.' + picture.format, path: picture.path, size: picture.size })

async function selectImage() {
  if (busy.value) return
  choosing.value = true
  status.value = ''
  let path: string | undefined
  try {
    const webFile = browser ? (await chooseWebFiles({ count: 1, accept: 'image/jpeg,image/png,.jpg,.jpeg,.png' }))[0] : undefined
    const nativeFile = browser ? undefined : (await chooseImages({ count: 1 }))[0]
    path = webFile?.path ?? nativeFile?.tempFilePath
    if (!path || unloaded) return
    const info = await uni.getImageInfo({ src: path })
    const type = (webFile ? webFile.name.split('.').pop() : info.type)?.toLowerCase()
    if (type && !['png', 'jpeg', 'jpg'].includes(type)) throw new Error('请选择 JPG 或 PNG 图片')
    if (!info.width || !info.height) throw new Error('图片尺寸无效')
    if (unloaded) return

    releaseWebUrl(source.value?.path)
    const picture: Picture = { path, width: info.width, height: info.height, size: webFile?.size ?? nativeFile?.size ?? 0, format: type === 'png' ? 'png' : 'jpg' }
    source.value = picture
    path = undefined
    releaseResult(result.value?.path)
    result.value = undefined
    void processPicture(picture)
  } catch {
    status.value = '仅支持 JPG、JPEG、PNG 图片'
  } finally {
    releaseWebUrl(path)
    choosing.value = false
  }
}

async function generate() {
  const input = source.value
  if (!input || busy.value || result.value) return
  await processPicture(input)
}

async function processPicture(input: Picture) {
  processing.value = true
  status.value = ''
  try {
    const payload = await removeWatermarkOnline(inputFile(input))
    if (unloaded) return
    source.value = { ...input, width: payload.width, height: payload.height }
    if (!payload.detected) {
      status.value = '未检测到可以修复的水印。'
      return
    }
    const bytes = decodeBase64(payload.data)
    const format = /\.png$/i.test(payload.name) ? 'png' : 'jpg'
    const path = await writeResult(bytes, format)
    if (unloaded) {
      releaseResult(path)
      return
    }
    result.value = { path, size: bytes.byteLength, width: payload.width, height: payload.height, format }
  } catch (cause) {
    status.value = cause instanceof Error ? cause.message : '去水印失败，请重试'
  } finally {
    processing.value = false
  }
}
function preview(index: number) {
  if (!source.value || !result.value) return
  const urls = [source.value.path, result.value.path]
  uni.previewImage({ current: urls[index], urls })
}

async function save() {
  const picture = result.value
  if (!picture || busy.value) return
  saving.value = true
  try {
    await saveImageToAlbum({ filePath: picture.path, name: '去水印图片.' + picture.format, permissionText: '打开权限后就能保存处理后的图片。' })
    uni.showToast({ title: mediaSavedMessage, icon: 'success' })
  } catch (cause) {
    const failure = cause as SaveError
    if (!failure?.handled && !isSaveCancel(failure)) {
      uni.showToast({ title: failure?.userMessage || friendlyError(cause), icon: 'none' })
    }
  } finally {
    saving.value = false
  }
}

onUnload(() => {
  unloaded = true
  releaseWebUrl(source.value?.path)
  releaseResult(result.value?.path)
})
onShareAppMessage(() => ({ title: '图片去水印', path: '/packages/tools/image-remove-watermark/image-remove-watermark' }))
onShareTimeline(() => ({ title: '图片去水印' }))
</script>

<style lang="scss" src="./image-remove-watermark.scss"></style>
