<template>
  <view class="assessment-list">
    <view v-for="quiz in assessmentCards" :key="quiz.id" class="gold-card assessment-entry">
      <image class="entry-icon" :src="assessmentIcon(quiz.artwork)" mode="aspectFit" />
      <view><text class="entry-title">{{ quiz.title }}</text><text class="gold-muted entry-desc">{{ quiz.count }} 道题 · {{ quiz.desc }}</text></view>
      <button class="gold-primary entry-start" :aria-label="'开始' + quiz.title" @tap="start(quiz.id)">去测测</button>
    </view>
  </view>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { assessmentCards, assessmentIcon, type AssessmentId } from '@/utils/assessment-catalog'
import { ensureSession } from '@/utils/feature-api'
import { toolById } from '@/utils/gold-catalog'
import { openTool } from '@/utils/navigate'

onMounted(() => { void ensureSession().catch(() => {}) })

function start(id: AssessmentId) {
  const tool = toolById(id)
  if (tool) openTool(tool)
}
</script>

<style scoped>
.assessment-list { max-width:650px; display:grid; gap:8px; margin:auto; }
.assessment-entry { display:grid; grid-template-columns:42px minmax(0,1fr) auto; gap:9px; align-items:center; background:linear-gradient(115deg,#f4f8ff,#faf4ff); }
.entry-icon { width:42px; height:42px; }
.entry-title, .entry-desc { display:block; }
.entry-title { font-weight:750; color:#223565; margin-bottom:4px; }
.entry-start { margin:0; font-size:12px; min-height:34px; padding:5px 9px; white-space:nowrap; }
</style>
