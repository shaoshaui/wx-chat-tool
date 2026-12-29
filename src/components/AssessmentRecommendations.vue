<template>
  <view v-if="visible" class="assessment-recommendations">
    <HomeSectionHeading title="测评推荐"  />
    <view class="assessment-cards">
      <view v-for="item in featuredCards" :key="item.id" class="assessment-card">
        <image class="assessment-icon" :src="item.icon" mode="aspectFit" />
        <view class="assessment-copy"><text class="assessment-title">{{ item.title }}</text><text class="assessment-desc">{{ item.count }} 道题 · {{ item.desc }}</text></view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { sectionVisible } from '@/utils/gold-catalog'
import { assessmentCards, assessmentIcon, type AssessmentId } from '@/utils/assessment-catalog'
import HomeSectionHeading from './HomeSectionHeading.vue'

const visible = computed(() => sectionVisible('assessment'))
const featuredIds: AssessmentId[] = ['personality-color', 'social-energy']
const featuredCards = featuredIds.flatMap(id => {
  const card = assessmentCards.find(item => item.id === id)
  return card ? [{ ...card, icon: assessmentIcon(card.artwork) }] : []
})
</script>

<style scoped>
.assessment-recommendations { color: #172954; }
.assessment-cards { display: grid; gap: 8px; }
.assessment-card { display: grid; grid-template-columns: 36px minmax(0,1fr); align-items: center; gap: 9px; padding: 10px; border: 1px solid #e5eafb; border-radius: 14px; background: linear-gradient(120deg,#f4f8ff,#f5f1ff); }
.assessment-icon { width: 36px; height: 36px; }
.assessment-title, .assessment-desc { display: block; }
.assessment-title { font-size: 14px; font-weight: 750; }
.assessment-desc { font-size: 12px; color: #526386; margin-top: 4px; line-height: 1.45; }
@media (min-width: 760px) {
  .assessment-cards { grid-template-columns: repeat(2,minmax(0,1fr)); gap: 12px; }
  .assessment-card { padding: 13px; }
}
</style>
