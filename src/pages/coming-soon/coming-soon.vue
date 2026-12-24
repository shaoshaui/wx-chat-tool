<template><view class="shell"><NavigationBar :title="APP_NAME" /><view class="gold-empty">{{ title }}敬请期待</view></view></template>
<script setup lang="ts">
import { ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import NavigationBar from '@/components/NavigationBar/index.vue'
import { APP_NAME } from '@/utils/brand'
const title = ref('')
onLoad(query => { title.value = query?.title ?? '' })
</script>
