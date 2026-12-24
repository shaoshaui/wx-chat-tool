<template>
  <view v-if="active && privacyVisible" class="privacy-mask" @touchmove.stop.prevent>
    <view class="gold-card privacy-card">
      <text class="privacy-title">隐私保护提示</text>
      <text class="gold-muted">请阅读并同意{{ contractName }}，以继续当前操作。</text>
      <text class="contract-link" @tap="openContract">查看隐私保护指引</text>
      <view class="privacy-actions">
        <button class="ignore" @tap="decline">暂不同意</button>
        <button id="gold-privacy-agree" class="gold-primary" open-type="agreePrivacyAuthorization" @agreeprivacyauthorization="agree">同意并继续</button>
      </view>
    </view>
  </view>
</template>
<script setup lang="ts">
import { ref, watch } from 'vue'
import { contractName, finishPrivacy, privacyVisible } from '@/utils/privacy'

const pages = getCurrentPages()
const page = pages[pages.length - 1]
const active = ref(false)
watch(privacyVisible, visible => {
  const stack = getCurrentPages()
  active.value = visible && page === stack[stack.length - 1]
})
function decline() { finishPrivacy({ event: 'disagree' }) }
function agree() { finishPrivacy({ event: 'agree', buttonId: 'gold-privacy-agree' }) }
function openContract() {
  if (typeof wx === 'undefined') return
  wx.openPrivacyContract?.({
    fail: () => uni.showToast({ title: '暂时无法打开隐私保护指引', icon: 'none' }),
  })
}
</script>
<style scoped>
.privacy-mask { position:fixed; z-index:9999; inset:0; display:flex; align-items:center; justify-content:center; background:#19295566; padding:24px; }
.privacy-card { width:100%; max-width:350px; padding:18px; display:flex; flex-direction:column; gap:11px; color:#152146; }
.privacy-title { font-size:18px; font-weight:800; }
.contract-link { font-size:13px; color:#2264ce; }
.privacy-actions { display:flex; gap:8px; }
.privacy-actions button { width:0; flex:1; padding:6px; line-height:2; min-height:40px; font-size:13px; margin:0; border-radius:99px; }
.ignore { color:#335a98; background:#edf4ff; }
</style>
