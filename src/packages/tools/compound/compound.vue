<template>
<view class="shell">
<NavigationBar title="复利 / 定投" background="var(--s-1-weak, #f5f7fa)">
</NavigationBar>
<scroll-view class="page-scroll" :scroll-y="true" :enhanced="true" :show-scrollbar="false">
<view class="page">
<ToolIntroCard title="估算复利和定投结果" description="输入本金、每月投入、收益率和期限，查看期末总额与收益。">
</ToolIntroCard>
<view class="card">
<text class="card__title">投资参数</text>
<view class="field-list">
<view class="field-row">
<view class="field-main">
<text class="field-label">初始本金</text>
<input class="field-input" type="digit" :value="principalValue" placeholder="可以填 0" placeholder-class="input-placeholder" @input="handleAction1($event)">
</input>
</view>
<text class="field-unit">元</text>
</view>
<view class="field-row">
<view class="field-main">
<text class="field-label">每月定投</text>
<input class="field-input" type="digit" :value="monthlyValue" placeholder="可以填 0" placeholder-class="input-placeholder" @input="handleAction2($event)">
</input>
</view>
<text class="field-unit">元</text>
</view>
<view class="field-row">
<view class="field-main">
<text class="field-label">年化收益率</text>
<input class="field-input" type="digit" :value="annualRateValue" placeholder="例如 5" placeholder-class="input-placeholder" @input="handleAction3($event)">
</input>
<view class="quick-row">
<template v-for="(item, index1) in quickRateOptions" :key="index1">
<view :class="`chip ${annualRateValue === item ? 'is-active' : ''}`" @tap="handleAction4(item)">{{ item }}%</view>
</template>
</view>
</view>
<text class="field-unit">%</text>
</view>
<view class="field-row">
<view class="field-main">
<text class="field-label">投资年限</text>
<input class="field-input" type="digit" :value="yearsValue" placeholder="例如 10" placeholder-class="input-placeholder" @input="handleAction5($event)">
</input>
<view class="quick-row">
<template v-for="(item, index2) in quickYearOptions" :key="index2">
<view :class="`chip ${yearsValue === item ? 'is-active' : ''}`" @tap="handleAction6(item)">{{ item }}年</view>
</template>
</view>
</view>
<text class="field-unit">年</text>
</view>
</view>
<view class="button-row">
<view class="calc-btn" @tap="onCalculate">开始计算</view>
</view>
</view>
<view class="result-card">
<view class="result-head">
<view>
<text class="result-label">预计总资产</text>
<text class="result-value">{{ result.totalAssetsCompact }}</text>
</view>
<text class="result-badge">{{ hasResult ? result.planLabel : '待计算' }}</text>
</view>
<view class="summary-grid">
<view class="summary-item">
<text class="summary-label">累计投入</text>
<text class="summary-value">{{ result.totalInvested }}</text>
</view>
<view class="summary-item">
<text class="summary-label">累计收益</text>
<text class="summary-value">{{ result.totalProfit }}</text>
</view>
</view>
<template v-if="hasResult">
<view class="detail-card">
<view class="detail-row">
<text class="detail-label">收益率</text>
<text class="detail-value">{{ result.profitRate }}</text>
</view>
<view class="detail-row">
<text class="detail-label">等效月利率</text>
<text class="detail-value">{{ result.monthlyRate }}</text>
</view>
<view class="detail-row">
<text class="detail-label">本金终值</text>
<text class="detail-value">{{ result.principalFuture }}</text>
</view>
<view class="detail-row">
<text class="detail-label">定投终值</text>
<text class="detail-value">{{ result.sipFuture }}</text>
</view>
<text class="detail-desc">{{ result.summary }}</text>
<text class="detail-tip">精确值：{{ result.totalAssets }}</text>
<text class="reset-link" @tap="onReset">重新填写</text>
</view>
</template>
<template v-else>
<text class="result-empty">填好本金、定投、收益率和年限后，这里会显示复利结果。</text>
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

import { calculateCompound } from './compound.logic'

const quickRateOptions = ['1', '3', '5', '8', '10']

const quickYearOptions = ['1', '3', '5', '10', '20']

const defaultResult = {
  totalAssetsCompact: '--',
  totalAssets: '--',
  totalInvested: '--',
  totalProfit: '--',
  profitRate: '--',
  monthlyRate: '--',
  principalFuture: '--',
  sipFuture: '--',
  planLabel: '',
  summary: '',
}

function formatMoney(value: number) {
  const fixed = Number(value || 0).toFixed(2)
  return `${fixed.replace(/\B(?=(\d{3})+(?!\d))/g, ',')} 元`
}

function trimZero(value: number) {
  return Number(value || 0)
    .toFixed(2)
    .replace(/\.0+$/, '')
    .replace(/(\.\d*[1-9])0+$/, '$1')
}

function formatCompactMoney(value: number) {
  const amount = Number(value || 0)
  if (amount >= 100000000) return `${trimZero(amount / 100000000)} 亿`
  if (amount >= 10000) return `${trimZero(amount / 10000)} 万`
  return trimZero(amount)
}

function formatPercent(value: number, digits = 1) {
  return `${Number(value || 0)
    .toFixed(digits)
    .replace(/\.0+$/, '')
    .replace(/(\.\d*[1-9])0+$/, '$1')}%`
}

const principalValue = shallowRef('')
const monthlyValue = shallowRef('')
const annualRateValue = shallowRef('')
const yearsValue = shallowRef('')
const hasResult = shallowRef(false)
const result = shallowRef(defaultResult)
onShareAppMessage(() => ({
    imageUrl: friendShareImage(),
    title: '长期复利和每月定投，算一下未来能有多少',
    path: '/packages/tools/compound/compound',
  }))

onShareTimeline(() => ({
    imageUrl: timelineShareImage(),
    title: '复利 / 定投计算器：估算长期收益结果',
  }))

const clearResult = () => {
    hasResult.value = false
    result.value = defaultResult
  }

const onCalculate = () => {
    const principal = Number(principalValue.value || 0)
    const monthly = Number(monthlyValue.value || 0)
    const annualRate = Number(annualRateValue.value)
    const years = Number(yearsValue.value)

    if (principal === 0 && monthly === 0) {
      uni.showToast({ title: '请至少填写本金或每月定投', icon: 'none' })
      return
    }
    if (principal < 0 || monthly < 0) {
      uni.showToast({ title: '金额不能是负数', icon: 'none' })
      return
    }
    if (principal > 1000000000 || monthly > 100000000) {
      uni.showToast({ title: '金额看起来有点大，检查一下', icon: 'none' })
      return
    }
    if (Number.isNaN(annualRate) || annualRate < 0 || annualRate > 100) {
      uni.showToast({ title: '年化收益率建议填 0 到 100', icon: 'none' })
      return
    }
    if (Number.isNaN(years) || years < 0.5 || years > 80) {
      uni.showToast({ title: '投资年限建议填 0.5 到 80 年', icon: 'none' })
      return
    }

    const calculation = calculateCompound(principal, monthly, annualRate, years)
    const { months, monthlyRate, principalFuture, contributionsFuture: sipFuture } = calculation
    const totalAssets = calculation.total
    const totalInvested = calculation.invested
    const totalProfit = calculation.profit
    const profitRate = totalInvested > 0 ? (totalProfit / totalInvested) * 100 : 0

    hasResult.value = true
    result.value = {
      totalAssetsCompact: formatCompactMoney(totalAssets),
      totalAssets: formatMoney(totalAssets),
      totalInvested: formatMoney(totalInvested),
      totalProfit: formatMoney(totalProfit),
      profitRate: formatPercent(profitRate, 1),
      monthlyRate: formatPercent(monthlyRate * 100, 2),
      principalFuture: formatMoney(principalFuture),
      sipFuture: formatMoney(sipFuture),
      planLabel: `${months} 个月`,
      summary:
        '按月复利估算，并默认每月月末投入一次定投；这里先把年化收益率换算成等效月收益率，再计算整段持有结果。',
    }
  }

const onReset = () => {
    principalValue.value = ''
    monthlyValue.value = ''
    annualRateValue.value = ''
    yearsValue.value = ''
    clearResult()
  }

const handleAction1 = (e: any) => {
                      principalValue.value = e.detail.value
                      clearResult()
                    }

const handleAction2 = (e: any) => {
                      monthlyValue.value = e.detail.value
                      clearResult()
                    }

const handleAction3 = (e: any) => {
                      annualRateValue.value = e.detail.value
                      clearResult()
                    }

const handleAction4 = (captured1: any) => {
                          annualRateValue.value = captured1
                          clearResult()
                        }

const handleAction5 = (e: any) => {
                      yearsValue.value = e.detail.value
                      clearResult()
                    }

const handleAction6 = (captured1: any) => {
                          yearsValue.value = captured1
                          clearResult()
                        }
</script>

<style lang="scss" src="./compound.scss"></style>
