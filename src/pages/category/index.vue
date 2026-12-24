<template>
  <view class="shell sky-page" :class="isHealth ? 'sky-page--health' : 'sky-page--planet'">
    <NavigationBar :title="group?.name ?? '工具分类'" :scene="isHealth ? 'health' : 'planet'" />
    <scroll-view class="page-scroll" scroll-y>
      <view class="district-body">
        <view v-if="!sections.length" class="gold-empty">该分类暂无可用工具</view>
        <view v-for="section in sections" :key="section.id" class="district-section">
          <view v-if="sections.length > 1" class="section-title"><text>{{ section.name }}</text><text class="tally">{{ section.tools.length }}</text></view>
          <ToolList :tools="section.tools" paired @open="openTool" />
        </view>
      </view>
    </scroll-view>
  </view>
</template>
<script setup lang="ts">
import { computed, ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import NavigationBar from '@/components/NavigationBar/index.vue'
import ToolList from '@/components/ToolList.vue'
import { districtSections, groups } from '@/utils/gold-catalog'
import { openTool } from '@/utils/navigate'
const id = ref('')
const group = computed(() => groups.find(item => item.id === id.value))
const isHealth = computed(() => id.value === 'health')
const sections = computed(() => districtSections(id.value))
onLoad(query => { id.value = query?.id ?? '' })
</script>
<style scoped>
.district-body { display:flex; flex-direction:column; gap:12px; padding:42px 16px 30px; }
.section-title { display:flex; align-items:center; gap:6px; color:#17275a; font-weight:800; margin-bottom:7px; font-size:14px; }
.section-title::before { content:''; width:6px; height:6px; border-radius:50%; background:#569afa; }
.tally { border-radius:99px; color:#4168a8; background:#e6efff; font-size:10px; padding:3px 6px; }
</style>
