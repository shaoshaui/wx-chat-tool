<template>
  <view class="tool-nav" :class="scene" :style="{ paddingTop: status + 'px' }">
    <image v-if="scene" class="nav-sky" :src="assetUrlKey(artwork[scene])" :mode="scene === 'planet' || scene === 'blue' ? 'aspectFill' : 'scaleToFill'" />
    <view class="tool-nav__inner" :style="{ height: rowHeight + 'px', paddingRight: right + 'px' }">
      <text class="tool-nav__title">{{ title }}</text>
    </view>
  </view>
  <PrivacyDialog />
</template>

<script setup lang="ts">
import PrivacyDialog from '@/components/PrivacyDialog.vue'
import { assetUrlKey } from '@/utils/public-assets'
const artwork = {
  planet: 'design.sky.more',
  blue: 'design.sky.mortgage',
  health: 'design.sky.health',
  compress: 'design.sky.compress',
  profile: 'design.sky.profile',
}
defineProps<{ title: string; background?: string; scene?: keyof typeof artwork }>()
const system = uni.getWindowInfo?.() ?? uni.getSystemInfoSync()
const status = system.statusBarHeight ?? 0
const menu = typeof wx === 'undefined' ? undefined : wx.getMenuButtonBoundingClientRect?.()
const right = menu?.left ? Math.max(14, system.windowWidth - menu.left + 8) : 16
const rowHeight = menu?.height ? menu.height + 2 * Math.max(4, menu.top - status) : 44
</script>

<style scoped>
.tool-nav { position:relative; flex:none; color:white; background:linear-gradient(110deg,#61bfff,#377cf8 61%,#77a8ff); }
.tool-nav__inner { position:relative; z-index:2; display:flex; align-items:center; padding-left:12px; }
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
