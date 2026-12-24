<template>
<view class="shell">
<NavigationBar title="退休年龄" background="var(--s-1-weak, #f5f7fa)">
</NavigationBar>
<scroll-view class="page-scroll" :scroll-y="true" :enhanced="true" :show-scrollbar="false">
<view class="page">
<ToolIntroCard title="估算自己的退休时间" description="按出生日期、性别和人员类型，估算退休年龄与退休年月。">
</ToolIntroCard>
<view class="card">
<text class="card__title">基本信息</text>
<view class="field-list">
<picker mode="date" :value="birthDate || todayDate" :end="todayDate" @change="handleAction1($event)">
<view class="field-row">
<view class="field-main">
<text class="field-label">出生日期</text>
<text :class="`picker-value ${birthDate ? '' : 'is-placeholder'}`">{{ birthDate || '请选择出生日期' }}</text>
</view>
</view>
</picker>
</view>
<text class="card__title" :style="{ marginTop: '16px' }">人员类型</text>
<view class="type-list">
<template v-for="(item, index1) in workerTypes" :key="index1">
<view :class="`type-item ${workerType === item.id ? 'is-active' : ''}`" @tap="handleAction2(item)">{{ item.label }}</view>
</template>
</view>
<view class="button-row">
<view class="calc-btn" @tap="onCalculate">开始计算</view>
</view>
</view>
<view class="result-card">
<view class="result-head">
<view>
<text class="result-label">预计退休年月</text>
<text class="result-value result-value-sm">{{ result.retireDate }}</text>
</view>
<text class="result-badge">{{ hasResult ? result.retireAgeText : '待计算' }}</text>
</view>
<view class="summary-grid">
<view class="summary-item">
<text class="summary-label">延迟月数</text>
<text class="summary-value">{{ result.delayText }}</text>
</view>
<view class="summary-item">
<text class="summary-label">原退休年月</text>
<text class="summary-value">{{ result.oldRetireDate }}</text>
</view>
</view>
<template v-if="hasResult">
<view class="detail-card">
<view class="detail-row">
<text class="detail-label">人员类型</text>
<text class="detail-value">{{ result.workerTypeText }}</text>
</view>
<view class="detail-row">
<text class="detail-label">弹性上限</text>
<text class="detail-value">{{ result.flexibleDate }}/ {{ result.flexibleAgeText }}</text>
</view>
<text class="detail-desc">{{ result.ruleText }}</text>
<text class="detail-tip">{{ result.summary }}</text>
<text class="reset-link" @tap="handleAction3()">重新填写</text>
</view>
</template>
<template v-else>
<text class="result-empty">选择出生日期和人员类型后，这里会显示退休年月估算。</text>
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

import { calculateRetirementAge } from './retirement-age.logic'

const workerTypes = [
  {
    id: 'male',
    label: '男职工',
    baseAgeMonths: 60 * 12,
    maxDelayMonths: 36,
    stepMonths: 4,
    finalAgeText: '63 岁',
  },
  {
    id: 'female55',
    label: '女性原 55 岁（管理/专技）',
    baseAgeMonths: 55 * 12,
    maxDelayMonths: 36,
    stepMonths: 4,
    finalAgeText: '58 岁',
  },
  {
    id: 'female50',
    label: '女性原 50 岁（普通工人）',
    baseAgeMonths: 50 * 12,
    maxDelayMonths: 60,
    stepMonths: 2,
    finalAgeText: '55 岁',
  },
]

const POLICY_START_YEAR = 2025

const POLICY_START_MONTH_INDEX = 0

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

function addMonths(date: Date, months: number) {
  const year = date.getFullYear()
  const monthIndex = date.getMonth() + months
  const day = date.getDate()
  const targetYear = year + Math.floor(monthIndex / 12)
  const targetMonth = ((monthIndex % 12) + 12) % 12
  const lastDate = new Date(targetYear, targetMonth + 1, 0).getDate()
  return new Date(targetYear, targetMonth, Math.min(day, lastDate))
}

function getMonthIndex(date: Date) {
  return date.getFullYear() * 12 + date.getMonth()
}

function getPolicyDelayMonths(
  oldRetireDate: Date,
  workerType: (typeof workerTypes)[number]
) {
  const oldMonthIndex = getMonthIndex(oldRetireDate)
  const startMonthIndex = POLICY_START_YEAR * 12 + POLICY_START_MONTH_INDEX
  if (oldMonthIndex < startMonthIndex) return 0
  const monthsAfterStart = oldMonthIndex - startMonthIndex
  const delayMonths = Math.floor(monthsAfterStart / workerType.stepMonths) + 1
  return Math.min(delayMonths, workerType.maxDelayMonths)
}

function formatAgeByMonths(totalMonths: number) {
  const years = Math.floor(totalMonths / 12)
  const months = totalMonths % 12
  if (!months) return `${years} 岁`
  return `${years} 岁 ${months} 个月`
}

function formatYearMonth(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  return `${year}-${month}`
}

const defaultResult = {
  retireDate: '--',
  retireAgeText: '--',
  flexibleDate: '--',
  flexibleAgeText: '--',
  delayText: '--',
  oldRetireDate: '--',
  workerTypeText: '--',
  ruleText: '选择出生日期和人员类型后开始计算',
  summary: '结果会按渐进式延迟退休规则粗略估算。',
}

const birthDate = shallowRef('')
const todayDate = shallowRef(formatDate(new Date()))
const workerType = shallowRef('male')
const hasResult = shallowRef(false)
const result = shallowRef(defaultResult)
onShareAppMessage(() => ({
    imageUrl: friendShareImage(),
    title: '输入出生日期，估算自己的退休时间',
    path: '/packages/tools/retirement-age/retirement-age',
  }))

onShareTimeline(() => ({
    imageUrl: timelineShareImage(),
    title: '退休年龄计算器：估算法定退休年月',
  }))

const clearResult = () => {
    hasResult.value = false
    result.value = defaultResult
  }

const onCalculate = () => {
    const type = workerTypes.find((item) => item.id === workerType.value)
    if (!birthDate.value) {
      uni.showToast({ title: '请选择出生日期', icon: 'none' })
      return
    }
    if (!type) {
      uni.showToast({ title: '请选择人员类型', icon: 'none' })
      return
    }

    const policy = calculateRetirementAge(birthDate.value, type.id as 'male' | 'female55' | 'female50')
    const oldRetireDate = parseDate(policy.oldRetireDate)
    const delayMonths = policy.delayMonths
    const retireDate = parseDate(policy.retireDate)
    const retireAgeMonths = policy.retireAgeMonths
    const flexibleAgeMonths = retireAgeMonths + 36
    const flexibleRetireDate = parseDate(policy.flexibleRetireDate)
    const ruleText = delayMonths
      ? `按规则延迟 ${delayMonths} 个月，最终不超过 ${type.finalAgeText}`
      : '原退休时间早于 2025 年，按原年龄估算'

    hasResult.value = true
    result.value = {
      retireDate: formatYearMonth(retireDate),
      retireAgeText: formatAgeByMonths(retireAgeMonths),
      flexibleDate: formatYearMonth(flexibleRetireDate),
      flexibleAgeText: formatAgeByMonths(flexibleAgeMonths),
      delayText: `${delayMonths} 个月`,
      oldRetireDate: formatYearMonth(oldRetireDate),
      workerTypeText: type.label,
      ruleText,
      summary: '结果按普通职工法定退休年龄估算，特殊工种、病退、灵活就业和地方办理细则可能不同。',
    }
  }

const handleAction1 = (e: any) => {
                  birthDate.value = e.detail.value
                  clearResult()
                }

const handleAction2 = (captured1: any) => {
                    workerType.value = captured1.id
                    clearResult()
                  }

const handleAction3 = () => {
                    birthDate.value = ''
                    workerType.value = 'male'
                    clearResult()
                  }
</script>

<style lang="scss" src="./retirement-age.scss"></style>
