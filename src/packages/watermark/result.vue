<template>
  <view class="shell sky-page">
    <NavigationBar title="解析结果" scene="blue" />
    <scroll-view class="page-scroll" scroll-y>
      <view v-if="result" class="result-body">
        <view class="gold-card result-header">
          <image src="/static/design/glyph-check_circle-cyan.png" mode="aspectFit" />
          <view><text class="strong">{{ result.publicDelivery ? '已找到公开视频' : '解析成功' }}</text><text class="gold-muted">{{ gallery ? '图集 · ' + result.items.length + ' 张' : result.title }}</text></view>
          <text class="gold-tag" @tap="openWatermarkHelp('faq')">常见问题</text>
        </view>
        <view class="gold-card media-card">
          <view v-if="!gallery" class="result-tabs">
            <text v-for="item in tabs" :key="item.id" :class="{ active: tab === item.id }" @tap="changeTab(item.id)">{{ item.title }}</text>
          </view>
          <text v-if="tab === 'title'" class="caption" selectable>{{ result.title }}</text>
          <video v-else-if="asset?.kind === 'video'" :key="asset.url" class="media" :src="asset.url" :poster="result.cover?.url" controls />
          <image v-else-if="asset" class="media" :src="asset.url" mode="aspectFit" @tap="preview" />
          <view v-else class="empty-cover">此结果暂无封面</view>
          <view v-if="tab === 'video'" class="media-pager">
            <button class="secondary" :disabled="index === 0" @tap="move(-1)">上一个</button>
            <text>{{ index + 1 }} / {{ result.items.length }}</text>
            <button class="secondary" :disabled="index >= result.items.length - 1" @tap="move(1)">下一个</button>
          </view>
        </view>
        <view class="result-actions">
          <button class="secondary" :disabled="tab !== 'title' && !asset" @tap="copy">{{ copyLabel }}</button>
          <button v-if="tab !== 'title'" class="gold-primary" :loading="saving" :disabled="saving || !asset" @tap="save">{{ saveLabel }}</button>
        </view>
        <text v-if="message" class="result-message" :class="{ failed }">{{ message }}</text>
        <view class="result-actions"><button class="secondary" @tap="home">返回到首页</button><button class="secondary" @tap="retry">继续解析</button></view>
        <text class="gold-muted">{{ result.publicDelivery ? '这是分享页提供的视频，可能仍含水印。' : '请处理自有或已获授权的内容。' }}</text>
      </view>
      <view v-else class="gold-empty">解析记录已失效，请返回后重新解析。</view>
    </scroll-view>
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import NavigationBar from '@/components/NavigationBar/index.vue'
import { friendlyError, isCancel, saveTemp } from '@/utils/files'
import { ensureAlbumPermission, saveImageToAlbum, saveVideoToAlbum } from '@/utils/image-save'
import { openWatermarkHelp } from '@/utils/navigate'
import { downloadWebFile, isWeb, releaseWebUrl } from '@/utils/web-files'
// #ifdef H5
import { zipSync } from 'fflate'
import { readWebBlob } from '@/utils/web-files'
import { saveBytes } from '@/utils/files'
// #endif
import { downloadMedia, mediaHistory, type MediaAsset, type MediaResult } from './media'

const tabs = [{ id: 'video', title: '视频' }, { id: 'cover', title: '封面' }, { id: 'title', title: '标题' }] as const
type Tab = typeof tabs[number]['id']
const result = ref<MediaResult>()
const tab = ref<Tab>('video')
const index = ref(0)
const saving = ref(false)
const message = ref('')
const failed = ref(false)
const gallery = computed(() => !!result.value?.items.every(item => item.kind === 'image'))
const asset = computed(() => tab.value === 'cover' ? result.value?.cover : result.value?.items[index.value])
const copyLabel = computed(() => tab.value === 'title' ? '复制标题' : tab.value === 'cover' ? '复制封面链接' : gallery.value ? '复制图集链接' : (result.value?.publicDelivery ? '复制视频链接 ' : '复制无水印链接 ') + (index.value + 1))
const saveLabel = computed(() => (isWeb ? '下载' : '保存') + (tab.value === 'cover' ? '封面' : gallery.value ? (isWeb && (result.value?.items.length ?? 0) > 1 ? '图集 ZIP' : '图集') : '视频 ' + (index.value + 1)))
onLoad(query => { result.value = mediaHistory().find(item => item.id === query?.id) })
function changeTab(value: Tab) { if (!saving.value) { tab.value = value; message.value = '' } }
function move(direction: number) {
  if (saving.value || !result.value) return
  index.value = Math.max(0, Math.min(result.value.items.length - 1, index.value + direction))
  message.value = ''
}
function home() { uni.reLaunch({ url: '/pages/index/index' }) }
function retry() {
  const stack = getCurrentPages()
  const previous = stack[stack.length - 2]
  if (previous?.route === 'packages/watermark/index') uni.navigateBack()
  else uni.redirectTo({ url: '/packages/watermark/index?link=' + encodeURIComponent(result.value?.source ?? '') })
}
function copy() {
  const text = tab.value === 'title' ? result.value?.title : tab.value === 'video' && gallery.value ? result.value?.source : asset.value?.url
  if (text) uni.setClipboardData({ data: text })
}
function preview() {
  if (asset.value?.kind !== 'image') return
  const urls = tab.value === 'cover' ? [asset.value.url] : (result.value?.items ?? []).filter(item => item.kind === 'image').map(item => item.url)
  uni.previewImage({ current: asset.value.url, urls })
}
function nameFor(item: MediaAsset, number: number, isCover: boolean) {
  const extension = item.url.split(/[?#]/)[0].match(/\.(mp4|mov|webm|png|jpe?g|gif|webp)$/i)?.[1] ?? (item.kind === 'video' ? 'mp4' : 'jpg')
  return (isCover ? '视频封面' : (item.kind === 'video' ? '视频' : '图集图片') + number) + '.' + extension
}
async function save() {
  if (!result.value || !asset.value || saving.value) return
  const isCover = tab.value === 'cover'
  const items = !isCover && gallery.value ? result.value.items : [asset.value]
  let count = 0
  saving.value = true
  failed.value = false
  message.value = ''
  try {
    // #ifdef H5
    if (isWeb && gallery.value && items.length > 1) {
      const entries: Record<string, Uint8Array> = {}
      let total = 0
      for (const [i, item] of items.entries()) {
        const path = await downloadMedia(item, result.value.publicDelivery)
        try {
          const blob = await readWebBlob(path)
          total += blob.size
          if (total > 48 * 1024 * 1024) throw new Error('图集超过 48 MB，请按链接单独保存图片。')
          entries[nameFor(item, i + 1, false)] = new Uint8Array(await blob.arrayBuffer())
        } finally { releaseWebUrl(path) }
      }
      const file = await saveBytes('图集.zip', zipSync(entries, { level: 0 }))
      await downloadWebFile(file.path, file.name)
      message.value = '已开始下载图集 ZIP，文件也已存入「我的文件」。'
      return
    }
    // #endif
    await ensureAlbumPermission('打开权限后，就能把图片或视频保存到相册。')
    for (const item of items) {
      const path = await downloadMedia(item, result.value.publicDelivery)
      const name = nameFor(item, items.length === 1 ? index.value + 1 : count + 1, isCover)
      try {
        if (isWeb) await downloadWebFile(path, name)
        else if (item.kind === 'video') await saveVideoToAlbum({ filePath: path })
        else await saveImageToAlbum({ filePath: path })
        count += 1
        try { await saveTemp(name, path) }
        catch (error) { throw new Error((isWeb ? '已开始下载' : '已保存到相册') + '，写入「我的文件」失败。' + friendlyError(error)) }
      } finally {
        if (isWeb) setTimeout(() => releaseWebUrl(path), 60_000)
      }
    }
    message.value = isWeb ? '已开始下载，文件也已存入「我的文件」。' : '已保存到手机相册和「我的文件」。'
  } catch (error) {
    const reason = error as { handled?: boolean } | undefined
    if (isCancel(error)) return
    failed.value = true
    const messageText = reason?.handled
      ? '相册权限未开启，可查看「常见问题」。' : friendlyError(error, '保存失败，请重试')
    message.value = count && items.length > 1 ? '已保存 ' + count + ' 张。' + messageText : messageText
  } finally { saving.value = false }
}
</script>

<style scoped>
.result-body { display:flex; flex-direction:column; gap:10px; padding:14px 16px 30px; }
.result-header { display:flex; align-items:center; gap:8px; padding:11px; }
.result-header image { width:42px; height:42px; }
.result-header view { flex:1; min-width:0; }
.result-header view text { display:block; }
.strong { font-weight:800; }
.media-card { padding:10px; }
.result-tabs, .media-pager, .result-actions { display:flex; gap:7px; align-items:center; justify-content:space-between; }
.result-tabs { padding-bottom:8px; }
.result-tabs text, .secondary { flex:1; background:#edf3ff; color:#36568e; border-radius:10px; text-align:center; padding:7px 0; font-size:13px; }
.result-tabs .active { color:#fff; background:#387cf7; font-weight:750; }
.media { width:100%; height:210px; border-radius:12px; background:#e9f1ff; }
.media-pager { font-size:12px; margin-top:7px; }
.secondary { margin:0; line-height:1.6; min-height:38px; }
.secondary::after { border:0; }
.result-actions button { flex:1; margin:0; font-size:12px; }
.caption,.empty-cover { display:block; padding:28px 14px; color:#355586; background:#edf4ff; border-radius:10px; }
.result-message { font-size:12px; color:#146e51; }
.result-message.failed { color:#a43051; }
</style>
