<template>
  <view class="shell sky-page sky-page--planet">
    <NavigationBar :title="attemptId ? '测评详情' : '测评记录'" scene="planet" />
    <scroll-view class="page-scroll" scroll-y>
      <view class="history-content">
        <view v-if="error" class="gold-card history-empty"><text>{{ error }}</text><button class="gold-primary" @tap="load()">重试</button></view>
        <view v-else-if="loading && !records.length && !detail" class="gold-card history-empty"><text>正在读取测评记录…</text></view>
        <AssessmentReport v-else-if="detail" :result="detail.result_snapshot" :assessment-id="detail.assessment_id"
          :completed-at="detail.completed_at" show-retest @retest="retest" />
        <template v-else-if="records.length">
          <button v-for="record in records" :key="record.attempt_id" class="gold-card history-row" @tap="openDetail(record.attempt_id)">
            <image :src="assessmentIcon(record.result_snapshot.icon)" mode="aspectFit" />
            <view><text class="record-name">{{ record.result_snapshot.title }}</text><text class="record-heading">{{ record.result_snapshot.heading }}</text>
              <text class="gold-muted">{{ new Date(record.completed_at).toLocaleString() }}</text></view>
            <text class="record-arrow">›</text>
          </button>
          <button v-if="cursor" class="secondary" :disabled="loading" @tap="load(true)">加载更多</button>
        </template>
        <view v-else class="gold-card history-empty">
          <image src="/static/design/glyph-history-blue.png" mode="aspectFit" />
          <text class="record-name">还没有测评记录</text><text class="gold-muted">完成一次测评后，结果会显示在这里。</text>
          <button class="gold-primary history-cta" @tap="goToTests">去测评</button>
        </view>
      </view>
    </scroll-view>
    <canvas id="assessment-result-canvas" type="2d" class="result-canvas" />
  </view>
</template>
<script setup lang="ts">
import { ref } from 'vue'
import { onLoad, onShareAppMessage, onShow } from '@dcloudio/uni-app'
import NavigationBar from '@/components/NavigationBar/index.vue'
import { accountFeature, type PageOf } from '@/utils/feature-api'
import { toolById } from '@/utils/gold-catalog'
import { openAppPage, openTool } from '@/utils/navigate'
import AssessmentReport from './AssessmentReport.vue'
import { assessmentIcon } from '@/utils/assessment-catalog'
import { randomAssessmentShare } from './assessment-share'
import type { AssessmentAttempt } from './assessment-report'

const attemptId = ref('')
const detail = ref<AssessmentAttempt>()
const records = ref<AssessmentAttempt[]>([])
const cursor = ref<string | null>(null)
const loading = ref(true)
const error = ref('')
onLoad(query => { attemptId.value = query?.id ?? '' })
onShow(() => { void load() })
onShareAppMessage(() => {
  if (!detail.value) return { title: '趣味测评', path: '/packages/daily/assessment-list' }
  const share = randomAssessmentShare(detail.value.assessment_id, detail.value.result_snapshot.title)
  return { title: share.title, path: '/packages/daily/assessment?mode=' + detail.value.assessment_id }
})

async function load(append = false) {
  loading.value = true
  error.value = ''
  try {
    if (attemptId.value) {
      detail.value = await accountFeature('/assessment-attempts/' + encodeURIComponent(attemptId.value))
    } else {
      const query = append && cursor.value ? '?cursor=' + encodeURIComponent(cursor.value) : ''
      const page = await accountFeature<PageOf<AssessmentAttempt>>('/assessment-attempts' + query)
      records.value = append ? [...records.value, ...page.items] : page.items
      cursor.value = page.next_cursor
    }
  } catch (reason) {
    error.value = reason instanceof Error ? reason.message : '暂时无法读取测评记录，请重试'
  } finally {
    loading.value = false
  }
}
function openDetail(id: string) { openAppPage('/packages/daily/assessment-history?id=' + encodeURIComponent(id)) }
function goToTests() { openAppPage('/packages/daily/assessment-list') }
function retest() {
  const tool = detail.value && toolById(detail.value.assessment_id)
  if (tool) openTool(tool)
}
</script>
<style scoped>
.history-content { max-width:650px; display:grid; gap:9px; margin:auto; padding:12px 14px 25px; }
.result-canvas { position:fixed; left:-9999px; width:1px; height:1px; }
.history-row { width:100%; display:grid; grid-template-columns:45px minmax(0,1fr) auto; gap:9px; align-items:center; margin:0; text-align:left; color:#253865; line-height:1.45; }
.history-row image { width:44px; height:44px; }
.history-row text { display:block; }
.history-row::after { border:0; }
.record-name { font-weight:800; font-size:15px; }
.record-heading { color:#4e54ad; font-size:13px; }
.record-arrow { font-size:22px; color:#607ab3; }
.history-empty { display:grid; justify-items:center; gap:9px; padding:24px 14px; text-align:center; }
.history-empty image { width:52px; height:52px; }
.history-empty .history-cta { display:flex; align-items:center; justify-content:center; width:100%; max-width:220px; min-height:44px; margin:4px 0 0; padding:0 16px; border-radius:12px; font-size:14px; line-height:20px; }
.history-cta::after { border:0; }
</style>
