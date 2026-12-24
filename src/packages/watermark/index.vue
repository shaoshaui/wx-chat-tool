<template>
  <view class="shell sky-page">
    <NavigationBar :title="fallback ? '备用去水印' : '去水印'" scene="blue" />
    <scroll-view class="page-scroll" scroll-y>
      <view class="wm-hero">
        <image class="wm-hero-art" :src="assetUrl(staticDir + 'watermark-hero.png')" mode="aspectFit" />
        <text class="wm-headline">{{ fallback ? '使用备用解析线路' : '视频与图集去水印' }}</text>
        <text class="wm-subtitle">{{ fallback ? '已带入上次链接，可编辑后重试' : '粘贴分享链接，解析后即可预览与保存' }}</text>
      </view>
      <view class="wm-content">
        <view class="gold-card link-card">
          <view class="wm-label"><image src="/static/design/glyph-link-violet.png" mode="aspectFit" /><text>分享链接</text></view>
          <view class="paste-field">
            <textarea v-model="input" placeholder="长按粘贴视频或图集链接" maxlength="2048" :disabled="busy" @input="error = ''" />
            <view class="paste" @tap="editLink">{{ input ? '× 清空' : '▣ 粘贴' }}</view>
          </view>
          <text v-if="error || busy" class="wm-status" :class="{ loading: busy }">{{ busy ? '正在解析链接，请稍候…' : error }}</text>
          <button class="gold-primary wm-submit" :disabled="busy" :loading="busy" @tap="parse">{{ busy ? '解析中…' : '✧ 开始去水印' }}</button>
        </view>
        <view class="wm-actions">
          <view class="wm-action" @tap="openRecords"><image src="/static/design/wm-record.png" mode="aspectFit" /><text>解析记录</text></view>
          <view class="wm-action" @tap="openBackup"><image src="/static/design/wm-backup.png" mode="aspectFit" /><text>备用去水印</text></view>
          <view class="wm-action" @tap="openWatermarkHelp('tutorial')"><image src="/static/design/wm-help.png" mode="aspectFit" /><text>使用教程</text></view>
          <button v-if="isWeb" class="wm-action" @tap="shareLink"><image src="/static/design/wm-share.png" mode="aspectFit" /><text>分享</text></button>
          <button v-else class="wm-action" open-type="share"><image src="/static/design/wm-share.png" mode="aspectFit" /><text>分享</text></button>
        </view>
        <view class="support-links">
          <view @tap="openWatermarkHelp('faq')">常见问题</view>
          <view v-if="last" @tap="openResult(last.id)">查看上次解析结果 ›</view>
        </view>
        <text class="wm-rights">内容版权归平台及作者所有。请处理自有或已获授权的内容。</text>
        <view v-if="adEnabled" class="gold-card ad-unit" @tap="openPromotion">
          <image :src="assetUrl(staticDir + 'ad.jpg')" mode="aspectFill" />
          <view><text>大麦演出 4 折起</text><text class="gold-muted">广告 · 大麦</text></view>
          <text class="gold-tag">立即购买</text>
        </view>
      </view>
    </scroll-view>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { onLoad, onShareAppMessage, onShareTimeline, onShow } from '@dcloudio/uni-app'
import NavigationBar from '@/components/NavigationBar/index.vue'
import { APP_NAME } from '@/utils/brand'
import { friendlyError } from '@/utils/files'
import { openWatermarkHelp } from '@/utils/navigate'
import { assetUrl } from '@/utils/public-assets'
import { isWeb } from '@/utils/web-files'
import { keepResult, mediaHistory, openResult, resolveMedia, type MediaResult } from './media'
import { randomWatermarkShare } from './watermark-share'

const staticDir = '/packages/watermark/static/'
const fallback = ref(false)
const input = ref('')
const error = ref('')
const busy = ref(false)
const last = ref<MediaResult>()
const promotionLink = import.meta.env.VITE_GOLD_PROMOTION_LINK || ''
const adEnabled = !isWeb && /^#小程序:\/\//.test(promotionLink)
function shareTitle() { return `${APP_NAME} · 视频与图集去水印` }
function shareTargetUrl() { return new URL('/packages/watermark/index', location.origin).href }
function shareLink() {
  const share = randomWatermarkShare(shareTitle())
  uni.setClipboardData({ data: [shareTitle(), share.description, shareTargetUrl()].join('\n') })
}
onShareAppMessage(() => {
  const share = randomWatermarkShare(shareTitle())
  return { title: share.title, path: '/packages/watermark/index', imageUrl: assetUrl(staticDir + 'watermark-share.png') }
})
onShareTimeline(() => {
  const share = randomWatermarkShare(shareTitle())
  return { title: share.title, imageUrl: assetUrl(staticDir + 'watermark-share.png') }
})
onShow(() => { last.value = mediaHistory()[0] })
onLoad(query => {
  fallback.value = query?.backup === '1'
  input.value = query?.link || ''
})
async function editLink() {
  if (busy.value) return
  error.value = ''
  if (input.value) { input.value = ''; return }
  try { input.value = isWeb ? await navigator.clipboard.readText() : (await uni.getClipboardData()).data }
  catch { error.value = isWeb ? '未能读取剪贴板，请在输入框手动粘贴。' : '未能读取剪贴板，请长按输入框粘贴。' }
}
function openRecords() { uni.navigateTo({ url: '/packages/watermark/records' }) }
function openBackup() {
  if (busy.value) return
  if (fallback.value) {
    uni.showToast({ title: '当前已是备用线路', icon: 'none' })
    return
  }
  uni.navigateTo({ url: '/packages/watermark/index?backup=1&link=' + encodeURIComponent(input.value) })
}
function openPromotion() { if (typeof wx !== 'undefined' && adEnabled) wx.navigateToMiniProgram({ shortLink: promotionLink }) }
async function parse() {
  if (busy.value) return
  error.value = ''
  busy.value = true
  try {
    const result = await resolveMedia(input.value, fallback.value)
    keepResult(result)
    last.value = result
    openResult(result.id)
  } catch (e) { error.value = friendlyError(e) }
  finally { busy.value = false }
}
</script>

<style scoped>
.wm-hero { padding:0 10px 18px; text-align:center; }
.wm-hero-art { display:block; width:100%; height:158px; }
.wm-headline,.wm-subtitle { display:block; }
.wm-headline { color:#151d4a; font-size:24px; font-weight:850; }
.wm-subtitle { margin-top:5px; color:#46608a; font-size:13px; }
.wm-content { display:flex; flex-direction:column; gap:10px; padding:0 16px calc(24px + env(safe-area-inset-bottom)); }
.link-card { padding:14px; }
.wm-label { display:flex; align-items:center; gap:6px; color:#18224e; font-size:16px; font-weight:800; }
.wm-label image { width:22px; height:22px; }
.paste-field { display:flex; align-items:center; gap:7px; margin:10px 0; padding:7px 8px; background:#f0f3ff; border:1px solid #e1e7fe; border-radius:13px; }
.paste-field textarea { flex:1; min-height:34px; height:38px; font-size:12px; padding:6px; }
.paste { padding:7px 9px; font-size:12px; font-weight:750; color:#335ac7; background:#e2e8fd; border-radius:10px; }
.wm-submit { margin:9px 0 0; width:100%; border-radius:13px; line-height:1.5; }
.wm-status { display:block; color:#a43852; font-size:12px; }
.wm-status.loading { color:#385aa4; }
.wm-actions { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:6px; }
.wm-action { display:flex; flex-direction:column; align-items:center; justify-content:center; gap:4px; margin:0; padding:7px 0; border-radius:13px; background:#fff; min-height:63px; box-shadow:0 5px 11px #5360a914; font-size:11px; line-height:1.4; color:#1e2d53; font-weight:700; }
.wm-action::after { border:0; }
.wm-action image { width:34px; height:34px; }
.support-links { display:flex; gap:7px; font-size:12px; color:#3d5a9b; }
.support-links view { flex:1; padding:8px; text-align:center; border-radius:9px; background:#e9edff; }
.wm-rights { color:#596b91; font-size:11px; line-height:1.55; }
.ad-unit { display:flex; align-items:center; gap:8px; padding:7px; font-size:12px; }
.ad-unit image { width:54px; height:37px; border-radius:6px; }
.ad-unit view { flex:1; }
.ad-unit text { display:block; }
</style>
