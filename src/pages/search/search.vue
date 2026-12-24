<template>
  <view class="shell sky-page sky-page--planet">
    <NavigationBar title="搜索工具" scene="planet" />
    <scroll-view class="page-scroll" scroll-y>
      <view class="search-page">
        <ToolRecommendationCarousel><view class="castle-banner">
          <image class="castle-banner__image" :src="assetUrl('/static/design/castle.png')" mode="aspectFit" />
          <text class="castle-banner__title">找工具</text>
          <text class="castle-banner__description">按名称、分类或关键词查找</text>
        </view></ToolRecommendationCarousel>
        <view class="search-box">
          <image src="/static/design/glyph-search-ink.png" mode="aspectFit" />
          <input v-model="query" placeholder="搜索工具名称、分类或关键词" confirm-type="search" @confirm="searchQuery(query)" />
          <text v-if="query" class="search-clear" @tap="clear">×</text>
          <text class="search-cta" @tap="searchQuery(query)">搜索</text>
        </view>
        <scroll-view v-if="tags.length" class="search-strip" scroll-x :show-scrollbar="false">
          <view class="search-tags">
            <view v-for="tag in tags" :key="tag.label" class="gold-tag" @tap="searchQuery(tag.label)">
              <image :src="'/static/design/' + tag.icon" mode="aspectFit" />
              <text>{{ tag.label }}</text>
            </view>
          </view>
        </scroll-view>
        <view v-for="section in sections" :key="section.id" class="search-section">
          <view v-if="sections.length > 1" class="search-section-title"><text>{{ section.name }}</text><text class="search-count">{{ section.tools.length }}</text></view>
          <ToolList :tools="section.tools" paired @open="openTool" />
        </view>
        <view v-if="!sections.length" class="gold-empty">没有找到相关工具</view>
      </view>
    </scroll-view>
  </view>
</template>
<script setup lang="ts">
import { assetUrl } from '@/utils/public-assets'
import { computed, ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import NavigationBar from '@/components/NavigationBar/index.vue'
import ToolList from '@/components/ToolList.vue'
import ToolRecommendationCarousel from '@/components/ToolRecommendationCarousel.vue'
import { findTools, groupedSearch } from '@/utils/gold-catalog'
import { openTool } from '@/utils/navigate'
import { sectionVisible } from '@/utils/gold-catalog'
const query = ref('')
const searchTags = [
  { label: '去水印', icon: 'watermark.png', section: 'video' },
  { label: '视频', icon: 'video.png', section: 'video' },
  { label: '图片处理', icon: 'glyph-image-cyan.png', section: 'image' },
  { label: '趣味测评', icon: 'glyph-auto_awesome-violet.png', section: 'assessment' },
  { label: '社保', icon: 'glyph-badge-blue.png', section: 'finance' },
  { label: '生活健康', icon: 'health-icon.png', section: 'health' },
]
const tags = computed(() => searchTags.filter(tag => sectionVisible(tag.section) && findTools(tag.label).length))
const sections = computed(() => groupedSearch(query.value))
onLoad(options => {
  const initial = options?.query
  if (!initial) return
  // #ifdef MP-WEIXIN
  try { query.value = decodeURIComponent(initial) } catch { query.value = initial }
  // #endif
  // #ifndef MP-WEIXIN
  query.value = initial
  // #endif
})
function searchQuery(value: string) { query.value = value; uni.hideKeyboard() }
function clear() { query.value = '' }
</script>
<style scoped>
.search-page { padding:2px 16px 25px; }
.search-box { display:flex; align-items:center; gap:7px; background:#fbfdff; border-radius:99px; padding:4px 5px 4px 9px; min-height:44px; box-shadow:0 4px 12px #486cc916; }
.search-box image { width:23px; height:23px; border-radius:50%; }
.search-box input { flex:1; font-size:12px; height:31px; }
.search-cta { color:white; background:linear-gradient(135deg,#4bc9ff,#2764f8); border-radius:99px; padding:7px 12px; font-weight:750; font-size:12px; }
.search-clear { color:#647ba6; font-size:20px; }
.search-strip { width:100%; }
.search-tags { display:flex; gap:6px; width:max-content; padding:9px 0 12px; }
.search-tags .gold-tag { flex:none; gap:4px; padding:5px 8px; border:1px solid #dceaff; background:#f2f7ffeb; color:#355fa8; font-weight:700; white-space:nowrap; }
.search-tags image { width:18px; height:18px; }
.search-section { margin:12px 0; }
.search-section-title { display:flex; align-items:center; gap:6px; margin-bottom:7px; font-weight:850; color:#192653; }
.search-section-title::before { content:''; width:6px;height:6px;border-radius:50%;background:#5a96ff; }
.search-count { font-size:11px; padding:3px 6px; background:#e5edff; color:#4164a4; border-radius:50%; }
</style>
