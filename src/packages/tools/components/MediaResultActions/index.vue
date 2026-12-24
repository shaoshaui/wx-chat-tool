<template>
  <view class="media-result-actions">
    <view class="media-result-actions__copy">
      <text class="media-result-actions__title">{{ title }}</text>
      <text class="media-result-actions__desc">{{ desc }}</text>
    </view>
    <view class="media-result-actions__buttons">
      <view class="media-result-action media-result-action--save" :class="{ 'is-enabled': available && !busy }" @tap="save">
        {{ busy ? '处理中…' : saveText }}
      </view>
    </view>
  </view>
</template>
<script setup lang="ts">
import { mediaSaveLabel } from '@/utils/image-save'

const props = withDefaults(defineProps<{ available: boolean; busy?: boolean; title: string; desc?: string; saveText?: string }>(), {
  desc: '结果在本地生成', saveText: () => mediaSaveLabel,
})
const emit = defineEmits<{ save: [] }>()
function save() {
  if (props.available && !props.busy) emit('save')
}
</script>
<style lang="scss" src="./MediaResultActions.scss"></style>
