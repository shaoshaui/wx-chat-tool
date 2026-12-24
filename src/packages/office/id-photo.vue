<template>
  <view class="shell portrait-page">
    <NavigationBar title="证件照制作" scene="blue" />
    <scroll-view class="page-scroll" scroll-y>
      <view class="portrait-workspace" :class="{ 'has-photo': source }">
        <view class="preview-column">
          <view class="gold-card photo-preview" :class="{ 'photo-empty': !source }">
            <template v-if="!source">
              <image class="pick-icon" src="/static/design/badge-id.png" mode="aspectFit" />
              <text class="pick-heading">选一张半身照，或现拍一张</text>
              <text class="gold-muted">支持 JPG、JPEG、PNG，可使用常用证件照规格或自定义尺寸</text>
              <view class="pick-actions">
                <button class="gold-primary" :disabled="picking" @tap="pick(false)">选择照片</button>
                <button class="secondary-btn" :disabled="picking" @tap="pick(true)">拍照</button>
              </view>
              <text v-if="error" class="error-note pick-error" role="alert">{{ error }}</text>
            </template>
            <template v-else>
              <image class="portrait-image" :class="{ checker: photo?.format === 'png' }"
                :src="photo?.path || source.path" mode="aspectFit" @tap="preview(photo?.path || source.path)" />
              <text v-if="rendering || removing" class="gold-muted">{{ removing ? '正在自动去背…' : '正在更新照片…' }}</text>
            </template>
          </view>
        </view>

        <view v-if="source" class="settings-column">
          <view class="gold-card settings-card">
            <view class="card-heading"><text>背景</text><text class="gold-muted">{{ mode === 'original' ? '保留原图背景' : '自动去背后换底色' }}</text></view>
            <view class="chips">
              <button class="chip" :class="{ active: mode === 'auto' }" :disabled="removing" @tap="selectAuto">自动去背</button>
              <button class="chip" :class="{ active: mode === 'original' }" :disabled="removing" @tap="selectOriginal">原图不处理</button>
            </view>
            <view v-if="mode === 'auto'" class="swatches">
              <button v-for="item in backgrounds" :key="item.key" class="swatch" :class="{ active: item.key === background }" @tap="background = item.key">
                <view class="swatch-color" :class="{ checker: item.key === 'clear', gradient: item.key === 'gradient' }" :style="{ backgroundColor: item.color }" />
                <text>{{ item.name }}</text>
              </button>
            </view>
            <text v-else class="gold-muted">保留原照片背景，仅按规格裁切。</text>
            <text v-if="matteError" class="error-note" role="alert">{{ matteError }}</text>
          </view>

          <view class="gold-card settings-card">
            <view class="card-heading"><text>规格</text><text v-if="dimensions" class="gold-muted">{{ dimensions.width }} × {{ dimensions.height }} px</text></view>
            <view class="chips">
              <button v-for="(item, index) in photoSizes" :key="item.name" class="chip" :class="{ active: sizeIndex === index }" @tap="sizeIndex = index">{{ item.name }}</button>
              <button class="chip" :class="{ active: sizeIndex === -1 }" @tap="sizeIndex = -1">自定义</button>
            </view>
            <view v-if="sizeIndex === -1" class="custom-size">
              <view><text>宽度</text><input v-model="customWidth" type="number" placeholder="宽度 px" maxlength="4" aria-label="宽度"></view>
              <view><text>高度</text><input v-model="customHeight" type="number" placeholder="高度 px" maxlength="4" aria-label="高度"></view>
            </view>
            <text class="gold-muted">{{ sizeIndex === -1 ? '请输入 80 至 2400 px 的整数。' : photoSizes[sizeIndex].hint }}</text>
          </view>

          <view class="gold-card settings-card result-card">
            <view class="card-heading">成品检查</view>
            <view class="detail-row"><text>成品</text><text>{{ photo ? photo.width + ' × ' + photo.height + ' px · ' + photo.format.toUpperCase() : '—' }}</text></view>
            <view class="detail-row"><text>大小</text><text>{{ photo ? formatFileSize(photo.bytes) : '—' }}</text></view>
            <view class="detail-row"><text>头顶留白</text><view class="chips compact">
              <button v-for="item in headroom" :key="item.name" class="chip" :class="{ active: alignment === item.value }" @tap="alignment = item.value">{{ item.name }}</button>
            </view></view>
            <view class="detail-row"><text>原图</text><text>{{ source.width }} × {{ source.height }} px</text></view>
            <view class="detail-row"><text>检查</text><button class="text-btn" :disabled="!photo || rendering" @tap="preview(photo?.path)">查看大图 ›</button></view>
            <text v-if="error" class="error-note" role="alert">{{ error }}</text>
          </view>

          <view class="gold-card settings-card print-card">
            <view class="card-heading"><text>排版打印</text><text class="gold-muted">可排 {{ plan?.count ?? 0 }} 张</text></view>
            <view class="chips">
              <button v-for="(paper, index) in papers" :key="paper.label" class="chip" :class="{ active: paperIndex === index }" @tap="paperIndex = index">{{ paper.label }}</button>
            </view>
            <text class="gold-muted">{{ papers[paperIndex].label }}相纸{{ plan && plan.width > plan.height ? '横放' : '竖放' }}可排 {{ plan?.count ?? 0 }} 张{{ sizeIndex === -1 ? '自定义照片' : photoSizes[sizeIndex].name + '照片' }}</text>
            <view class="sheet-actions">
              <button class="gold-primary" :disabled="!photo || rendering || removing || makingSheet || !plan?.count" @tap="makeSheet">{{ makingSheet ? '正在排版…' : '生成排版图' }}</button>
              <button v-if="sheet" class="secondary-btn" :disabled="saving" @tap="save(sheet)">{{ isWeb ? '下载排版图' : '存到相册' }}</button>
              <button v-if="isWeb && sheet" class="secondary-btn" @tap="print">打印</button>
            </view>
            <image v-if="sheet" class="sheet-image" :src="sheet.path" mode="widthFix" @tap="preview(sheet.path)" />
            <text class="gold-muted">按 300 DPI 排版。打印时选择对应相纸及原始大小。</text>
          </view>
        </view>
      </view>
    </scroll-view>

    <view v-if="source" class="portrait-footer">
      <view class="footer-actions">
        <button class="secondary-btn" :disabled="picking || saving" @tap="pick(false)">换照片</button>
        <button class="gold-primary" :disabled="!photo || rendering || removing || saving" @tap="save(photo)">{{ isWeb ? '下载照片' : '保存到相册' }}</button>
      </view>
    </view>

    <view v-if="largeImage" class="photo-overlay" role="dialog" aria-label="查看大图" @tap="largeImage = ''">
      <button class="close-photo" aria-label="关闭大图" @tap.stop="largeImage = ''">关闭 ×</button>
      <image class="large-image" :src="largeImage" mode="aspectFit" @tap.stop />
    </view>
    <view v-if="cameraOpen" class="photo-overlay" role="dialog" aria-label="拍照">
      <view class="camera-card">
        <view id="id-photo-camera" />
        <view class="pick-actions">
          <button class="secondary-btn" @tap="closeCamera">取消</button>
          <button class="gold-primary" :disabled="!cameraReady" @tap="takePhoto">拍下照片</button>
        </view>
      </view>
    </view>
    <canvas id="id-photo-export" type="2d" class="portrait-canvas" />
  </view>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import { onShareAppMessage, onShareTimeline } from '@dcloudio/uni-app'
import NavigationBar from '@/components/NavigationBar/index.vue'
import { APP_NAME } from '@/utils/brand'
import { chooseImages } from '@/utils/image-picker'
import { saveImageToAlbum } from '@/utils/image-save'
import { formatFileSize } from '@/utils/canvas'
import { friendlyError, isCancel, type InputFile } from '@/utils/files'
import { downloadWebFile, isWeb } from '@/utils/web-files'
import { friendShareImage, timelineShareImage } from '@/utils/share'
import { papers, photoSizes, sheetPlan } from './id-photo-layout'
import { backgrounds, extractPortrait, printSheet, releasePortraitPath, renderPortrait, renderSheet, type Background } from './id-photo-media'

type Photo = Awaited<ReturnType<typeof renderPortrait>>
type Source = InputFile & { width: number; height: number }
const headroom = [{ name: '多留', value: 0 }, { name: '自动', value: 0.35 }, { name: '少留', value: 0.9 }]
const source = shallowRef<Source>()
const photo = shallowRef<Photo>()
const sheet = shallowRef<Photo>()
const matte = ref('')
const mode = ref<'original' | 'auto'>('original')
const background = ref<Background>('white')
const sizeIndex = ref(0)
const customWidth = ref('295')
const customHeight = ref('413')
const alignment = ref(0.35)
const paperIndex = ref(0)
const picking = ref(false)
const removing = ref(false)
const rendering = ref(false)
const makingSheet = ref(false)
const saving = ref(false)
const error = ref('')
const matteError = ref('')
const largeImage = ref('')
const cameraOpen = ref(false)
const cameraReady = ref(false)
let cameraStream: MediaStream | undefined
let cameraVideo: HTMLVideoElement | undefined
let cameraRevision = 0
let disposed = false
let renderRevision = 0
let sheetRevision = 0
let canvasJob = Promise.resolve()

const dimensions = computed(() => {
  if (sizeIndex.value >= 0) return photoSizes[sizeIndex.value]
  const width = Number(customWidth.value)
  const height = Number(customHeight.value)
  return [width, height].every(value => Number.isInteger(value) && value >= 80 && value <= 2400)
    ? { width, height } : undefined
})
const plan = computed(() => dimensions.value && sheetPlan(dimensions.value, papers[paperIndex.value]))

function clearSheet() {
  sheetRevision++
  releasePortraitPath(sheet.value?.path)
  sheet.value = undefined
}

async function pick(camera: boolean) {
  if (picking.value) return
  if (camera && isWeb && typeof navigator.mediaDevices?.getUserMedia === 'function') {
    await openCamera()
    return
  }
  picking.value = true
  error.value = ''
  let pendingPath = ''
  try {
    const [selected] = await chooseImages({ count: 1, sourceType: [camera ? 'camera' : 'album'] })
    if (!selected) return
    pendingPath = selected.tempFilePath
    const image = await uni.getImageInfo({ src: pendingPath })
    if (disposed) return
    adoptPhoto({ path: pendingPath, name: selected.name || 'portrait.' + (image.type || 'jpg'), size: selected.size, width: image.width, height: image.height })
    pendingPath = ''
  } catch (reason) {
    if (!isCancel(reason)) error.value = '仅支持 JPG、JPEG、PNG 图片，请换一张'
  } finally {
    releasePortraitPath(pendingPath)
    picking.value = false
  }
}

function adoptPhoto(file: Source) {
  releasePortraitPath(source.value?.path)
  releasePortraitPath(matte.value)
  matte.value = matteError.value = ''
  mode.value = 'original'
  largeImage.value = ''
  source.value = file
}

function closeCamera() {
  cameraRevision++
  cameraStream?.getTracks().forEach(track => track.stop())
  cameraStream = undefined
  cameraVideo = undefined
  cameraReady.value = cameraOpen.value = false
}

async function openCamera() {
  const version = ++cameraRevision
  cameraOpen.value = true
  error.value = ''
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'user' } }, audio: false })
    if (version !== cameraRevision || disposed) {
      stream.getTracks().forEach(track => track.stop())
      return
    }
    cameraStream = stream
    await nextTick()
    if (version !== cameraRevision) return
    const host = document.getElementById('id-photo-camera')
    if (!host) throw new Error('相机预览未就绪')
    const video = document.createElement('video')
    video.muted = true
    video.playsInline = true
    video.srcObject = stream
    host.append(video)
    cameraVideo = video
    await video.play()
    if (version === cameraRevision) cameraReady.value = Boolean(video.videoWidth)
  } catch {
    if (version === cameraRevision) {
      closeCamera()
      error.value = '无法开启相机，请检查浏览器权限或选择照片。'
    }
  }
}

async function takePhoto() {
  if (!cameraVideo || !cameraReady.value) return
  cameraReady.value = false
  const version = cameraRevision
  const canvas = document.createElement('canvas')
  canvas.width = cameraVideo.videoWidth
  canvas.height = cameraVideo.videoHeight
  canvas.getContext('2d')?.drawImage(cameraVideo, 0, 0)
  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.94))
  if (version !== cameraRevision || disposed) return
  closeCamera()
  if (!blob) { error.value = '照片拍摄失败，请重试。'; return }
  adoptPhoto({ path: URL.createObjectURL(blob), name: 'portrait.jpg', size: blob.size, width: canvas.width, height: canvas.height })
}

async function selectAuto() {
  const selected = source.value
  if (!selected || removing.value || mode.value === 'auto') return
  matteError.value = ''
  if (matte.value) { mode.value = 'auto'; return }
  removing.value = true
  try {
    const result = await extractPortrait(selected)
    if (disposed || source.value !== selected) { releasePortraitPath(result); return }
    if (result) {
      matte.value = result
      mode.value = 'auto'
    }
  } catch (reason) {
    if (source.value === selected) matteError.value = friendlyError(reason, '自动去背失败，可使用原图模式')
  } finally {
    removing.value = false
  }
}
function selectOriginal() {
  mode.value = 'original'
  matteError.value = ''
}

watch([source, dimensions, alignment, mode, background], () => {
  const version = ++renderRevision
  clearSheet()
  const selected = source.value
  const size = dimensions.value
  const useMatte = mode.value === 'auto'
  const path = useMatte ? matte.value : selected?.path
  const framing = alignment.value
  const fill = useMatte ? background.value : null
  error.value = ''
  rendering.value = Boolean(path && size)
  if (!path || !size) {
    releasePortraitPath(photo.value?.path)
    photo.value = undefined
    return
  }
  canvasJob = canvasJob.then(async () => {
    if (disposed || version !== renderRevision) return
    try {
      const next = await renderPortrait(path, size.width, size.height, framing, fill)
      if (disposed || version !== renderRevision) { releasePortraitPath(next.path); return }
      releasePortraitPath(photo.value?.path)
      photo.value = next
    } catch (reason) {
      if (version !== renderRevision || disposed) return
      releasePortraitPath(photo.value?.path)
      photo.value = undefined
      error.value = friendlyError(reason, '生成照片失败，请更换照片重试')
    } finally {
      if (version === renderRevision) rendering.value = false
    }
  })
}, { flush: 'post' })
watch(paperIndex, clearSheet)

function preview(path?: string) {
  if (!path) return
  if (isWeb) largeImage.value = path
  else uni.previewImage({ urls: [path], current: path })
}

async function makeSheet() {
  const currentPhoto = photo.value
  if (!currentPhoto || rendering.value || makingSheet.value) return
  const currentPaper = papers[paperIndex.value]
  clearSheet()
  const version = sheetRevision
  makingSheet.value = true
  error.value = ''
  canvasJob = canvasJob.then(async () => {
    try {
      const result = await renderSheet(currentPhoto, currentPaper)
      if (disposed || version !== sheetRevision) { releasePortraitPath(result.path); return }
      sheet.value = result
    } catch (reason) {
      if (version === sheetRevision && !disposed) error.value = friendlyError(reason, '排版失败，请重试')
    } finally {
      makingSheet.value = false
    }
  })
  await canvasJob
}

async function save(file?: Photo) {
  if (!file || saving.value) return
  saving.value = true
  try {
    if (isWeb) await downloadWebFile(file.path, file.name)
    else await saveImageToAlbum({ filePath: file.path })
    uni.showToast({ title: isWeb ? '已开始下载' : '已保存到相册', icon: 'success' })
  } catch (reason) {
    if (!isCancel(reason)) uni.showToast({ title: friendlyError(reason, '保存失败，请重试'), icon: 'none' })
  } finally {
    saving.value = false
  }
}

function print() {
  if (!sheet.value) return
  try { printSheet(sheet.value) }
  catch (reason) { uni.showToast({ title: friendlyError(reason, '打印失败'), icon: 'none' }) }
}

onBeforeUnmount(() => {
  disposed = true
  closeCamera()
  for (const path of [source.value?.path, photo.value?.path, sheet.value?.path, matte.value]) releasePortraitPath(path)
})
onShareAppMessage(() => ({ title: `${APP_NAME} · 证件照制作`, path: '/packages/office/id-photo', imageUrl: friendShareImage() }))
onShareTimeline(() => ({ title: `${APP_NAME} · 证件照制作`, imageUrl: timelineShareImage() }))
</script>

<style scoped lang="scss" src="./id-photo.scss"></style>
