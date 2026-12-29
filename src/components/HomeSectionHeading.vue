<template>
  <view class="section-head">
    <text class="section-title">{{ title }}</text>
  </view>
</template>

<script setup lang="ts">
defineProps<{ title: string }>()
</script>

<style scoped>
.section-head { display:flex; justify-content:space-between; align-items:center; margin:5px 0 7px; font-size:15px; font-weight:850; color:#17254d; }
.section-head::before { content:''; flex:none; width:6px; height:6px; border-radius:50%; background:#3787fa; margin-right:6px; }
.section-title { flex:1; }
</style>
