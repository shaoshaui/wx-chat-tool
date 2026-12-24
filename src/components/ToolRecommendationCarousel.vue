<template>
  <view class="recommendation-block">
    <view v-if="recommendations.length" class="recommendation-frame">
      <swiper class="tool-recommendation" :autoplay="recommendations.length > 1"
        :circular="recommendations.length > 1" :indicator-dots="recommendations.length > 1" :interval="5500"
        indicator-color="rgba(255,255,255,.58)" indicator-active-color="#397cec" aria-label="工具推荐轮播">
        <swiper-item v-for="item in recommendations" :key="item.id">
          <view class="recommendation-slide" :aria-label="item.title" @tap="open(item.target_path)">
            <image class="recommendation-cover" :src="coverUrl(item.cover_url)" mode="aspectFill" />
          </view>
        </swiper-item>
      </swiper>
    </view>
    <slot v-else />
  </view>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { allTools, toolPathVisible } from '@/utils/gold-catalog'
import { openAppPage, openTool } from '@/utils/navigate'
import { coverUrl, loadToolConfig, recommendations as configuredRecommendations } from '@/utils/tool-config'

const recommendations = computed(() => configuredRecommendations.value.filter(item => toolPathVisible(item.target_path)))

onMounted(loadToolConfig)

function open(path: string) {
  if (!/^\/((packages|pages)\/)[^\s]+$/.test(path)) return
  const tool = allTools.find(entry => entry.path === path)
  if (tool) openTool(tool)
  else openAppPage(path)
}
</script>

<style scoped>
.recommendation-block { padding-bottom:12px; }
.recommendation-frame { position:relative; padding-top:43.75%; border-radius:16px; overflow:hidden; background:#dceaff; }
.tool-recommendation { position:absolute; top:0; left:0; width:100%; height:100%; }
.recommendation-slide, .recommendation-cover { display:block; width:100%; height:100%; }
.recommendation-cover { pointer-events:none; }
</style>
