<template>
  <view class="shell">
    <NavigationBar :title="tool?.title ?? '文件工具'" />
    <scroll-view class="page-scroll" scroll-y>
      <view class="workbench">
        <view class="office-hero">
          <image :src="tool?.iconImage" mode="aspectFit" />
          <view><text class="headline">{{ tool?.title }}</text><text class="gold-muted">{{ tool?.desc }}</text></view>
          <text class="gold-tag">{{ online ? '在线转换' : '本地处理' }}</text>
        </view>
        <view class="gold-card">
          <view class="card-head"><text>输入文件</text><text v-if="files.length" class="gold-muted">{{ files.length }} / {{ limit }}</text></view>
          <view v-for="(file, index) in files" :key="file.path" class="input-file">
            <image v-if="useImage" class="thumb" :src="file.path" mode="aspectFill" />
            <view class="file-copy"><text>{{ file.name }}</text><text class="gold-muted">{{ bytes(file.size) }}</text></view>
            <text v-if="index" class="reorder" @tap="moveUp(index)">↑</text>
            <text class="reorder" @tap="remove(index)">×</text>
          </view>
          <view class="file-picker" @tap="pick">{{ files.length && limit === 1 ? '更换' : '＋ 选择' }}{{ useImage ? (mode === 'image-format' ? '图片（常见格式）' : '图片（JPG、JPEG、PNG）') : useVideo ? '视频' : mode.startsWith('pdf-') ? ' PDF 文件' : mode === 'word-pdf' ? ' Word 文件' : '文件' }}</view>
        </view>
        <view v-if="showOptions" class="gold-card">
          <view class="card-head">转换设置</view>
          <label v-if="mode === 'pdf-split' || mode === 'pdf-images'" class="gold-field">
            <text>页码</text><input v-model="range" :placeholder="mode === 'pdf-split' ? '例如 1,3-5' : '留空转换全部'" />
          </label>
          <view v-if="mode === 'id-photo'" class="gold-field"><text>照片尺寸</text><picker :range="sizeLabels" :value="sizeIndex" @change="selectSize"><text>{{ sizeLabels[sizeIndex] }} ›</text></picker></view>
          <view v-if="useImage && ['image-format', 'id-photo', 'collage'].includes(mode)" class="gold-field">
            <text>输出格式</text><view class="options"><text v-for="value in formats" :key="value" :class="['gold-tag', { active: format === value }]" @tap="format = value">{{ value.toUpperCase() }}</text></view>
          </view>
          <template v-if="mode === 'video-gif' || (isWeb && mode === 'video-trim')">
            <label class="gold-field"><text>开始（秒）</text><input v-model="start" type="digit" placeholder="0" /></label>
            <label class="gold-field"><text>结束（秒）</text><input v-model="end" type="digit" placeholder="输入时间" /></label>
          </template>
          <text v-if="mode === 'video-trim'" class="gold-muted">{{ isWeb ? '填写起止时间，在浏览器内生成片段；输出格式由浏览器决定。' : '在微信视频编辑器中拖动两端选择片段，确认后保存为 MP4。' }}</text>
          <text v-if="mode === 'video-gif'" class="gold-muted">片段最长 12 秒，仅在本地处理。</text>
          <text v-if="mode === 'word-pdf'" class="gold-muted">{{ onlineWord ? '在线转换尽量保留原文档的排版、图片和表格；确认后才会上传。' : '本地转换不上传，适合只需导出 DOCX 正文；不会保留原版式、图片和表格。' }}</text>
          <view v-if="mode === 'word-pdf' && serviceReady" class="options word-options">
            <text v-if="!legacyWord" :class="['gold-tag',{ active: !onlineWord }]" @tap="exactWord = false">本地正文</text>
            <text :class="['gold-tag',{ active: onlineWord }]" @tap="exactWord = true">在线原版式</text>
          </view>
          <view v-if="mode === 'word-pdf' && onlineWord && !legacyWord && serviceReady" class="word-options">
            <view class="options">
              <text :class="['gold-tag',{ active: stableWord }]" @tap="stableWord = true">修正空格对齐</text>
              <text :class="['gold-tag',{ active: !stableWord }]" @tap="stableWord = false">按原稿转换</text>
            </view>
            <text class="gold-muted">仅修正用大量空格对齐的行末日期，不修改原文件。关闭可按原稿直接转换。</text>
          </view>
          <view v-if="mode === 'pdf-word'" class="word-options">
            <view class="options">
              <text :class="['gold-tag',{ active: pdfWordLayout === 'editable' }]" @tap="pdfWordLayout = 'editable'">可编辑排版</text>
              <text :class="['gold-tag',{ active: pdfWordLayout === 'visual' }]" @tap="pdfWordLayout = 'visual'">原样页面</text>
            </view>
            <text class="gold-muted">{{ pdfWordLayout === 'editable' ? '尽量保留文字位置、字号、对齐和独立图片。复杂表格及图形不保证还原；扫描件可选原样页面。' : '把每页完整放入 Word，适合保留图片、线条和版式；文字不能直接编辑，每次最多 30 页。' }}</text>
          </view>
        </view>
        <view v-if="online && !serviceReady" class="gold-card gold-muted">此工具需要在线转换服务，当前站点尚未配置。</view>
        <view v-if="error" class="gold-card error">{{ error }}</view>
        <button class="gold-primary process-button" :disabled="busy || !files.length || (online && !serviceReady)" :loading="busy" @tap="run">{{ busy ? '正在处理…' : '开始处理' }}</button>
        <view v-if="result" class="gold-card">
          <view class="card-head">处理结果</view>
          <image v-if="useResultImage && resultUrl" class="result-image" :src="resultUrl" mode="aspectFit" @tap="preview" />
          <text class="result-name">{{ result.name }}</text>
          <text class="gold-muted">已存入「我的文件」 · {{ bytes(result.size) }}</text>
          <view class="options result-actions">
            <text class="gold-tag" @tap="preview">{{ useResultVideo ? '预览视频' : '打开结果' }}</text>
            <text class="gold-tag" @tap="share">{{ isWeb ? '下载文件' : '发送文件' }}</text>
            <text v-if="!isWeb && (useResultImage || useResultVideo)" class="gold-tag" @tap="album">存入相册</text>
          </view>
          <video v-if="showVideo && resultUrl" :src="resultUrl" controls class="result-video" />
        </view>
        <view v-if="recognized !== null" class="gold-card">
          <view class="card-head">识别结果</view>
          <textarea v-model="recognized" class="gold-textarea" maxlength="-1" />
          <view class="result-actions"><text class="gold-tag" @tap="copyText">复制文字</text></view>
        </view>
      </view>
    </scroll-view>
    <canvas id="officeCanvas" type="2d" class="work-canvas" />
  </view>
</template>
<script setup lang="ts">
import { computed, ref } from 'vue'
import { onLoad, onUnload } from '@dcloudio/uni-app'
import NavigationBar from '@/components/NavigationBar/index.vue'
import { toolById } from '@/utils/gold-catalog'
import { ensurePrivacyAuthorize, saveImageToAlbum, saveVideoToAlbum } from '@/utils/image-save'
import { chooseImages } from '@/utils/image-picker'
import { decodeBase64, friendlyError, isCancel, openFile, saveBytes, saveTemp, shareFile, type InputFile } from '@/utils/files'
import { MAX_LOCAL_IMAGE_BYTES } from '@/utils/canvas'
import { type LocalFile } from '@/utils/local-data'
import { wxAsync } from '@/utils/wechat'
import { chooseWebFiles, isWeb, releaseWebUrl, webPreviewUrl } from '@/utils/web-files'
// #ifdef H5
import { readWebVideoMetadata } from '@/utils/web-video'
// #endif
import { convertOnline, isServiceReady } from './service'
import { trimVideo, videoGif } from './video'
import { copyPdf, imageOutput, picturesPdf, wordPdf, zipFiles } from './local'

const serviceReady = computed(() => isServiceReady())
const files = ref<InputFile[]>([])
const mode = ref('')
const tool = computed(() => toolById(mode.value))
const exactWord = ref(isWeb && serviceReady.value)
const stableWord = ref(false)
const pdfWordLayout = ref<'editable' | 'visual'>('editable')
const range = ref('')
const start = ref('0')
const end = ref('')
const formats = ['jpg', 'png'] as const
const format = ref<(typeof formats)[number]>('jpg')
const sizes = [[295, 413], [413, 579], [390, 567]]
const sizeLabels = ['一寸 · 295 × 413', '二寸 · 413 × 579', '小二寸 · 390 × 567']
const sizeIndex = ref(0)
const busy = ref(false)
const error = ref('')
const result = ref<LocalFile | null>(null)
const resultUrl = ref('')
const recognized = ref<string | null>(null)
const showVideo = ref(false)
const useImage = computed(() => ['images-pdf', 'image-format', 'id-photo', 'collage', 'ocr'].includes(mode.value))
const useVideo = computed(() => mode.value.startsWith('video-'))
const useResultImage = computed(() => /\.(?:png|jpe?g|gif)$/i.test(result.value?.name ?? ''))
const useResultVideo = computed(() => /\.(?:mp4|mov|webm)$/i.test(result.value?.name ?? ''))
const legacyWord = computed(() => /\.doc$/i.test(files.value[0]?.name ?? ''))
const onlineWord = computed(() => legacyWord.value || exactWord.value)
const online = computed(() => ['pdf-images', 'pdf-word', 'ocr'].includes(mode.value) || (mode.value === 'word-pdf' && onlineWord.value))
const showOptions = computed(() => ['pdf-split', 'pdf-images', 'image-format', 'id-photo', 'collage', 'word-pdf', 'pdf-word'].includes(mode.value) || useVideo.value)
const limit = computed(() => ['images-pdf', 'pdf-merge', 'zip', 'collage'].includes(mode.value) ? 9 : 1)
const bytes = (n: number) => n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.ceil(n / 1024) + ' KB'
onLoad(query => {
  if (query?.mode === 'id-photo') {
    uni.redirectTo({ url: '/packages/office/id-photo' })
    return
  }
  mode.value = query?.mode || ''
})
let unloaded = false
onUnload(() => {
  unloaded = true
  for (const file of files.value) releaseWebUrl(file.path)
  releaseWebUrl(resultUrl.value)
})

function resetResult() {
  releaseWebUrl(resultUrl.value)
  resultUrl.value = ''
  error.value = ''; result.value = null; recognized.value = null; showVideo.value = false
}
async function setResult(file: LocalFile) {
  if (unloaded) return
  result.value = file
  if (!isWeb || /\.(?:png|jpe?g|gif|webp|mp4|mov|webm)$/i.test(file.name)) {
    const url = await webPreviewUrl(file.path)
    if (unloaded || result.value?.path !== file.path) releaseWebUrl(url)
    else resultUrl.value = url
  }
}
function selectSize(event: { detail: { value: string | number } }) { sizeIndex.value = Number(event.detail.value) }
function moveUp(index: number) {
  if (busy.value || index < 1) return
  const next = files.value.slice()
  const [moved] = next.splice(index, 1)
  next.splice(index - 1, 0, moved)
  files.value = next
  resetResult()
}
function remove(index: number) {
  if (busy.value) return
  releaseWebUrl(files.value[index]?.path)
  files.value = files.value.filter((_, position) => position !== index)
  resetResult()
}
async function pick() {
  if (busy.value) return
  const count = limit.value === 1 ? 1 : limit.value - files.value.length
  if (!count) return uni.showToast({ title: '已达到文件数量上限', icon: 'none' })
  error.value = ''
  let selected: InputFile[] = []
  let kept = false
  try {
    if (useImage.value) {
      selected = (await chooseImages({ count, allowOtherFormats: mode.value === 'image-format' })).map((item, i) => ({
        name: item.name ?? '图片 ' + (files.value.length + i + 1),
        path: item.tempFilePath, size: item.size,
      }))
    } else if (isWeb) {
      const accept = useVideo.value ? 'video/*,.mp4,.mov,.webm,.m4v' : mode.value.startsWith('pdf-') ? '.pdf' : mode.value === 'word-pdf' ? '.docx,.doc' : undefined
      selected = await chooseWebFiles({ count, accept })
    } else if (useVideo.value) {
      await ensurePrivacyAuthorize()
      const res = await wxAsync<WechatMiniprogram.ChooseMediaSuccessCallbackResult>('chooseMedia', {
        count: 1, mediaType: ['video'], sourceType: ['album'], sizeType: ['original'],
      })
      const item = res.tempFiles[0] as WechatMiniprogram.MediaFile
      selected = [{ name: '选中视频', path: item.tempFilePath, size: item.size }]
      if ('duration' in item) end.value = String(Math.min(Number(item.duration), mode.value === 'video-gif' ? 12 : 60))
    } else {
      await ensurePrivacyAuthorize()
      const extension = mode.value.startsWith('pdf-') ? ['pdf'] : mode.value === 'word-pdf' ? ['docx', 'doc'] : undefined
      const res = await wxAsync<WechatMiniprogram.ChooseMessageFileSuccessCallbackResult>('chooseMessageFile', {
        count, type: 'file', ...(extension ? { extension } : {}),
      })
      selected = res.tempFiles.map(item => ({ name: item.name, path: item.path, size: item.size }))
    }
    if (!selected.length || unloaded) return
    const next = limit.value === 1 ? selected : [...files.value, ...selected]
    if (useImage.value && selected.some(file => file.size > MAX_LOCAL_IMAGE_BYTES)) {
      throw new Error('单张图片不能超过 12 MB')
    }
    if (next.reduce((sum, file) => sum + file.size, 0) > 32 * 1024 * 1024) throw new Error('每次最多处理 32 MB 文件')
    if (mode.value === 'word-pdf' && /\.doc$/i.test(selected[0].name) && !serviceReady.value) {
      throw new Error('旧版 .doc 需要在线转换服务。当前可选 .docx 进行本地转换。')
    }
    resetResult()
    if (limit.value === 1) for (const file of files.value) releaseWebUrl(file.path)
    files.value = next
    kept = true
    // #ifdef H5
    if (isWeb && ['video-trim', 'video-gif'].includes(mode.value)) {
      start.value = '0'
      end.value = ''
      const path = selected[0].path
      try {
        const info = await readWebVideoMetadata(path)
        if (!unloaded && files.value[0]?.path === path && !end.value) {
          end.value = (Math.floor(Math.min(info.duration, mode.value === 'video-gif' ? 12 : 600) * 1000) / 1000).toString()
        }
      } catch {
        // The local GIF workflow validates decoding again when generation starts.
      }
    }
    // #endif
  } catch (e) { if (!isCancel(e)) error.value = friendlyError(e) }
  finally { if (!kept) for (const file of selected) releaseWebUrl(file.path) }
}
async function run() {
  if (busy.value || !files.value.length) return
  resetResult()
  busy.value = true
  const id = mode.value
  const [first] = files.value
  try {
    if (online.value) {
      if (['video-trim', 'video-gif'].includes(id) && (!end.value || Number(end.value) <= Number(start.value))) throw new Error('结束时间必须晚于开始时间')
      const settings = { original: first.name, range: range.value, start: start.value, end: end.value }
      const layout = id === 'pdf-word' ? pdfWordLayout.value : id === 'word-pdf' ? (stableWord.value ? 'stable' : 'original') : ''
      const data = await convertOnline(id, first, layout ? { ...settings, layout } : settings)
      if (!data) return
      if (typeof data.text === 'string') {
        if (!data.text.trim()) throw new Error('未识别到文字，请上传更清晰的图片')
        recognized.value = data.text
      }
      else if (data.data && data.name) {
        const name = data.name.replace(/[^\w.\-\u4e00-\u9fa5]/g, '_')
        await setResult(await saveBytes(name, decodeBase64(data.data)))
      } else throw new Error('转换服务未返回结果')
    } else if (id === 'video-trim') {
      const trimmed = await trimVideo(first.path, Number(start.value), end.value ? Number(end.value) : undefined)
      try { await setResult(await saveTemp(trimmed.name || '视频裁剪.mp4', trimmed.tempFilePath)) }
      finally { releaseWebUrl(trimmed.tempFilePath) }
    } else if (id === 'video-gif') {
      await setResult(await saveBytes('视频转动图.gif', await videoGif(first.path, Number(start.value), Number(end.value))))
    } else if (id === 'word-pdf') {
      if (!/\.docx$/i.test(first.name)) throw new Error('本地 Word 转 PDF 支持 .docx')
      await setResult(await saveBytes('Word转PDF.pdf', await wordPdf(first)))
    } else if (id === 'images-pdf') {
      await setResult(await saveBytes('图片转PDF.pdf', await picturesPdf(files.value)))
    } else if (id === 'pdf-merge') {
      if (files.value.length < 2) throw new Error('请选择至少两份 PDF')
      await setResult(await saveBytes('合并.pdf', await copyPdf(files.value)))
    } else if (id === 'pdf-split') {
      await setResult(await saveBytes('拆分.pdf', await copyPdf(files.value, range.value)))
    } else if (id === 'zip') {
      await setResult(await saveBytes('文件压缩.zip', await zipFiles(files.value)))
    } else {
      if (id === 'collage' && files.value.length < 2) throw new Error('请选择至少两张图片')
      const path = await imageOutput(id, files.value, format.value, sizes[sizeIndex.value])
      try { await setResult(await saveTemp((tool.value?.title || '图片') + '.' + format.value, path)) }
      finally { releaseWebUrl(path) }
    }
  } catch (e) { if (!isCancel(e)) error.value = friendlyError(e) }
  finally { busy.value = false }
}
async function preview() {
  if (!result.value) return
  if (useResultVideo.value) { showVideo.value = !showVideo.value; return }
  try { await openFile(result.value) } catch (e) { if (!isCancel(e)) error.value = friendlyError(e) }
}
async function share() {
  if (!result.value) return
  try { await shareFile(result.value) } catch (e) { if (!isCancel(e)) error.value = friendlyError(e) }
}
async function album() {
  if (!result.value) return
  try {
    if (useResultVideo.value) await saveVideoToAlbum({ filePath: result.value.path })
    else await saveImageToAlbum({ filePath: result.value.path })
    uni.showToast({ title: '已保存到相册', icon: 'success' })
  } catch (e) {
    if (!(e as { handled?: boolean } | undefined)?.handled && !isCancel(e)) {
      error.value = friendlyError(e, '保存失败，请重试')
    }
  }
}
function copyText() { if (recognized.value) uni.setClipboardData({ data: recognized.value }) }
</script>
<style scoped>
.workbench { padding:14px 14px 32px; display:flex; flex-direction:column; gap:12px; }
.office-hero { position:relative; padding:17px 13px; display:flex; align-items:center; gap:11px; border-radius:20px; background:linear-gradient(120deg,#cbf4ff,#d4e2ff,#e1d8ff); }
.office-hero image { width:49px;height:49px; flex:none; }
.office-hero .gold-tag { margin-left:auto; white-space:nowrap; padding:4px 6px; }
.headline { display:block; font-size:19px; font-weight:850; color:#10266b; }
.card-head { display:flex; align-items:center; justify-content:space-between; font-weight:750; margin-bottom:11px; }
.input-file { display:flex; gap:8px; align-items:center; padding:6px 0; min-height:42px; border-bottom:1px solid #eaf0fa; }
.file-copy { flex:1; min-width:0; display:flex; flex-direction:column; font-size:13px; overflow-wrap:anywhere; }
.thumb { width:43px;height:43px;border-radius:8px; }
.reorder { font-size:22px;color:#3275ef; min-width:25px; text-align:center; }
.file-picker { margin-top:9px; padding:13px; text-align:center; border:1px dashed #8bbbf8; border-radius:14px; color:#286adb; background:#f1f8ff; font-size:14px; font-weight:750; }
.gold-field { justify-content:space-between; }
.options { display:flex; flex-wrap:wrap; gap:6px; }
.options .active { background:#377efb;color:#fff; }
.word-options { margin-top:8px; }
.error { color:#aa3447; font-size:13px; }
.process-button {
  width:100%;
  min-height:42px;
  margin:0;
  padding:11px 16px;
  border-radius:10px;
  font-size:14px;
  line-height:20px;
}
.process-button::after { border:0; }
.result-name { display:block; font-weight:700; }
.result-image, .result-video { width:100%; height:205px; border-radius:12px; }
.result-actions { margin-top:11px; }
.work-canvas { width:16px;height:16px;position:fixed;top:0;left:-9999px;pointer-events:none; }
</style>
