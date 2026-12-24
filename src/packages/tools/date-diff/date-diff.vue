<template>
<view class="shell">
<NavigationBar title="日期间隔" background="var(--s-1-weak, #f5f7fa)">
</NavigationBar>
<scroll-view class="page-scroll" :scroll-y="true" :enhanced="true" :show-scrollbar="false">
<view class="page">
<ToolIntroCard title="算天数，也能反推日期" description="可计算两个日期的间隔，也可按指定天数推算前后日期。">
</ToolIntroCard>
<view class="card">
<text class="card__title">日期间隔</text>
<view class="field-list">
<picker mode="date" :value="startDate" @change="handleAction1($event)">
<view class="field-row">
<view class="field-main">
<text class="field-label">开始日期</text>
<text class="picker-value">{{ startDate || '请选择' }}</text>
</view>
</view>
</picker>
<picker mode="date" :value="endDate" @change="handleAction2($event)">
<view class="field-row">
<view class="field-main">
<text class="field-label">结束日期</text>
<text class="picker-value">{{ endDate || '请选择' }}</text>
</view>
</view>
</picker>
</view>
<view class="button-row">
<view class="calc-btn" @tap="onCalculateInterval">计算间隔</view>
</view>
</view>
<view class="result-card">
<view class="result-head">
<view>
<text class="result-label">相差天数</text>
<text class="result-value result-value-sm">{{ intervalResult.daysText }}</text>
</view>
<text class="result-badge">{{ hasIntervalResult ? '已计算' : '待计算' }}</text>
</view>
<view class="summary-grid">
<view class="summary-item">
<text class="summary-label">含首尾</text>
<text class="summary-value">{{ intervalResult.inclusiveText }}</text>
</view>
<view class="summary-item">
<text class="summary-label">折合周数</text>
<text class="summary-value">{{ intervalResult.weekText }}</text>
</view>
</view>
<view class="detail-row">
<text class="detail-label">工作日</text>
<text class="detail-value">{{ intervalResult.weekdayText }}</text>
</view>
<text class="detail-desc">{{ intervalResult.directionText }}</text>
<template v-if="hasIntervalResult">
<text class="reset-link" @tap="handleAction3()">重置间隔</text>
</template>
</view>
<view class="card">
<text class="card__title">日期推算</text>
<view class="field-list">
<picker mode="date" :value="baseDate" @change="handleAction4($event)">
<view class="field-row">
<view class="field-main">
<text class="field-label">基准日期</text>
<text class="picker-value">{{ baseDate || '请选择' }}</text>
</view>
</view>
</picker>
<view class="field-row">
<view class="field-main">
<text class="field-label">偏移天数</text>
<input class="field-input" type="number" :value="offsetDays" placeholder="例如 30" placeholder-class="input-placeholder" @input="handleAction5($event)">
</input>
<view class="direction-row">
<view :class="`chip ${offsetDirection === 'before' ? 'is-active' : ''}`" @tap="handleAction6()">之前</view>
<view :class="`chip ${offsetDirection === 'after' ? 'is-active' : ''}`" @tap="handleAction7()">之后</view>
</view>
</view>
<text class="field-unit">天</text>
</view>
</view>
<view class="button-row">
<view class="calc-btn" @tap="onCalculateOffset">推算日期</view>
</view>
</view>
<view class="result-card">
<view class="result-head">
<view>
<text class="result-label">目标日期</text>
<text class="result-value result-value-sm">{{ offsetResult.targetDate }}</text>
</view>
<text class="result-badge">{{ hasOffsetResult ? '已推算' : '待计算' }}</text>
</view>
<template v-if="hasOffsetResult">
<view class="detail-card">
<view class="detail-row">
<text class="detail-label">基准</text>
<text class="detail-value">{{ offsetResult.baseDate }}</text>
</view>
<view class="detail-row">
<text class="detail-label">偏移</text>
<text class="detail-value">{{ offsetResult.directionText }}{{ offsetResult.offsetText }}</text>
</view>
<text class="reset-link" @tap="handleAction8()">重置推算</text>
</view>
</template>
<template v-else>
<text class="result-empty">选择基准日期并填写天数后，这里会显示推算结果。</text>
</template>
</view>
</view>
</scroll-view>
</view>
</template>

<script setup lang="ts">
import { friendShareImage, timelineShareImage } from '@/utils/share'
import { shallowRef } from 'vue'

import { onShareAppMessage, onShareTimeline } from '@dcloudio/uni-app'


import NavigationBar from '@/components/NavigationBar/index.vue'

import ToolIntroCard from '@/packages/tools/components/ToolIntroCard/index.vue'

import { addCalendarDays, calendarDayDiff, countWeekdays as countCalendarWeekdays } from './date-diff.logic'

function formatDate(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function parseDate(dateString: string) {
  const [year, month, day] = String(dateString || '').split('-').map(Number)
  return new Date(year, month - 1, day)
}

function cloneDateOnly(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

function addDays(date: Date, days: number) {
  return parseDate(addCalendarDays(formatDate(date), days))
}

function getDayDiff(startDate: Date, endDate: Date) {
  return calendarDayDiff(formatDate(startDate), formatDate(endDate))
}

function countWeekdays(startDate: Date, endDate: Date) {
  return Math.abs(countCalendarWeekdays(formatDate(startDate), formatDate(endDate), true))
}

function getWeekText(days: number) {
  const weeks = Math.floor(days / 7)
  const restDays = days % 7
  if (!weeks) return `${restDays} 天`
  if (!restDays) return `${weeks} 周`
  return `${weeks} 周 ${restDays} 天`
}

const today = formatDate(new Date())

const defaultInterval = {
  daysText: '--',
  inclusiveText: '--',
  weekText: '--',
  weekdayText: '--',
  directionText: '选择日期后开始计算',
}

const defaultOffset = {
  targetDate: '--',
  baseDate: '--',
  offsetText: '--',
  directionText: '--',
}

const startDate = shallowRef(today)
const endDate = shallowRef(today)
const baseDate = shallowRef(today)
const offsetDays = shallowRef('30')
const offsetDirection = shallowRef('after')
const hasIntervalResult = shallowRef(false)
const hasOffsetResult = shallowRef(false)
const intervalResult = shallowRef(defaultInterval)
const offsetResult = shallowRef(defaultOffset)
onShareAppMessage(() => ({
    imageUrl: friendShareImage(),
    title: '两个日期相差几天？也能反推前后日期',
    path: '/packages/tools/date-diff/date-diff',
  }))

onShareTimeline(() => ({
    imageUrl: timelineShareImage(),
    title: '日期间隔计算器：算天数、推日期',
  }))

const onCalculateInterval = () => {
    if (!startDate.value || !endDate.value) {
      uni.showToast({ title: '请选择两个日期', icon: 'none' })
      return
    }
    const start = parseDate(startDate.value)
    const end = parseDate(endDate.value)
    const signedDiff = getDayDiff(start, end)
    const days = Math.abs(signedDiff)
    if (days > 36500) {
      uni.showToast({ title: '日期跨度有点大', icon: 'none' })
      return
    }
    let directionText = '两个日期是同一天'
    if (signedDiff > 0) directionText = '结束日期晚于开始日期'
    else if (signedDiff < 0) directionText = '结束日期早于开始日期'

    hasIntervalResult.value = true
    intervalResult.value = {
      daysText: `${days} 天`,
      inclusiveText: `${days + 1} 天`,
      weekText: getWeekText(days),
      weekdayText: `${countWeekdays(start, end)} 天`,
      directionText,
    }
  }

const onCalculateOffset = () => {
    const offsetInput = String(offsetDays.value || '').trim()
    const days = Number(offsetDays.value)
    if (!baseDate.value) {
      uni.showToast({ title: '请选择基准日期', icon: 'none' })
      return
    }
    if (!offsetInput || !Number.isInteger(days) || days < 0) {
      uni.showToast({ title: '天数请填写非负整数', icon: 'none' })
      return
    }
    if (days > 36500) {
      uni.showToast({ title: '天数有点大', icon: 'none' })
      return
    }
    const base = parseDate(baseDate.value)
    const sign = offsetDirection.value === 'before' ? -1 : 1
    const target = addDays(base, sign * days)
    hasOffsetResult.value = true
    offsetResult.value = {
      targetDate: formatDate(target),
      baseDate: baseDate.value,
      offsetText: `${days} 天`,
      directionText: offsetDirection.value === 'before' ? '之前' : '之后',
    }
  }

const handleAction1 = (e: any) => {
                  startDate.value = e.detail.value
                  hasIntervalResult.value = false
                  intervalResult.value = defaultInterval
                }

const handleAction2 = (e: any) => {
                  endDate.value = e.detail.value
                  hasIntervalResult.value = false
                  intervalResult.value = defaultInterval
                }

const handleAction3 = () => {
                  startDate.value = today
                  endDate.value = today
                  hasIntervalResult.value = false
                  intervalResult.value = defaultInterval
                }

const handleAction4 = (e: any) => {
                  baseDate.value = e.detail.value
                  hasOffsetResult.value = false
                  offsetResult.value = defaultOffset
                }

const handleAction5 = (e: any) => {
                      offsetDays.value = e.detail.value
                      hasOffsetResult.value = false
                      offsetResult.value = defaultOffset
                    }

const handleAction6 = () => {
                        offsetDirection.value = 'before'
                        hasOffsetResult.value = false
                        offsetResult.value = defaultOffset
                      }

const handleAction7 = () => {
                        offsetDirection.value = 'after'
                        hasOffsetResult.value = false
                        offsetResult.value = defaultOffset
                      }

const handleAction8 = () => {
                    baseDate.value = today
                    offsetDays.value = '30'
                    offsetDirection.value = 'after'
                    hasOffsetResult.value = false
                    offsetResult.value = defaultOffset
                  }
</script>

<style lang="scss" src="./date-diff.scss"></style>
