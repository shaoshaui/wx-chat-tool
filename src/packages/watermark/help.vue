<template>
  <view class="shell sky-page sky-page--planet">
    <NavigationBar :title="tutorial ? '使用教程' : '常见问题'" scene="planet" />
    <scroll-view class="page-scroll" scroll-y>
      <view class="help-body" :class="{ 'help-body--faq': !tutorial }">
        <template v-if="tutorial">
          <view class="help-hero">
            <image :src="assetUrl(staticDir + 'robot.png')" mode="aspectFill" />
            <view><text>去水印教程</text><text class="gold-muted">{{ isWeb ? '5 步，从分享链接到下载文件' : '5 步，从分享链接到保存相册' }}</text></view>
          </view>
          <view v-for="(step,index) in steps" :key="step.title" class="gold-card detail">
            <view class="detail-title"><text class="step-number">{{ index + 1 }}</text><text>{{ step.title }}</text></view>
            <text class="gold-muted">{{ step.desc }}</text>
            <image v-if="guideImage(index)" class="step-art" :src="guideImage(index)" mode="aspectFit" @tap="preview(index)" @error="unavailable.add(index)" />
          </view>
          <button v-if="!isWeb" class="gold-primary help-button" @tap="externalTutorial">打开微信教程</button>
        </template>
        <template v-else>
          <view class="faq-card">
            <view class="faq-heading">
              <view class="faq-icon faq-icon--restart"><view class="restart-icon" /></view>
              <text>{{ isWeb ? '如何重置网页版？' : '如何重启小程序？' }}</text>
            </view>
            <text>{{ isWeb ? '若页面异常，可先尝试刷新。也可以清除本站保存的数据后重新打开。' : '小程序运行卡顿或者界面显示出现问题等情况可尝试重启小程序解决。' }}</text>
            <text class="notice">{{ isWeb ? '重置会清空当前浏览器的使用记录、解析记录和本机文件。' : '提醒：重启小程序会清空包括历史记录在内的所有缓存。' }}</text>
            <button class="restart-button" @tap="restart"><view class="restart-icon" /><text>{{ isWeb ? '重置网页版' : '重启小程序' }}</text></button>
          </view>
          <view class="faq-card">
            <view class="faq-heading">
              <image class="faq-icon faq-icon--link" src="/static/design/glyph-link-violet.png" mode="aspectFit" />
              <text>为什么解析失败？</text>
            </view>
            <text>请检查视频是否在审核中或者被设置为不公开。</text>
            <text>检查方法：复制视频链接到浏览器打开，如果浏览器中看不到视频是无法解析的。</text>
          </view>
          <view class="faq-card">
            <view class="faq-heading">
              <image class="faq-icon faq-icon--watermark" src="/static/design/glyph-auto_fix_high-violet.png" mode="aspectFit" />
              <text>为什么我解析了视频还有水印？</text>
            </view>
            <text>请检查APP中原作者上传的视频本身是否有水印，如果视频本身有水印暂时是无法去除的，抱歉!</text>
          </view>
          <view class="faq-card">
            <view class="faq-heading">
              <image class="faq-icon" src="/static/design/glyph-video_library-pink.png" mode="aspectFit" />
              <text>为什么下载视频失败？</text>
            </view>
            <text v-if="isWeb">媒体站点没有开放跨域下载时，浏览器无法读取该文件。可以复制解析结果里的媒体链接，在新标签页打开并尝试用浏览器保存。</text>
            <template v-else>
              <text>由于手机系统及微信安全机制，保存视频到相册需要手动授权，弹出权限请求框，需要点击允许。</text>
              <view class="permission-demo"><text>保存图片或视频到你的相册</text><view><text>拒绝</text><text>允许</text></view></view>
              <text>如果视频大于100M，小程序是无法直接下载的，可以复制下载链接通过其他方法下载:</text>
              <text>ios用户建议使用捷径或者Docunments by Readdle下载视频;</text>
              <text>安卓用户建议使用QQ浏览器下载视频;</text>
            </template>
          </view>
        </template>
      </view>
    </scroll-view>
  </view>
</template>
<script setup lang="ts">
import { ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import NavigationBar from '@/components/NavigationBar/index.vue'
import { APP_NAME } from '@/utils/brand'
import { localFiles, removeFile } from '@/utils/local-data'
import { assetUrl } from '@/utils/public-assets'
import { isWeb } from '@/utils/web-files'

const staticDir = '/packages/watermark/static/'
const tutorial = ref(false)
const tutorialLink = '#小程序://短去水印免费工具/4dNYfIaz2LR4aSH'
const steps = [
  { title: '在短视频应用中点击分享', desc: '打开示例视频「木屋建造」，点击右下角的分享按钮。' },
  { title: '复制视频分享链接', desc: '在分享面板中点击「复制链接」。' },
  { title: `回到「${APP_NAME}」并粘贴链接`, desc: '打开「去水印」，点击分享链接输入框右侧的「粘贴」。' },
  { title: '点击开始去水印', desc: '粘贴后可看到链接和「清空」按钮。点击「开始去水印」，等待解析。' },
  { title: isWeb ? '下载视频文件' : '保存视频到手机相册', desc: isWeb ? '在解析结果的「视频」页签点击「下载视频 1」。' : '在解析结果的「视频」页签点击「保存视频 1」，并按提示允许相册权限。' },
]
const unavailable = ref(new Set<number>())
onLoad(query => { tutorial.value = query?.mode === 'tutorial' })
function guideImage(index: number) {
  if (unavailable.value.has(index)) return ''
  return assetUrl(staticDir + 'guide' + (index + 1) + '.jpg')
}
function preview(index: number) {
  uni.previewImage({ current: guideImage(index), urls: steps.map((_, i) => guideImage(i)).filter(Boolean) })
}
function externalTutorial() {
  if (typeof wx !== 'undefined' && typeof wx.navigateToMiniProgram === 'function') {
    wx.navigateToMiniProgram({ shortLink: tutorialLink, fail: error => {
      if (!error.errMsg.includes('cancel')) uni.showToast({ title: '暂时无法打开微信教程', icon: 'none' })
    } })
  } else uni.setClipboardData({ data: tutorialLink })
}
async function restart() {
  const { confirm } = await uni.showModal({
    title: isWeb ? '重置网页版' : '重启小程序',
    content: '重启将清空历史记录、本地文件和其他缓存。',
    confirmText: '确认重启',
  })
  if (!confirm) return
  try { for (const file of localFiles()) await removeFile(file) }
  catch { uni.showToast({ title: '无法清除本机文件，请重试', icon: 'none' }); return }
  uni.clearStorageSync()
  uni.reLaunch({ url: '/pages/index/index' })
}
</script>
<style scoped>
.help-body { padding:10px 16px 28px; display:flex; flex-direction:column; gap:10px; }
.help-body--faq { padding-inline:12px; }
.help-hero { overflow:hidden; min-height:105px; position:relative; display:flex; align-items:center; background:linear-gradient(110deg,#d9f2ff,#e4d9ff); border-radius:18px; padding:15px; font-size:19px; font-weight:800; }
.help-hero image { position:absolute; width:44%; height:100%; right:0; top:0; }
.help-hero view { position:relative; }
.help-hero text { display:block; }
.detail { display:flex; align-items:flex-start; flex-direction:column; gap:8px; }
.detail-title { display:flex; align-items:center; gap:7px; color:#1d3566; font-size:15px; font-weight:800; }
.faq-card {
  display:flex;
  flex-direction:column;
  gap:10px;
  padding:15px;
  border-radius:20px;
  background:#fff;
  box-shadow:0 5px 16px rgba(70,103,186,.08);
  color:#405783;
  font-size:16px;
  line-height:1.65;
}
.faq-heading {
  display:flex;
  align-items:center;
  gap:10px;
  color:#17244d;
  font-size:18px;
  font-weight:800;
  line-height:1.35;
}
.faq-icon { flex:none; width:44px; height:44px; margin:-4px; }
.faq-icon--link { filter:hue-rotate(-65deg) saturate(1.18); }
.faq-icon--watermark { filter:hue-rotate(90deg) saturate(1.08); }
.faq-icon--restart {
  display:flex;
  align-items:center;
  justify-content:center;
  width:36px;
  height:36px;
  margin:0;
  border-radius:12px;
  color:#fff;
  background:linear-gradient(145deg,#c2afff,#7957f0 68%,#6044d8);
  box-shadow:0 3px 8px #7159da38, inset 0 1px 2px #ffffff8c;
}
.restart-icon {
  position:relative;
  flex:none;
  box-sizing:border-box;
  width:15px;
  height:15px;
  border:2px solid currentColor;
  border-right-color:transparent;
  border-radius:50%;
}
.restart-icon::after {
  content:'';
  position:absolute;
  top:-2px;
  right:-2px;
  width:5px;
  height:5px;
  border-right:2px solid currentColor;
  border-bottom:2px solid currentColor;
}
.notice { padding:10px; border-radius:12px; background:#f0f2ff; }
.restart-button {
  display:flex;
  align-self:flex-start;
  align-items:center;
  gap:8px;
  min-height:43px;
  margin:0;
  padding:8px 11px;
  border:1px solid #d9e3ff;
  border-radius:12px;
  color:#375bb2;
  background:#eef3ff;
  font-size:14px;
  font-weight:700;
  line-height:1.4;
}
.restart-button::after { border:0; }
.permission-demo { width:100%; background:#eef4ff; padding:12px; border-radius:10px; font-size:12px; font-weight:700; text-align:center; }
.permission-demo view { display:flex; justify-content:space-evenly; margin-top:8px; color:#346ad9; font-weight:400; }
.step-number { padding:3px 7px; color:#fff; background:#377df8; border-radius:9px; }
.step-art { width:100%; height:270px; background:#f0f3fd; border-radius:10px; }
.help-button { width:100%; font-size:14px; }
</style>
