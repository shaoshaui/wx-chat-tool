<template>
  <view class="shell sky-page sky-page--planet">
    <NavigationBar title="解析记录" scene="planet" />
    <scroll-view class="page-scroll" scroll-y>
      <view class="record-body">
        <text v-if="records.length" class="gold-tag clear" @tap="clear">清空记录</text>
        <view v-for="item in records" :key="item.id" class="gold-card record" @tap="openResult(item.id)">
          <image src="/static/design/watermark.png" mode="aspectFit" />
          <view><text class="record-title">{{ item.title }}</text><text class="gold-muted">{{ label(item) }}</text></view>
          <text>›</text>
        </view>
        <view v-if="!records.length" class="gold-card gold-empty">
          <text>还没有解析记录</text><text class="gold-muted">成功解析的视频和图集会显示在这里。</text>
          <button class="gold-primary" @tap="parse">去解析</button>
        </view>
      </view>
    </scroll-view>
  </view>
</template>
<script setup lang="ts">
import { ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import NavigationBar from '@/components/NavigationBar/index.vue'
import { toolById } from '@/utils/gold-catalog'
import { openTool } from '@/utils/navigate'
import { clearResults, mediaHistory, openResult, type MediaResult } from './media'
const records = ref<MediaResult[]>([])
onShow(() => { records.value = mediaHistory() })
const label = (item: MediaResult) => new Date(item.time).toLocaleString() + ' · ' + item.items.length + ' 项'
async function clear() {
  if ((await uni.showModal({ title: '清空记录', content: '清空本机解析记录？' })).confirm) {
    clearResults()
    records.value = []
  }
}
function parse() {
  const pages = getCurrentPages()
  if (pages[pages.length - 2]?.route === 'packages/watermark/index') uni.navigateBack()
  else {
    const tool = toolById('video-watermark')
    if (tool) openTool(tool)
  }
}
</script>
<style scoped>
.record-body { padding:14px 16px; display:flex; flex-direction:column; gap:8px; }
.clear { align-self:flex-end; }
.record { display:flex; gap:10px; align-items:center; padding:10px; }
.record view { flex:1; min-width:0; }
.record image { width:43px;height:43px; }
.record-title,.record .gold-muted,.gold-empty text { display:block; }
.gold-empty button { margin-top:14px; font-size:14px; }
</style>
