<template>
  <view class="intro" :class="{ 'health-intro': health }">
    <image v-if="!health && icon" class="intro-icon" :src="icon" mode="aspectFit" />
    <view class="intro-copy">
      <text class="intro-title">{{ title }}</text>
      <text class="intro-desc">{{ description }}</text>
      <view v-if="health" class="intro-tabs">
        <text v-for="tab in tabs" :key="tab.id" :class="{ current: route.includes('/' + tab.id + '/') }" @tap="switchTo(tab.id)">{{ tab.title }}</text>
      </view>
    </view>
  </view>
</template>
<script setup lang="ts">
import { toolById } from '@/utils/gold-catalog'
import { openTool } from '@/utils/navigate'
defineProps<{ title: string; description: string }>()
const pages = getCurrentPages()
const route = pages[pages.length - 1]?.route ?? ''
const health = /\/(bmi|bmr|pelvic-floor)\//.test(route)
const routeParts = route.split('/')
const tool = toolById(routeParts[routeParts.length - 1])
const icon = tool?.iconImage
const tabs = [{ id: 'bmi', title: 'BMI 计算' }, { id: 'bmr', title: '基础代谢率' }, { id: 'pelvic-floor', title: '盆底肌训练' }]
function switchTo(id: string) {
  if (route.includes('/' + id + '/')) return
  const target = toolById(id)
  if (target?.path) openTool(target, true)
}
</script>
<style scoped>
.intro { position:relative; overflow:hidden; border-radius: 22px; padding: 20px 18px; margin: 0 0 13px; background:linear-gradient(120deg,#e5f6ff,#e9e5ff); }
.intro { display:flex; gap:8px; align-items:center; }
.intro-icon { width:42px;height:42px;flex:none; }
.intro.health-intro { min-height:112px; background:transparent; padding:14px 5px 0; align-items:start; text-shadow:0 1px 5px #f5fbff; }
.health-intro .intro-desc { max-width:58%; }
.intro-copy { position:relative; }
.intro-title,.intro-desc { display:block; }
.intro-title { font-weight:800; color:#121970; font-size:19px; }
.intro-desc { margin-top:7px; color:#424e7e; font-size:12px; line-height:1.55; }
.intro-tabs { display:flex; gap:6px; margin-top:13px; white-space:nowrap; }
.intro-tabs text { padding:6px 9px; border-radius:100px; font-size:11px; background:#f9faff; }
.intro-tabs .current { color:#115eee; font-weight:700; }
</style>
