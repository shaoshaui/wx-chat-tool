<template>
  <view class="tool-list" :class="{ compactList: compact }">
    <view v-for="tool in tools" :key="tool.id" class="tool-tile" :class="{ compact, paired }" @tap="$emit('open', tool)">
      <image class="tool-icon" :src="tool.iconImage" mode="aspectFit" />
      <view class="tool-copy">
        <text class="tool-name">{{ labels?.[tool.id] ?? tool.title }}</text>
        <text v-if="!compact" class="tool-desc">{{ tool.desc }}</text>
      </view>
      <text v-if="!compact" class="tool-chevron">›</text>
    </view>
  </view>
</template>
<script setup lang="ts">
import type { GoldTool } from '@/utils/gold-catalog'
defineProps<{ tools: GoldTool[]; compact?: boolean; paired?: boolean; labels?: Record<string, string> }>()
defineEmits<{ open: [GoldTool] }>()
</script>
<style scoped>
.tool-list { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:7px; }
.tool-list.compactList { align-items:stretch; }
.tool-tile { grid-column:1/-1; background:rgba(255,255,255,.95); border:1px solid #edf1fd; border-radius:14px; box-shadow:0 3px 10px #4566bf0d; display:flex; gap:11px; align-items:center; padding:10px; min-height:60px; }
.tool-tile.paired { grid-column:span 2; padding:8px 7px; gap:5px; }
.paired .tool-icon { width:32px; height:32px; }
.paired .tool-name { font-size:12px; }
.paired .tool-desc { font-size:10px; }
.paired .tool-chevron { display:none; }
.tool-tile.compact { grid-column:auto; min-width:0; height:76px; flex-direction:column; justify-content:center; gap:4px; padding:5px 2px; text-align:center; }
.tool-icon { width:38px; height:38px; flex:none; }
.compact .tool-icon { width:35px;height:35px; }
.tool-copy { display:flex; flex:1; flex-direction:column; gap:2px; min-width:0; }
.compact .tool-copy { flex:none; }
.tool-name { font-weight:700; font-size:14px; color:#141d41; }
.compact .tool-name { font-size:11px; line-height:1.15; }
.tool-desc { font-size:11px;color:#60719a; }
.tool-chevron { color:#6d85bc; font-size:22px; }
.tool-tile:active { opacity:.75; }
</style>
