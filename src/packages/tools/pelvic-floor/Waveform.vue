<template>
  <view class="wave-plot" :style="{ height: height + 'px' }">
    <view class="wave-baseline" :style="{ top: data.baseline + 'px' }" />
    <view v-for="(line, index) in data.segments" :key="index" class="wave-seg" :style="segmentStyle(line)" />
    <view class="wave-head" :style="{ left: data.head.x + 'px', top: data.head.y + 'px' }" />
  </view>
</template>
<script setup lang="ts">
import { computed } from 'vue'
import { layoutWave, type WaveSample, type WaveLayoutSegment } from './pelvic-floor.logic'
const props = defineProps<{ samples: WaveSample[]; progress: number }>()
const height = 150
const width = Math.max(240, (uni.getWindowInfo?.()?.windowWidth ?? 375) - 64)
const data = computed(() => layoutWave(props.samples, props.progress, width, height))
function segmentStyle(segment: WaveLayoutSegment) {
  const dx = segment.x2 - segment.x1
  const dy = segment.y2 - segment.y1
  return {
    left: segment.x1 + 'px', top: (segment.y1 - 2) + 'px',
    width: (Math.hypot(dx, dy) + 1.5) + 'px', height: '4px',
    transform: 'rotate(' + (Math.atan2(dy, dx) * 180 / Math.PI) + 'deg)',
    transformOrigin: '0 50%', backgroundColor: segment.x1 <= data.value.head.x ? '#397fff' : '#dfe8fa',
  }
}
</script>
<style scoped>
.wave-plot { position:relative; overflow:hidden; width:100%; }
.wave-baseline { position:absolute; width:100%; border-top:1px solid #e0e9fa; }
.wave-seg { position:absolute; border-radius:6px; }
.wave-head { position:absolute; width:12px; height:12px; border-radius:50%; background:#2782fc; transform:translate(-50%,-50%); }
</style>
