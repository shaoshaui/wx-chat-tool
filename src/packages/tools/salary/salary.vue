<template>
<view class="shell">
<NavigationBar title="工资计算器" background="var(--s-1-weak, #f5f7fa)">
</NavigationBar>
<scroll-view class="page-scroll" :scroll-y="true" :enhanced="true" :show-scrollbar="false">
<view class="page">
<ToolIntroCard title="算算每月税后到手工资" description="根据税前工资、五险一金和专项附加扣除，估算个税与到手收入。">
</ToolIntroCard>
<view class="card">
<text class="card__title">薪资信息</text>
<view class="field-list">
<view class="field-row">
<view class="field-main">
<text class="field-label">税前月薪</text>
<input class="field-input" type="digit" :value="grossSalary" placeholder="请输入税前月薪" placeholder-class="input-placeholder" @input="handleAction1($event)">
</input>
</view>
<text class="field-unit">元</text>
</view>
<view class="field-row">
<view class="field-main">
<view class="field-label-row">
<text class="field-label">五险个人扣除</text>
<text class="social-total">合计 {{ socialTotalRate }}%</text>
</view>
<view class="social-list">
<template v-for="(item, index) in socialItems" :key="index">
<view class="social-item">
<view class="social-name-wrap">
<text class="social-name">{{ item.name }}</text>
<template v-if="item.payer">
<text class="social-payer">{{ item.payer }}</text>
</template>
</view>
<view class="social-rate-box">
<input class="social-rate-input" type="digit" :value="item.rate" @input="handleAction2($event, index)">
</input>
<text class="social-rate-unit">%</text>
</view>
<text class="social-amount">{{ item.amount }}</text>
</view>
</template>
</view>
<text class="social-note">标注“单位缴纳”的项目通常个人无需缴纳，如有特殊情况可自行调整比例。</text>
</view>
</view>
<view class="field-row">
<view class="field-main">
<text class="field-label">公积金个人比例</text>
<view class="fund-input-row">
<input class="field-input" type="digit" :value="fundRate" placeholder="请输入公积金比例" placeholder-class="input-placeholder" @input="handleAction3($event)">
</input>
<view class="quick-fund-row">
<template v-for="(item, index1) in quickFundRates" :key="index1">
<view :class="`chip ${fundRate === item ? 'is-active' : ''}`" @tap="handleAction4(item)">{{ item }}%</view>
</template>
</view>
</view>
</view>
<text class="field-unit">%</text>
</view>
<view class="field-row">
<view class="field-main">
<text class="field-label">专项附加扣除</text>
<input class="field-input" type="digit" :value="specialDeduction" placeholder="没有可不填" placeholder-class="input-placeholder" @input="handleAction5($event)">
</input>
</view>
<text class="field-unit">元</text>
</view>
</view>
<view class="button-row">
<view class="calc-btn" @tap="onCalculate">计算到手工资</view>
</view>
</view>
<view class="result-card">
<view class="result-head">
<view>
<text class="result-label">预计到手</text>
<text class="result-value result-value-sm">{{ result.takeHome }}</text>
</view>
<text class="result-badge">{{ hasResult ? result.netRate : '待计算' }}</text>
</view>
<view class="summary-grid">
<view class="summary-item">
<text class="summary-label">个人所得税</text>
<text class="summary-value">{{ result.tax }}</text>
</view>
<view class="summary-item">
<text class="summary-label">五险一金</text>
<text class="summary-value">{{ result.contribution }}</text>
</view>
</view>
<template v-if="hasResult">
<view class="detail-card">
<view class="detail-row">
<text class="detail-label">五险扣除</text>
<text class="detail-value">{{ result.social }}</text>
</view>
<view class="detail-row">
<text class="detail-label">公积金扣除</text>
<text class="detail-value">{{ result.fund }}</text>
</view>
<view class="detail-row">
<text class="detail-label">应纳税所得额</text>
<text class="detail-value">{{ result.taxable }}</text>
</view>
<text class="detail-tip">按 5000 元起征点和月度速算扣除数估算。</text>
<text class="reset-link" @tap="handleAction6()">重新计算</text>
</view>
</template>
<template v-else>
<text class="result-empty">填好税前月薪后，这里会显示到手工资、个税和扣除明细。</text>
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

import { calculateMonthlyTax } from './salary.logic'

const TAX_THRESHOLD = 5000

const taxBrackets = [
  { limit: 3000, rate: 0.03, deduction: 0 },
  { limit: 12000, rate: 0.1, deduction: 210 },
  { limit: 25000, rate: 0.2, deduction: 1410 },
  { limit: 35000, rate: 0.25, deduction: 2660 },
  { limit: 55000, rate: 0.3, deduction: 4410 },
  { limit: 80000, rate: 0.35, deduction: 7160 },
  { limit: Infinity, rate: 0.45, deduction: 15160 },
]

type SocialItem = { name: string; rate: string; amount: string; payer?: string }

const defaultSocialItems: SocialItem[] = [
  { name: '养老保险', rate: '8', amount: '--' },
  { name: '医疗保险', rate: '2', amount: '--' },
  { name: '失业保险', rate: '0.5', amount: '--' },
  { name: '工伤保险', rate: '0', amount: '--', payer: '单位缴纳' },
  { name: '生育保险', rate: '0', amount: '--', payer: '单位缴纳' },
]

const emptyResult = {
  takeHome: '--',
  tax: '--',
  contribution: '--',
  social: '--',
  fund: '--',
  taxable: '--',
  netRate: '待计算',
}

function formatMoney(value: number) {
  return `${value.toFixed(2)} 元`
}

function calculateTax(taxableIncome: number) {
  return calculateMonthlyTax(taxableIncome)
}

const grossSalary = shallowRef('')
const socialItems = shallowRef(defaultSocialItems)
const socialTotalRate = shallowRef('10.5')
const fundRate = shallowRef('7')
const specialDeduction = shallowRef('')
const hasResult = shallowRef(false)
const result = shallowRef(emptyResult)
const quickFundRates = ['5', '7', '12']

onShareAppMessage(() => ({
    imageUrl: friendShareImage(),
    title: '税后工资到手多少？五险一金和个税一起算',
    path: '/packages/tools/salary/salary',
  }))

onShareTimeline(() => ({
    imageUrl: timelineShareImage(),
    title: '工资计算器：估算税后到手收入',
  }))

const getSocialRateTotal = (items = socialItems.value) =>
    items.reduce((total, item) => total + Number(item.rate || 0), 0)

const updateSocialPreview = (nextGross = grossSalary.value, items = socialItems.value) => {
    const gross = Number(nextGross || 0)
    const nextItems = items.map((item) => {
      const rate = Number(item.rate || 0)
      return {
        ...item,
        amount: gross > 0 ? formatMoney((gross * rate) / 100) : '--',
      }
    })
    const total = getSocialRateTotal(nextItems).toFixed(1).replace(/\.0$/, '')
    socialItems.value = nextItems
    socialTotalRate.value = total
  }

const onCalculate = () => {
    const gross = Number(grossSalary.value)
    const socialRate = getSocialRateTotal()
    const fund = Number(fundRate.value || 0)
    const special = Number(specialDeduction.value || 0)

    if (!gross || gross <= 0) {
      uni.showToast({ title: '请填写税前月薪', icon: 'none' })
      return
    }
    if (socialRate < 0 || fund < 0 || special < 0) {
      uni.showToast({ title: '扣除项不能为负数', icon: 'none' })
      return
    }

    updateSocialPreview()
    const socialAmount = (gross * socialRate) / 100
    const fundAmount = (gross * fund) / 100
    const contribution = socialAmount + fundAmount
    const taxableIncome = Math.max(gross - contribution - special - TAX_THRESHOLD, 0)
    const tax = calculateTax(taxableIncome)
    const takeHome = Math.max(gross - contribution - tax, 0)
    const netRate = `${Math.round((takeHome / gross) * 100)}% 到手`

    hasResult.value = true
    result.value = {
      takeHome: formatMoney(takeHome),
      tax: formatMoney(tax),
      contribution: formatMoney(contribution),
      social: formatMoney(socialAmount),
      fund: formatMoney(fundAmount),
      taxable: formatMoney(taxableIncome),
      netRate,
    }
  }

const handleAction1 = (e: any) => {
                      grossSalary.value = e.detail.value
                      updateSocialPreview(e.detail.value)
                    }

const handleAction2 = (e: any, captured1: any) => {
                              const next = socialItems.value.map((row, i) =>
                                i === captured1 ? { ...row, rate: e.detail.value } : row
                              )
                              updateSocialPreview(grossSalary.value, next)
                            }

const handleAction3 = (e: any) => { fundRate.value = e.detail.value }

const handleAction4 = (captured1: any) => { fundRate.value = captured1 }

const handleAction5 = (e: any) => { specialDeduction.value = e.detail.value }

const handleAction6 = () => {
                    hasResult.value = false
                    result.value = emptyResult
                  }
</script>

<style lang="scss" src="./salary.scss"></style>
