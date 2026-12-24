<template>
  <view class="section-head">
    <text class="section-title">{{ title }}</text>
    <text class="more" @tap="$emit('more')">全部 ›</text>
  </view>
</template>

<script setup lang="ts">
defineProps<{ title: string }>()
defineEmits<{ more: [] }>()
</script>

<style scoped>
.section-head { display:flex; justify-content:space-between; align-items:center; margin:5px 0 7px; font-size:15px; font-weight:850; color:#17254d; }
.section-head::before { content:''; flex:none; width:6px; height:6px; border-radius:50%; background:#3787fa; margin-right:6px; }
.section-title { flex:1; }
.more { color:#6075a7; font-weight:500; font-size:12px; cursor:pointer; }
</style>
