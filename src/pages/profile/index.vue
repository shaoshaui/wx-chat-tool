<template>
  <view class="shell sky-page" :class="{ 'sky-page--planet': mode !== 'login' }">
    <NavigationBar :title="title" :scene="mode === 'login' ? 'profile' : 'planet'" />
    <scroll-view class="page-scroll" scroll-y>
      <view class="profile-page">
        <template v-if="mode === 'recent'">
          <view v-if="entries.length" class="section-op"><text class="gold-tag" @tap="clear">清空记录</text></view>
          <ToolList v-if="entries.length" :tools="entries" @open="openTool" />
          <view v-else class="gold-card gold-empty">暂无使用记录</view>
          <button class="secondary" @tap="navigate('/packages/watermark/records')">查看去水印解析记录</button>
        </template>
        <template v-else-if="mode === 'files'">
          <view v-if="videoFile" class="gold-card stored">
            <text class="stored-name">{{ videoFile.name }}</text>
            <video class="file-video" :src="videoFile.path" controls />
            <text class="gold-tag" @tap="closePreview">关闭预览</text>
          </view>
          <view v-for="file in files" :key="file.path" class="gold-card stored">
            <text class="stored-name">{{ file.name }}</text><text class="gold-muted">{{ dateLabel(file) }}</text>
            <view class="section-op"><text class="gold-tag" @tap="fileAction(file, 'open')">打开</text><text class="gold-tag" @tap="fileAction(file, 'share')">{{ isWeb ? '下载' : '发送' }}</text><text class="gold-tag" @tap="fileAction(file, 'remove')">删除</text></view>
          </view>
          <view v-if="!files.length" class="gold-card gold-empty">
            <text>还没有文件</text>
            <text class="gold-muted">工具保存后的文件会显示在这里。</text>
            <button class="secondary files-empty-action" @tap="openWatermarkTool">去解析</button>
          </view>
        </template>
        <template v-else-if="mode === 'feedback'">
          <view class="helper-hero"><text>联系客服</text><text class="gold-muted">微信小程序中可以直接进入客服会话</text></view>
          <view class="gold-card content feedback-notice">
            <template v-if="isWeb">
              <text class="stored-name">请在微信小程序中反馈问题</text>
              <text class="gold-muted">当前网页无法直接打开小程序客服，请在微信中搜索「{{ APP_NAME }}」后进入客服中心。</text>
              <button class="gold-primary" @tap="copyMiniName">复制小程序名称</button>
            </template>
            <!-- #ifdef MP-WEIXIN -->
            <template v-else>
              <text class="stored-name">问题反馈</text>
              <text class="gold-muted">点击后直接进入微信小程序客服会话。</text>
              <button class="gold-primary" open-type="contact">联系客服</button>
            </template>
            <!-- #endif -->
          </view>
        </template>
        <view v-else-if="mode === 'share'" class="gold-card share-card">
          <view class="share-preview">
            <image class="share-image" :src="sharePreview" mode="aspectFill" />
          </view>
          <view class="share-actions">
            <button v-if="isWeb" class="gold-primary share-action" @tap="shareSite">分享网页版</button>
            <button v-else class="gold-primary share-action" open-type="share">分享给好友</button>
            <button class="secondary share-action" @tap="copyShare">{{ isWeb ? '复制文案和链接' : '复制分享文案' }}</button>
          </view>
        </view>
        <view v-else-if="mode === 'public' && publicTool" class="gold-card content">
          <image class="profile-emblem" :src="publicTool.iconImage" mode="aspectFit" />
          <text class="stored-name">{{ publicTool.title }}</text><text class="gold-muted">{{ publicTool.desc }}</text>
          <button class="gold-primary" @tap="openPublic">{{ isWeb ? '打开官方服务网站' : '打开微信小程序' }}</button>
          <text v-if="isWeb" class="gold-muted">部分个人业务需要在官方站点登录或在官方客户端办理。</text>
        </view>
        <!-- #ifdef MP-WEIXIN -->
        <view v-else-if="mode === 'login'" class="gold-card content login-card">
          <image class="profile-emblem avatar" :src="brandAvatar" mode="aspectFill" />
          <text class="stored-name">{{ accountName }}</text>
          <text v-if="connecting" class="gold-muted">正在验证微信身份…</text>
          <button v-else-if="!connected" class="secondary" @tap="connectAccount">重试微信登录</button>
          <form v-else class="nickname-form" @submit="submitNickname">
            <text class="gold-muted">已连接微信账号。你可以手动填写昵称，保存在「我的」中显示。</text>
            <input name="nickname" type="text" class="nickname-input" :value="sessionNickname" maxlength="32" confirm-type="done" placeholder="点击填写昵称" />
            <button class="gold-primary" form-type="submit" :loading="savingNickname" :disabled="savingNickname">保存昵称</button>
          </form>
          <text v-if="accountError" class="account-error">{{ accountError }}</text>
          <button class="secondary" @tap="back">{{ connected ? '返回' : '以访客身份继续' }}</button>
        </view>
        <!-- #endif -->
        <view v-else class="gold-card content">
          <text class="stored-name">{{ title }}</text>
          <text class="gold-muted">{{ info }}</text>
          <!-- #ifdef MP-WEIXIN -->
          <button v-if="mode === 'help'" class="secondary" open-type="contact">联系客服</button>
          <!-- #endif -->
          <!-- #ifndef MP-WEIXIN -->
          <button v-if="mode === 'help'" class="secondary" @tap="navigate('/pages/profile/index?mode=feedback')">问题反馈</button>
          <!-- #endif -->
        </view>
      </view>
    </scroll-view>
  </view>
</template>
<script setup lang="ts">
import { computed, ref } from 'vue'
import { onLoad, onShareAppMessage, onShareTimeline, onShow, onUnload } from '@dcloudio/uni-app'
import NavigationBar from '@/components/NavigationBar/index.vue'
import ToolList from '@/components/ToolList.vue'
import { APP_NAME, APP_TAGLINE } from '@/utils/brand'
import { toolById, visibleToolById, type GoldTool } from '@/utils/gold-catalog'
import { openTool } from '@/utils/navigate'
import { localFiles, recentTools, removeFile, clearRecent, type LocalFile } from '@/utils/local-data'
import { friendlyError, isCancel, openFile, shareFile } from '@/utils/files'
import { friendShareImage, shareSpec, shareTimelineSpec, webShareImage } from '@/utils/share'
import { isWeb, releaseWebUrl, shareWebPage, webPreviewUrl, webShareText } from '@/utils/web-files'
// #ifdef MP-WEIXIN
import { ensureSession, saveAccountNickname, sessionNickname } from '@/utils/feature-api'
import { assetUrl } from '@/utils/public-assets'
// #endif

const mode = ref('')
const feedback = ref('')
const feedbackType = ref(0)
const sending = ref(false)
const receipt = ref('')
const publicTool = ref<GoldTool>()
const titles: Record<string, string> = { recent: '使用记录', files: '我的文件', help: '客服中心', feedback: '问题反馈', login: '微信账号', vip: '会员专享', share: isWeb ? '分享网页版' : '分享小程序' }
const descriptions: Record<string, string> = { login: '请在微信小程序中管理微信账号。', vip: '会员权益与开通入口待接入。', help: '将使用中遇到的问题反馈给我们。' }
const sharePreview = isWeb ? webShareImage() : friendShareImage()
const title = computed(() => publicTool.value?.title ?? titles[mode.value] ?? '我的')
const info = computed(() => descriptions[mode.value] ?? '')
const entries = ref<GoldTool[]>([])
const files = ref<LocalFile[]>([])
const videoFile = ref<LocalFile | null>(null)
let previewRequest = 0
function closePreview() {
  previewRequest++
  releaseWebUrl(videoFile.value?.path)
  videoFile.value = null
}
onUnload(closePreview)
const feedbackTypes = ['功能异常', '去水印', '使用建议', '其他问题']
const feedbackKey = 'gold:feedback-draft'
const endpoint = String(import.meta.env.VITE_GOLD_FEEDBACK_URL || '')
function copyMiniName() { uni.setClipboardData({ data: APP_NAME }) }
onLoad(query => {
  mode.value = query?.mode === 'favorites' ? 'recent' : query?.mode ?? ''
  // #ifdef MP-WEIXIN
  if (mode.value === 'login') void connectAccount()
  // #endif
  if (mode.value === 'public' && query?.tool) publicTool.value = toolById(query.tool)
  if (mode.value !== 'feedback') return
  const stored = uni.getStorageSync(feedbackKey)
  feedback.value = stored?.description ?? (typeof uni.getStorageSync('gold:feedback') === 'string' ? uni.getStorageSync('gold:feedback') : '')
  const storedType = typeof stored?.type === 'string'
    ? stored.type.replace(/^视频(?=去水印$)/, '')
    : stored?.type
  feedbackType.value = Math.max(0, feedbackTypes.indexOf(storedType))
})
onShareAppMessage(shareSpec)
onShareTimeline(shareTimelineSpec)
onShow(() => {
  entries.value = recentTools().map(visibleToolById).filter((tool): tool is GoldTool => !!tool)
  files.value = localFiles()
})
function openWatermarkTool() {
  const tool = toolById('video-watermark')
  if (tool) openTool(tool)
}
const navigate = (url: string) => uni.navigateTo({ url })
// #ifdef MP-WEIXIN
const brandAvatar = assetUrl('/static/design/sky-logo.jpg')
const connecting = ref(false)
const connected = ref(false)
const accountName = computed(() => {
  if (sessionNickname.value) return sessionNickname.value
  if (connecting.value) return '微信账号'
  return connected.value ? '微信用户' : `${APP_NAME} · 访客`
})
const savingNickname = ref(false)
const accountError = ref('')
const back = () => {
  if (getCurrentPages().length > 1) uni.navigateBack()
  else uni.reLaunch({ url: '/pages/index/index?tab=profile' })
}
async function connectAccount() {
  if (connecting.value) return
  connecting.value = true
  accountError.value = ''
  try {
    await ensureSession()
    connected.value = true
  } catch (reason) {
    connected.value = false
    accountError.value = (reason as Error).message
  } finally { connecting.value = false }
}
async function submitNickname(event: Event) {
  if (savingNickname.value) return
  const nickname = (event as CustomEvent<{ value?: { nickname?: string } }>).detail?.value?.nickname?.trim()
  if (!nickname) {
    accountError.value = '请填写昵称'
    return
  }
  savingNickname.value = true
  accountError.value = ''
  try {
    await saveAccountNickname(nickname)
    back()
  } catch (reason) { accountError.value = (reason as Error).message }
  finally { savingNickname.value = false }
}
// #endif
const dateLabel = (file: LocalFile) => new Date(file.created).toLocaleString()
function siteUrl() {
  return new URL('/', window.location.href).href
}
const copyShare = () => uni.setClipboardData({
  data: isWeb ? webShareText(siteUrl(), APP_NAME, APP_TAGLINE) : `${APP_NAME}\n${APP_TAGLINE}`,
})
const shareSite = () => shareWebPage(APP_NAME, siteUrl(), APP_TAGLINE)
function changeFeedbackType(event: { detail: { value: string | number } }) { feedbackType.value = Number(event.detail.value) }
async function clear() {
  if ((await uni.showModal({ title: '清空使用记录', content: '删除本机的工具打开记录？' })).confirm) {
    clearRecent()
    entries.value = []
  }
}
async function fileAction(file: LocalFile, op: string) {
  try {
    if (op === 'open' && /\.(mp4|mov|webm)$/i.test(file.name)) {
      closePreview()
      const request = previewRequest
      const path = await webPreviewUrl(file.path)
      if (request === previewRequest) videoFile.value = { ...file, path }
      else releaseWebUrl(path)
    }
    else if (op === 'open') await openFile(file)
    else if (op === 'share') await shareFile(file)
    else if ((await uni.showModal({ title: '删除文件', content: file.name })).confirm) {
      closePreview()
      await removeFile(file)
      files.value = localFiles()
    }
  } catch (error) { if (!isCancel(error)) uni.showToast({ title: friendlyError(error), icon: 'none' }) }
}
function openPublic() {
  if (isWeb && publicTool.value) {
    const websites: Record<string, string> = {
      'national-service-platform': 'https://gjzwfw.www.gov.cn/',
      'social-security-card': 'https://www.12333.gov.cn/',
      'service-12333': 'https://www.12333.gov.cn/',
    }
    const url = websites[publicTool.value.id]
    if (url) window.open(url, '_blank', 'noopener,noreferrer')
    return
  }
  const shortLink = publicTool.value?.shortLink
  if (shortLink && typeof wx !== 'undefined' && typeof wx.navigateToMiniProgram === 'function') {
    wx.navigateToMiniProgram({ shortLink, fail: error => {
      if (!isCancel(error)) uni.showToast({ title: '暂时无法打开服务', icon: 'none' })
    } })
  } else if (shortLink) uni.setClipboardData({ data: shortLink })
}
async function submitFeedback() {
  if (sending.value || !feedback.value.trim()) return
  const payload = { type: feedbackTypes[feedbackType.value], description: feedback.value.trim() }
  uni.setStorageSync(feedbackKey, payload)
  if (!endpoint.startsWith('https://')) {
    receipt.value = '反馈草稿已保存到本机，提交服务待接入。'
    return
  }
  sending.value = true
  receipt.value = ''
  try {
    const { statusCode } = await uni.request({ url: endpoint, method: 'POST', data: payload, timeout: 15000 })
    if (statusCode < 200 || statusCode >= 300) throw new Error('暂时无法提交，草稿已保留。')
    uni.removeStorageSync(feedbackKey)
    feedback.value = ''
    receipt.value = '反馈已提交。'
  } catch { receipt.value = '暂时无法提交，草稿已保留。' }
  finally { sending.value = false }
}
</script>
<style scoped>
.profile-page { display:flex; flex-direction:column; gap:10px; padding:12px 16px 25px; }
.section-op { display:flex; justify-content:flex-end; gap:6px; }
.stored,.content { display:flex; flex-direction:column; gap:7px; font-size:14px; }
.file-video { width:100%; height:200px; border-radius:12px; }
.stored-name { overflow-wrap:anywhere; font-weight:750; }
.content button,.secondary { margin:0; font-size:13px; }
.files-empty-action { margin-top:14px; }
.secondary,.field { border-radius:12px; background:#eaf2ff; color:#375b9d; font-size:13px; text-align:center; padding:7px 12px; }
.field { text-align:left; }
.helper-hero { padding:18px; border-radius:17px; background:linear-gradient(110deg,#cbf0ff,#e6dfff); font-size:19px; font-weight:800; }
.helper-hero text,.gold-empty text { display:block; }
.feedback-notice { gap:10px; }
.share-card { width:100%; max-width:520px; margin:0 auto; padding:12px; }
.share-preview { position:relative; padding-top:80%; overflow:hidden; border-radius:13px; background:#e5f2ff; }
.share-image { position:absolute; top:0; left:0; display:block; width:100%; height:100%; }
.share-actions { display:flex; gap:12px; margin-top:12px; }
.share-action {
  box-sizing:border-box; display:flex; align-items:center; justify-content:center;
  flex:1 1 0; min-width:0; height:46px; margin:0; padding:0 6px; border-radius:999px;
  font-size:14px; font-weight:700; line-height:1.2; white-space:nowrap;
}
.share-action::after { border:0; }
.share-action.secondary { box-shadow:inset 0 0 0 1px #d3e2fc; }
.profile-emblem { width:58px;height:58px; }
.avatar { border-radius:50%; }
.login-card { align-items:center; gap:12px; padding:24px 16px 22px; background:#f5faffde; }
.login-card .avatar { width:58px; height:58px; margin-bottom:3px; border:2px solid white; box-shadow:0 4px 10px #3657922b; }
.login-card .stored-name { font-size:15px; line-height:20px; }
.login-card .gold-muted { width:100%; line-height:18px; text-align:left; }
.login-card button { display:flex; align-items:center; justify-content:center; width:100%; min-height:46px; height:46px; margin:0; padding:0 12px; border-radius:23px; font-size:13px; line-height:20px; white-space:nowrap; }
.login-card button::after { border:0; }
.login-card .secondary { margin-top:0; background:#eaf2ff; color:#375b9d; box-shadow:inset 0 0 0 1px #d7e4fc; }
.nickname-form { width:100%; display:grid; gap:12px; }
.nickname-input { box-sizing:border-box; width:100%; min-height:42px; height:42px; padding:0 12px; border-radius:12px; background:#eaf2ff; }
.account-error { color:#a2353c; }
</style>
