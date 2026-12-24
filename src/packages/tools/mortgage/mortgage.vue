<template>
<view class="shell sky-page">
<NavigationBar title="房贷计算器" scene="blue" />
<scroll-view class="page-scroll" :scroll-y="true" :enhanced="true" :show-scrollbar="false">
<view class="page">
<view class="mortgage-intro">
  <image src="/static/design/glyph-home-blue.png" mode="aspectFit" />
  <view><text>按贷款方案估算月供</text><text>支持商业贷、公积金及组合贷，查看总利息与还款明细。</text></view>
</view>
<view class="card loan-plan">
<text class="card__title">贷款方案</text>
<view class="segment-row">
<template v-for="(item, index1) in loanTypes" :key="index1">
<view :class="`segment-item ${loanType === item.value ? 'is-active' : ''}`" @tap="handleAction1(item)">{{ item.label }}</view>
</template>
</view>
<view class="segment-row">
<template v-for="(item, index2) in repayTypes" :key="index2">
<view :class="`segment-item ${repayType === item.value ? 'is-active' : ''}`" @tap="handleAction2(item)">{{ item.label }}</view>
</template>
</view>
<view class="field-list">
<view class="field-row">
<view class="field-main">
<text class="field-label">房屋总价</text>
<input class="field-input" type="digit" :value="houseTotalPrice" placeholder="可选，用于辅助计算贷款" placeholder-class="input-placeholder" @input="handleAction3($event)">
</input>
</view>
<text class="field-unit">万元</text>
</view>
<view class="field-row">
<view class="field-main">
<view class="field-label-row">
<text class="field-label">首付比例</text>
<template v-if="helperDownPaymentAmount">
<text class="down-payment-inline">首付 {{ helperDownPaymentAmount }}万</text>
</template>
</view>
<view class="down-input-row">
<input class="field-input" type="digit" :value="downPaymentRate" placeholder="可手动填写" placeholder-class="input-placeholder" @input="handleAction4($event)">
</input>
<view class="quick-down-row">
<template v-for="(item, index3) in downPaymentOptions" :key="index3">
<view :class="`chip ${downPaymentRate === item ? 'is-active' : ''}`" @tap="handleAction5(item)">{{ item }}%</view>
</template>
</view>
</view>
</view>
<text class="field-unit">%</text>
</view>
<template v-if="loanType !== 'fund'">
<view class="field-row">
<view class="field-main">
<text class="field-label">商业贷款金额</text>
<input class="field-input" type="digit" :value="commercialAmount" placeholder="请输入商业贷款金额" placeholder-class="input-placeholder" @input="handleAction6($event)">
</input>
</view>
<text class="field-unit">万元</text>
</view>
</template>
<template v-if="loanType !== 'commercial'">
<view class="field-row">
<view class="field-main">
<text class="field-label">公积金贷款金额</text>
<input class="field-input" type="digit" :value="fundAmount" placeholder="请输入公积金贷款金额" placeholder-class="input-placeholder" @input="handleAction7($event)">
</input>
</view>
<text class="field-unit">万元</text>
</view>
</template>
<view class="field-row">
<view class="field-main">
<text class="field-label">贷款年限</text>
<view class="year-input-row">
<input class="field-input" type="number" :value="years" placeholder="请输入贷款年限" placeholder-class="input-placeholder" @input="handleAction8($event)">
</input>
<view class="quick-year-row">
<template v-for="(item, index4) in quickYears" :key="index4">
<view :class="`chip ${years === item ? 'is-active' : ''}`" @tap="handleAction9(item)">{{ item }}年</view>
</template>
</view>
</view>
</view>
<text class="field-unit">年</text>
</view>
<template v-if="loanType !== 'fund'">
<view class="field-row">
<view class="field-main">
<text class="field-label">商业贷年利率</text>
<input class="field-input" type="digit" :value="commercialRate" placeholder="请输入商业贷利率" placeholder-class="input-placeholder" @input="handleAction10($event)">
</input>
</view>
<text class="field-unit">%</text>
</view>
</template>
<template v-if="loanType !== 'commercial'">
<view class="field-row">
<view class="field-main">
<text class="field-label">公积金年利率</text>
<input class="field-input" type="digit" :value="fundRate" placeholder="请输入公积金利率" placeholder-class="input-placeholder" @input="handleAction11($event)">
</input>
</view>
<text class="field-unit">%</text>
</view>
</template>
</view>
<view class="button-row">
<view class="calc-btn" @tap="onCalculate">开始计算</view>
</view>
</view>
<view v-if="hasResult" class="result-card">
<view class="mortgage-hero">
  <image class="mortgage-house" :src="assetUrlKey('design.illustration.house')" mode="aspectFit" />
  <text class="mortgage-hero-label">{{ repayType === 'principal' ? '首月还款（等额本金）' : '每月还款（等额本息）' }}</text>
  <text class="mortgage-hero-value">{{ result.firstMonth }}</text>
  <view class="mortgage-totals"><text>总利息 {{ result.totalInterest }}</text><text>总还款 {{ result.totalRepayment }}</text></view>
</view>
<view class="mortgage-breakdown">
  <view class="mortgage-ring" :style="{ background: ringGradient }"><view></view></view>
  <view class="mortgage-legend">
    <text><text class="legend-dot principal">●</text> 本金 {{ principalPercent }}%</text>
    <text><text class="legend-dot interest">●</text> 利息 {{ interestPercent }}%</text>
  </view>
</view>
<view class="calc-btn schedule-toggle" @tap="showSchedule = !showSchedule">{{ showSchedule ? '收起还款明细' : '查看还款明细' }}</view>
<template v-if="hasResult && result.monthlyDecrease">
<text class="decrease-tip">每月约递减 {{ result.monthlyDecrease }}</text>
</template>
<template v-if="showSchedule">
<view class="schedule-card">
<text class="schedule-title">全部还款明细（{{ result.months }}期）</text>
<template v-for="(item, index5) in visibleSchedule" :key="index5">
<view class="schedule-row">
<text class="schedule-period">第 {{ item.period }}期</text>
<view>
<text class="schedule-money">{{ item.payment }}</text>
<text class="schedule-sub">本金 {{ item.principal }}/ 利息 {{ item.interest }}</text>
</view>
</view>
</template>
<text class="reset-link" @tap="clearResult">重新计算</text>
</view>
</template>
</view>
<view v-else class="gold-card gold-muted">填写金额、年限和利率后，这里显示月供与总利息。</view>
</view>
</scroll-view>
</view>
</template>

<script setup lang="ts">
import { friendShareImage, timelineShareImage } from '@/utils/share'
import { assetUrlKey } from '@/utils/public-assets'
import { computed, shallowRef } from 'vue'

import { onShareAppMessage, onShareTimeline } from '@dcloudio/uni-app'


import NavigationBar from '@/components/NavigationBar/index.vue'

import { calculateMortgage } from './mortgage.logic'

const loanTypes = [
  { label: '商业贷款', value: 'commercial' },
  { label: '公积金贷款', value: 'fund' },
  { label: '组合贷款', value: 'combined' },
]

const repayTypes = [
  { label: '等额本息', value: 'interest' },
  { label: '等额本金', value: 'principal' },
]

const quickYears = ['10', '20', '30']

const downPaymentOptions = ['20', '30', '40', '50']

type ScheduleItem = { period: number; payment: string; principal: string; interest: string }

type RawScheduleItem = { period: number; payment: number; principal: number; interest: number }

const emptyResult = {
  firstMonth: '--',
  totalInterest: '--',
  totalRepayment: '--',
  monthlyDecrease: '',
  months: 0,
}

function formatMoney(value: number) {
  if (value >= 10000) return `${(value / 10000).toFixed(2)} 万`
  return `${value.toFixed(2)} 元`
}

function trimNumber(value: number) {
  return Number(value.toFixed(2)).toString()
}

function buildFlatSchedule(monthlyPayment: number, principal: number, months: number) {
  const principalPerMonth = principal / months
  return Array.from({ length: months }, (_, index) => ({
    period: index + 1,
    payment: monthlyPayment,
    principal: principalPerMonth,
    interest: 0,
  }))
}

function calculateEqualInterest(principal: number, monthlyRate: number, months: number) {
  if (monthlyRate === 0) {
    const monthlyPayment = principal / months
    return {
      firstMonth: monthlyPayment,
      totalInterest: 0,
      totalRepayment: principal,
      monthlyDecrease: 0,
      schedule: buildFlatSchedule(monthlyPayment, principal, months),
    }
  }

  const pow = Math.pow(1 + monthlyRate, months)
  const monthlyPayment = (principal * monthlyRate * pow) / (pow - 1)
  const totalRepayment = monthlyPayment * months
  const totalInterest = totalRepayment - principal
  const schedule: RawScheduleItem[] = []
  let remaining = principal

  for (let index = 1; index <= months; index += 1) {
    const interest = remaining * monthlyRate
    const principalPaid = monthlyPayment - interest
    remaining -= principalPaid
    schedule.push({
      period: index,
      payment: monthlyPayment,
      principal: principalPaid,
      interest,
    })
  }

  return { firstMonth: monthlyPayment, totalInterest, totalRepayment, monthlyDecrease: 0, schedule }
}

function calculateEqualPrincipal(principal: number, monthlyRate: number, months: number) {
  const principalPerMonth = principal / months
  const firstMonth = principalPerMonth + principal * monthlyRate
  const monthlyDecrease = principalPerMonth * monthlyRate
  const totalInterest = (principal * monthlyRate * (months + 1)) / 2
  const schedule: RawScheduleItem[] = []

  for (let index = 1; index <= months; index += 1) {
    const remaining = principal - principalPerMonth * (index - 1)
    const interest = remaining * monthlyRate
    schedule.push({
      period: index,
      payment: principalPerMonth + interest,
      principal: principalPerMonth,
      interest,
    })
  }

  return {
    firstMonth,
    totalInterest,
    totalRepayment: principal + totalInterest,
    monthlyDecrease,
    schedule,
  }
}

function calculateLoan(principal: number, annualRate: number, months: number, repayType: string) {
  const result = calculateMortgage(principal, annualRate, months, repayType === 'principal' ? 'equal-principal' : 'equal-interest')
  return {
    firstMonth: result.firstPayment,
    totalInterest: result.totalInterest,
    totalRepayment: result.totalPayment,
    monthlyDecrease: result.schedule.length > 1 ? result.schedule[0].payment - result.schedule[1].payment : 0,
    schedule: result.schedule.map((item) => ({ period: item.month, payment: item.payment, principal: item.principal, interest: item.interest })),
  }
}

const loanType = shallowRef('commercial')
const repayType = shallowRef('interest')
const houseTotalPrice = shallowRef('')
const downPaymentRate = shallowRef('30')
const helperDownPaymentAmount = shallowRef('')
const helperLoanAmount = shallowRef('')
const commercialAmount = shallowRef('')
const fundAmount = shallowRef('')
const years = shallowRef('')
const commercialRate = shallowRef('3.2')
const fundRate = shallowRef('2.6')
const hasResult = shallowRef(false)
const result = shallowRef(emptyResult)
const showSchedule = shallowRef(false)
const principalPercent = shallowRef(0)
const interestPercent = computed(() => (100 - principalPercent.value).toFixed(1))
const ringGradient = computed(() => 'conic-gradient(#9a88ff 0 ' + principalPercent.value + '%, #38c5f1 ' + principalPercent.value + '% 100%)')
const schedule = shallowRef<ScheduleItem[]>([])
onShareAppMessage(() => ({
    imageUrl: friendShareImage(),
    title: '房贷月供怎么算？等额本息和等额本金对比一下',
    path: '/packages/tools/mortgage/mortgage',
  }))

onShareTimeline(() => ({
    imageUrl: timelineShareImage(),
    title: '房贷计算器：快速估算月供和总利息',
  }))

const clearResult = () => {
    showSchedule.value = false
    hasResult.value = false
    result.value = emptyResult
    schedule.value = []
  }

const syncHelperLoanAmount = (loanAmount: string, nextLoanType = loanType.value) => {
    if (!loanAmount) return
    if (nextLoanType === 'fund') fundAmount.value = loanAmount
    else commercialAmount.value = loanAmount
  }

const updateHelperLoanAmount = (totalPriceStr: string, rateStr: string, nextLoanType = loanType.value) => {
    const totalPrice = Number(totalPriceStr)
    const rate = Number(rateStr)
    if (!totalPrice || totalPrice <= 0 || rate < 0 || rate >= 100) {
      helperDownPaymentAmount.value = ''
      helperLoanAmount.value = ''
      return
    }
    const downPaymentAmount = (totalPrice * rate) / 100
    const loanAmount = (totalPrice * (100 - rate)) / 100
    const helperDown = trimNumber(downPaymentAmount)
    const helperLoan = trimNumber(loanAmount)
    helperDownPaymentAmount.value = helperDown
    helperLoanAmount.value = helperLoan
    syncHelperLoanAmount(helperLoan, nextLoanType)
  }

const updateHouseTotalFromLoan = (
    nextCommercial: string,
    nextFund: string,
    field: 'commercialAmount' | 'fundAmount',
    rateStr: string,
    nextLoanType = loanType.value
  ) => {
    const rate = Number(rateStr)
    if (rate < 0 || rate >= 100) return
    const commercial = Number(nextCommercial || 0)
    const fund = Number(nextFund || 0)
    const loanAmount =
      nextLoanType === 'combined' ? commercial + fund : Number((field === 'commercialAmount' ? nextCommercial : nextFund) || 0)
    if (!loanAmount || loanAmount <= 0) return
    const totalPrice = loanAmount / ((100 - rate) / 100)
    houseTotalPrice.value = trimNumber(totalPrice)
    helperDownPaymentAmount.value = trimNumber((totalPrice * rate) / 100)
    helperLoanAmount.value = trimNumber(loanAmount)
  }

const onCalculate = () => {
    const commercial = Number(commercialAmount.value || 0) * 10000
    const fund = Number(fundAmount.value || 0) * 10000
    const yearNum = Number(years.value)
    const cRate = Number(commercialRate.value)
    const fRate = Number(fundRate.value)
    const months = yearNum * 12
    const totalPrincipal = commercial + fund

    if (!Number.isFinite(totalPrincipal) || totalPrincipal <= 0 || commercial < 0 || fund < 0) {
      uni.showToast({ title: '请填写贷款金额', icon: 'none' })
      return
    }
    if (!Number.isInteger(yearNum) || yearNum < 1 || yearNum > 40) {
      uni.showToast({ title: '贷款年限需为 1-40 年', icon: 'none' })
      return
    }
    if (commercial > 0 && (cRate < 0 || !Number.isFinite(cRate))) {
      uni.showToast({ title: '请填写商业贷利率', icon: 'none' })
      return
    }
    if (fund > 0 && (fRate < 0 || !Number.isFinite(fRate))) {
      uni.showToast({ title: '请填写公积金利率', icon: 'none' })
      return
    }

    const loans = [
      { amount: commercial, annualRate: cRate },
      { amount: fund, annualRate: fRate },
    ].filter((item) => item.amount > 0)

    const parts = loans.map((item) => calculateLoan(item.amount, item.annualRate, months, repayType.value))
    const summary = parts.reduce(
      (acc, item) => ({
        firstMonth: acc.firstMonth + item.firstMonth,
        totalInterest: acc.totalInterest + item.totalInterest,
        totalRepayment: acc.totalRepayment + item.totalRepayment,
        monthlyDecrease: acc.monthlyDecrease + item.monthlyDecrease,
      }),
      { firstMonth: 0, totalInterest: 0, totalRepayment: 0, monthlyDecrease: 0 }
    )

    const mergedSchedule = Array.from({ length: months }, (_, index) =>
      parts.reduce(
        (acc, item) => ({
          period: index + 1,
          payment: acc.payment + (item.schedule[index]?.payment || 0),
          principal: acc.principal + (item.schedule[index]?.principal || 0),
          interest: acc.interest + (item.schedule[index]?.interest || 0),
        }),
        { period: index + 1, payment: 0, principal: 0, interest: 0 }
      )
    )

    showSchedule.value = false
    principalPercent.value = Number((100 * totalPrincipal / summary.totalRepayment).toFixed(1))
    hasResult.value = true
    result.value = {
      firstMonth: formatMoney(summary.firstMonth),
      totalInterest: formatMoney(summary.totalInterest),
      totalRepayment: formatMoney(summary.totalRepayment),
      monthlyDecrease: summary.monthlyDecrease > 0 ? formatMoney(summary.monthlyDecrease) : '',
      months,
    }
    schedule.value = mergedSchedule.map((item) => ({
        period: item.period,
        payment: formatMoney(item.payment),
        principal: formatMoney(item.principal),
        interest: formatMoney(item.interest),
      }))
  }

const visibleSchedule = computed(() => schedule.value)

const handleAction1 = (captured1: any) => {
                    loanType.value = captured1.value
                    if (captured1.value === 'commercial') fundAmount.value = ''
                    if (captured1.value === 'fund') commercialAmount.value = ''
                    if (helperLoanAmount.value) syncHelperLoanAmount(helperLoanAmount.value, captured1.value)
                    clearResult()
                  }

const handleAction2 = (captured1: any) => {
                    repayType.value = captured1.value
                    clearResult()
                  }

const handleAction3 = (e: any) => {
                      houseTotalPrice.value = e.detail.value
                      updateHelperLoanAmount(e.detail.value, downPaymentRate.value)
                      clearResult()
                    }

const handleAction4 = (e: any) => {
                        downPaymentRate.value = e.detail.value
                        updateHelperLoanAmount(houseTotalPrice.value, e.detail.value)
                        clearResult()
                      }

const handleAction5 = (captured1: any) => {
                            downPaymentRate.value = captured1
                            updateHelperLoanAmount(houseTotalPrice.value, captured1)
                            clearResult()
                          }

const handleAction6 = (e: any) => {
                        commercialAmount.value = e.detail.value
                        updateHouseTotalFromLoan(e.detail.value, fundAmount.value, 'commercialAmount', downPaymentRate.value)
                        clearResult()
                      }

const handleAction7 = (e: any) => {
                        fundAmount.value = e.detail.value
                        updateHouseTotalFromLoan(commercialAmount.value, e.detail.value, 'fundAmount', downPaymentRate.value)
                        clearResult()
                      }

const handleAction8 = (e: any) => {
                        years.value = e.detail.value
                        clearResult()
                      }

const handleAction9 = (captured1: any) => {
                            years.value = captured1
                            clearResult()
                          }

const handleAction10 = (e: any) => {
                        commercialRate.value = e.detail.value
                        clearResult()
                      }

const handleAction11 = (e: any) => {
                        fundRate.value = e.detail.value
                        clearResult()
                      }
</script>

<style lang="scss" src="./mortgage.scss"></style>
