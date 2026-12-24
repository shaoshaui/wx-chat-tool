<template>
<view class="shell">
<NavigationBar title="保质期计算" background="var(--s-1-weak, #f5f7fa)">
</NavigationBar>
<scroll-view class="page-scroll" :scroll-y="true" :enhanced="true" :show-scrollbar="false">
<view class="page">
<ToolIntroCard title="计算到期日和剩余天数" description="输入生产日期和保质期，快速判断商品是否临期或过期。">
</ToolIntroCard>
<view class="card">
<text class="card__title">保质期信息</text>
<view class="field-list">
<picker mode="date" :value="manufactureDate || todayDate" :end="todayDate" @change="handleAction1($event)">
<view class="field-row">
<view class="field-main">
<text class="field-label">生产日期</text>
<text :class="`picker-value ${manufactureDate ? '' : 'is-placeholder'}`">{{ manufactureDate || '请选择生产日期' }}</text>
</view>
</view>
</picker>
<view class="field-row">
<view class="field-main">
<text class="field-label">保质期</text>
<input class="field-input" type="number" :value="shelfLifeValue" placeholder="请输入保质期" placeholder-class="input-placeholder" @input="handleAction2($event)">
</input>
<view class="chip-row">
<template v-for="(item, index1) in unitOptions" :key="index1">
<view :class="`chip ${unitKey === item.id ? 'is-active' : ''}`" @tap="handleAction3(item)">{{ item.label }}</view>
</template>
</view>
</view>
</view>
</view>
<text class="helper-note">参考日按今天 {{ todayDate }}计算。</text>
<view class="button-row">
<view class="calc-btn" @tap="onCalculate">计算到期日</view>
</view>
</view>
<view :class="`result-card status-${result.statusTheme}`">
<view class="result-head">
<view>
<text class="result-label">到期参考日</text>
<text class="result-value result-value-sm">{{ result.expiryDate }}</text>
</view>
<text class="result-badge">{{ result.badge }}</text>
</view>
<template v-if="hasResult">
<view class="detail-card">
<text class="detail-desc">{{ result.statusText }}</text>
<text class="detail-tip">{{ result.distanceText }}</text>
<view class="detail-row">
<text class="detail-label">保质期</text>
<text class="detail-value">{{ result.shelfLifeText }}</text>
</view>
<text class="reset-link" @tap="handleAction4()">重新填写</text>
</view>
</template>
<template v-else>
<text class="result-empty">填好生产日期和保质期后，这里会显示到期参考日和当前状态。</text>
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

import { calculateExpiry, getShelfStatus } from './shelf-life.logic'

const unitOptions = [
  { id: 'day', label: '天' },
  { id: 'month', label: '月' },
  { id: 'year', label: '年' },
]

const STATUS_THEME_MAP: Record<string, { badge: string }> = {
  pending: { badge: '待计算' },
  fresh: { badge: '未过期' },
  warning: { badge: '快到期' },
  today: { badge: '今天到期' },
  expired: { badge: '已过期' },
}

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

function getMonthLastDate(year: number, monthIndex: number) {
  return new Date(year, monthIndex + 1, 0).getDate()
}

function addDays(date: Date, days: number) {
  const result = new Date(date)
  result.setDate(result.getDate() + days)
  return result
}

function addMonths(date: Date, months: number) {
  const year = date.getFullYear()
  const monthIndex = date.getMonth() + months
  const day = date.getDate()
  const targetYear = year + Math.floor(monthIndex / 12)
  const targetMonth = ((monthIndex % 12) + 12) % 12
  const lastDate = getMonthLastDate(targetYear, targetMonth)
  return new Date(targetYear, targetMonth, Math.min(day, lastDate))
}

function addYears(date: Date, years: number) {
  const targetYear = date.getFullYear() + years
  const targetMonth = date.getMonth()
  const day = date.getDate()
  const lastDate = getMonthLastDate(targetYear, targetMonth)
  return new Date(targetYear, targetMonth, Math.min(day, lastDate))
}

function getDayDiff(startDate: Date, endDate: Date) {
  const start = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate())
  const end = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate())
  return Math.round((end.getTime() - start.getTime()) / (24 * 60 * 60 * 1000))
}

function getUnitText(value: number, unitKey: string) {
  const unitMap: Record<string, string> = { day: '天', month: '个月', year: '年' }
  return `${value} ${unitMap[unitKey]}`
}

function calculateExpiryDate(manufactureDate: Date, shelfLifeValue: number, unitKey: string) {
  if (unitKey === 'day') return addDays(manufactureDate, shelfLifeValue - 1)
  if (unitKey === 'month') return addDays(addMonths(manufactureDate, shelfLifeValue), -1)
  return addDays(addYears(manufactureDate, shelfLifeValue), -1)
}

const defaultResult = {
  expiryDate: '--',
  badge: STATUS_THEME_MAP.pending.badge,
  statusText: '--',
  distanceText: '--',
  shelfLifeText: '--',
  statusTheme: 'pending',
}

const manufactureDate = shallowRef('')
const todayDate = shallowRef(formatDate(new Date()))
const shelfLifeValue = shallowRef('')
const unitKey = shallowRef('month')
const hasResult = shallowRef(false)
const result = shallowRef(defaultResult)
onShareAppMessage(() => ({
    imageUrl: friendShareImage(),
    title: '商品什么时候过期？输入生产日期和保质期就能算',
    path: '/packages/tools/shelf-life/shelf-life',
  }))

onShareTimeline(() => ({
    imageUrl: timelineShareImage(),
    title: '保质期计算器：快速判断到期日和剩余天数',
  }))

const clearResult = () => {
    hasResult.value = false
    result.value = defaultResult
  }

const onCalculate = () => {
    const value = Number(shelfLifeValue.value)
    if (!manufactureDate.value) {
      uni.showToast({ title: '请选择生产日期', icon: 'none' })
      return
    }
    if (!Number.isInteger(value) || value <= 0) {
      uni.showToast({ title: '保质期请填写正整数', icon: 'none' })
      return
    }
    if (value > 9999) {
      uni.showToast({ title: '保质期数值看起来有点大', icon: 'none' })
      return
    }

    const expiryDate = calculateExpiry(manufactureDate.value, value, unitKey.value as 'day' | 'month' | 'year')
    const diffFromReference = getShelfStatus(expiryDate, todayDate.value).remainingDays
    const shelfLifeText = getUnitText(value, unitKey.value)

    let statusTheme = 'fresh'
    let statusText = ''
    let distanceText = ''

    if (diffFromReference > 7) {
      statusTheme = 'fresh'
      statusText = '当前还在保质期内'
      distanceText = `距离到期还有 ${diffFromReference} 天`
    } else if (diffFromReference > 0) {
      statusTheme = 'warning'
      statusText = '已经临近到期'
      distanceText = `距离到期还有 ${diffFromReference} 天`
    } else if (diffFromReference === 0) {
      statusTheme = 'today'
      statusText = '今天就是到期参考日'
      distanceText = '建议尽快食用或使用'
    } else {
      statusTheme = 'expired'
      statusText = '已经超过保质期'
      distanceText = `已过期 ${Math.abs(diffFromReference)} 天`
    }

    hasResult.value = true
    result.value = {
      expiryDate,
      badge: STATUS_THEME_MAP[statusTheme].badge,
      statusText,
      distanceText,
      shelfLifeText,
      statusTheme,
    }
  }

const handleAction1 = (e: any) => {
                  manufactureDate.value = e.detail.value
                  clearResult()
                }

const handleAction2 = (e: any) => {
                      shelfLifeValue.value = e.detail.value
                      clearResult()
                    }

const handleAction3 = (captured1: any) => {
                          unitKey.value = captured1.id
                          clearResult()
                        }

const handleAction4 = () => {
                    manufactureDate.value = ''
                    shelfLifeValue.value = ''
                    unitKey.value = 'month'
                    clearResult()
                  }
</script>

<style lang="scss" src="./shelf-life.scss"></style>
