<template>
  <view class="tool-nav" :class="scene" :style="{ paddingTop: status + 'px' }">
    <image v-if="scene" class="nav-sky" :src="assetUrlKey(artwork[scene])" :mode="scene === 'planet' || scene === 'blue' ? 'aspectFill' : 'scaleToFill'" />
    <view class="tool-nav__inner" :style="{ height: rowHeight + 'px', paddingRight: right + 'px' }">
      <view class="tool-nav__back" aria-label="返回" @tap="goBack">
        <view class="tool-nav__arrow" />
      </view>
      <text class="tool-nav__title">{{ title }}</text>
    </view>
  </view>
  <view v-if="unavailable" class="tool-unavailable" @touchmove.stop.prevent>
    <view class="tool-unavailable__card">
      <text>该工具暂未开放</text>
      <button class="gold-primary" @tap="goBack">返回</button>
    </view>
  </view>
  <PrivacyDialog />
</template>

<script setup lang="ts">
import PrivacyDialog from '@/components/PrivacyDialog.vue'
import { assetUrlKey } from '@/utils/public-assets'
import { computed, onMounted, ref } from 'vue'
import { toolPathVisible } from '@/utils/gold-catalog'
const artwork = {
  planet: 'design.sky.more',
  blue: 'design.sky.mortgage',
  health: 'design.sky.health',
  compress: 'design.sky.compress',
  profile: 'design.sky.profile',
}
defineProps<{ title: string; background?: string; showBack?: boolean; scene?: keyof typeof artwork }>()
const system = uni.getWindowInfo?.() ?? uni.getSystemInfoSync()
const status = system.statusBarHeight ?? 0
const menu = typeof wx === 'undefined' ? undefined : wx.getMenuButtonBoundingClientRect?.()
const right = menu?.left ? Math.max(14, system.windowWidth - menu.left + 8) : 16
const rowHeight = menu?.height ? menu.height + 2 * Math.max(4, menu.top - status) : 44
const pagePath = ref('')
const unavailable = computed(() => pagePath.value && !toolPathVisible(pagePath.value))
onMounted(() => {
  const pages = getCurrentPages()
  const page = pages[pages.length - 1] as (typeof pages)[number] & {
    options?: Record<string, string>
    $page?: { fullPath?: string }
  } | undefined
  if (!page?.route) return
  const options = page.options ?? {}
  const query = Object.entries(options).map(([key, value]) => key + '=' + value).join('&')
  pagePath.value = page.$page?.fullPath || '/' + page.route.replace(/^\//, '') + (query ? '?' + query : '')
})
function goBack() {
  if (getCurrentPages().length > 1) uni.navigateBack()
  else uni.reLaunch({ url: '/pages/index/index' })
}
</script>

<style scoped>
.tool-unavailable { position:fixed; inset:0; z-index:9800; display:grid; place-items:center; padding:20px; background:#eff5ff }
.tool-unavailable__card { width:min(100%,360px); display:grid; gap:18px; text-align:center; background:#fff; border:1px solid #dae7fc; border-radius:18px; padding:24px; color:#22365f; font-weight:700 }
.tool-unavailable__card button { margin:0 }
.tool-nav { position:relative; flex:none; color:white; background:linear-gradient(110deg,#61bfff,#377cf8 61%,#77a8ff); }
.tool-nav__inner { position:relative; z-index:2; display:flex; align-items:center; padding-left:12px; }
.tool-nav__back { width: 34px; height: 34px; display: flex; align-items:center; justify-content:center; z-index: 1; }
.tool-nav__arrow { position:relative; width:14px; height:2px; background:currentColor; border-radius:2px; }
.tool-nav__arrow::before { content:''; position:absolute; width:8px; height:8px; top:-4px; left:0; border:solid currentColor; border-width:0 0 2px 2px; transform:rotate(45deg); }
.tool-nav__title { position: absolute; left: 17%; right: 17%; text-align:center; font-size: 17px; font-weight: 700; pointer-events:none; }
.nav-sky { position:absolute; top:0; left:0; z-index:0; width:100%; pointer-events:none; }
.tool-nav.planet, .tool-nav.health, .tool-nav.blue, .tool-nav.compress, .tool-nav.profile { background:transparent; }
.tool-nav.planet, .tool-nav.health { color:#172554; }
.tool-nav.planet .nav-sky { height:113px; }
.tool-nav.blue .nav-sky { height:148px; }
.tool-nav.health .nav-sky { height:372rpx; }
.tool-nav.compress .nav-sky { height:466rpx; }
.tool-nav.profile .nav-sky { height:293rpx; }
</style>
