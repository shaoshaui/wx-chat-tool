<template>
  <view class="intro">
    <view class="intro-copy">
      <text class="intro-title">{{ title }}</text>
      <text class="intro-desc">{{ description }}</text>
    </view>
  </view>
</template>
<script setup lang="ts">
defineProps<{ title: string; description: string }>()
</script>
<style scoped>
.intro { position:relative; overflow:hidden; border-radius: 22px; padding: 20px 18px; margin: 0 0 13px; background:linear-gradient(120deg,#e5f6ff,#e9e5ff); }
.intro { display:flex; gap:8px; align-items:center; }
.intro-copy { position:relative; }
.intro-title,.intro-desc { display:block; }
.intro-title { font-weight:800; color:#121970; font-size:19px; }
.intro-desc { margin-top:7px; color:#424e7e; font-size:12px; line-height:1.55; }
</style>
