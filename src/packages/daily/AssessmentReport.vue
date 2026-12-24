<template>
  <view class="report-wrap">
    <view class="gold-card result-head">
      <image class="result-icon" :src="assessmentIcon(result.icon)" mode="aspectFit" />
      <text class="gold-muted">{{ result.title }}</text>
      <text class="result-title">{{ result.heading }}</text>
      <text v-if="completedAt" class="gold-muted">{{ new Date(completedAt).toLocaleString() }} 完成</text>
    </view>
    <view class="gold-card report-panel">
      <text class="report-title">我的属性面板</text>
      <view v-for="bar in result.bars" :key="bar.label">
        <view class="bar-label"><text>{{ bar.label }}</text><text>{{ bar.value }}%</text></view>
        <view class="bar-track"><view :style="{ width: bar.value + '%', background: bar.color || '' }" /></view>
      </view>
    </view>
    <view class="gold-card report-panel">
      <text class="report-title">结果解读</text>
      <view v-for="profile in result.profiles" :key="profile.name" class="result-profile">
        <text :style="{ color: profile.color }">{{ profile.name }}</text>
        <text class="gold-muted">{{ profile.desc }}</text>
      </view>
    </view>
    <text class="gold-muted">娱乐测评，结果反映本次作答倾向。</text>
    <view class="report-tools">
      <button v-if="isWeb" class="report-action report-action--primary" @tap="invite">叫朋友来测</button>
      <button v-else class="report-action report-action--primary" open-type="share">叫朋友来测</button>
      <button class="report-action" :disabled="exporting" @tap="saveCard">{{ exporting ? '正在生成…' : '保存结果卡片' }}</button>
      <button v-if="showRetest" class="report-action" @tap="$emit('retest')">再测一次</button>
    </view>
    <slot />
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { exportCanvasToTempFile, getExportCanvasNode } from '@/utils/canvas'
import { isSaveCancel, mediaSavedMessage, saveImageToAlbum, type SaveError } from '@/utils/image-save'
import { isWeb, releaseWebUrl } from '@/utils/web-files'
import type { AssessmentResult } from './assessment-report'
import { assessmentIcon } from '@/utils/assessment-catalog'
import { randomAssessmentShare } from './assessment-share'
const props = defineProps<{ result: AssessmentResult; assessmentId: string; completedAt?: string; showRetest?: boolean }>()
defineEmits<{ retest: [] }>()
const exporting = ref(false)

function invite() {
  const share = randomAssessmentShare(props.assessmentId, props.result.title)
  const url = new URL('/packages/daily/assessment', location.origin)
  url.searchParams.set('mode', props.assessmentId)
  uni.setClipboardData({ data: [props.result.title, share.description, url.href].join('\n') })
}

async function saveCard() {
  if (exporting.value) return
  exporting.value = true
  let filePath = ''
  try {
    const { canvas, ctx } = await getExportCanvasNode('#assessment-result-canvas')
    const width = 640
    const height = 350 + 62 * props.result.bars.length
    canvas.width = width
    canvas.height = height
    const background = ctx.createLinearGradient(0, 0, width, height)
    background.addColorStop(0, '#dceeff')
    background.addColorStop(1, '#eae3ff')
    ctx.fillStyle = background
    ctx.fillRect(0, 0, width, height)
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(36, 40, 568, height - 80)
    ctx.fillStyle = '#506795'
    ctx.font = '22px sans-serif'
    ctx.fillText('工具箱掉落了 · 趣味测评', 70, 103)
    ctx.fillText(props.result.title, 70, 146, 500)
    ctx.fillStyle = '#243a73'
    ctx.font = 'bold 32px sans-serif'
    ctx.fillText(props.result.heading, 70, 198, 500)
    props.result.bars.forEach((bar, index) => {
      const top = 254 + index * 62
      ctx.font = '18px sans-serif'
      ctx.fillStyle = '#506795'
      ctx.fillText(bar.label + '  ' + bar.value + '%', 70, top, 500)
      ctx.fillStyle = '#e6edff'
      ctx.fillRect(70, top + 12, 500, 10)
      ctx.fillStyle = bar.color || '#6886e8'
      ctx.fillRect(70, top + 12, 5 * bar.value, 10)
    })
    filePath = await exportCanvasToTempFile(canvas, { width, height, fileType: 'png' })
    await saveImageToAlbum({ filePath, name: '测评结果.png' })
    uni.showToast({ title: mediaSavedMessage, icon: 'success' })
  } catch (reason) {
    const error = reason as SaveError
    if (!error?.handled && !isSaveCancel(error)) uni.showToast({ title: error?.userMessage || '结果卡片生成失败', icon: 'none' })
  } finally {
    if (isWeb && filePath) releaseWebUrl(filePath)
    exporting.value = false
  }
}
</script>

<style scoped>
.report-wrap,.report-panel,.result-profile { display:grid; gap:9px; }
.result-head { display:grid; justify-items:center; gap:7px; padding:21px 12px; text-align:center; background:linear-gradient(150deg,#edf6ff,#f2edff); }
.result-icon { width:64px; height:64px; }
.result-title { font-size:24px; font-weight:800; color:#223465; }
.report-title { font-weight:800; color:#253865; }
.bar-label { display:flex; justify-content:space-between; color:#506388; font-size:13px; }
.bar-track { height:8px; background:#edf1ff; border-radius:12px; overflow:hidden; margin:5px 0; }
.bar-track view { height:100%; background:linear-gradient(90deg,#518ffe,#754de3); border-radius:12px; }
.result-profile { gap:4px; }
.report-tools { display:flex; flex-wrap:wrap; align-items:center; gap:7px; }
.report-action {
  display:flex; align-items:center; justify-content:center; box-sizing:border-box; min-height:38px;
  margin:0; padding:8px 13px; border:1px solid #dfe8ff; border-radius:999px;
  background:#e9efff; color:#2f54aa; font-size:13px; font-weight:700; line-height:1.4; white-space:nowrap;
}
.report-action::after { border:0; }
.report-action--primary { border-color:transparent; background:linear-gradient(110deg,#337bed,#6254e1); color:#fff; }
@media (max-width: 360px) {
  .report-action { padding:8px 10px; }
}
</style>
