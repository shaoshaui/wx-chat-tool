<template>
  <view class="shell sky-page sky-page--planet">
    <NavigationBar title="趣味测评" scene="planet" />
    <scroll-view class="page-scroll" scroll-y>
      <view class="assessment-page-content">
        <AssessmentToolList />
      </view>
    </scroll-view>
  </view>
</template>
<script setup lang="ts">
import AssessmentToolList from '@/components/AssessmentToolList.vue'
import NavigationBar from '@/components/NavigationBar/index.vue'
</script>
<style scoped>
.assessment-page-content { padding:12px 14px 25px; }
</style>
