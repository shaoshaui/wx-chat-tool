<template>
<view class="shell">
<NavigationBar title="养老金估算" background="var(--s-1-weak, #f5f7fa)">
</NavigationBar>
<scroll-view class="page-scroll" :scroll-y="true" :enhanced="true" :show-scrollbar="false">
<view class="page">
<ToolIntroCard title="粗略估算每月养老金" description="根据年龄、缴费年限和缴费基数估算，实际金额以当地政策为准。">
</ToolIntroCard>
<view class="card">
<text class="card__title">普通估算</text>
<view class="field-list">
<view class="field-row">
<view class="field-main">
<text class="field-label">当前年龄</text>
<input class="field-input" type="number" :value="currentAge" placeholder="例如 35" placeholder-class="input-placeholder" @input="handleAction1($event)">
</input>
</view>
<text class="field-unit">岁</text>
</view>
<view class="field-row">
<view class="field-main">
<text class="field-label">已缴养老保险年限</text>
<input class="field-input" type="digit" :value="payYears" placeholder="例如 5、15、25" placeholder-class="input-placeholder" @input="handleAction2($event)">
</input>
</view>
<text class="field-unit">年</text>
</view>
<view class="field-row">
<view class="field-main">
<text class="field-label">个人养老账户余额</text>
<input class="field-input" type="digit" :value="accountBalance" placeholder="社保查询里的养老账户余额" placeholder-class="input-placeholder" @input="handleAction3($event)">
</input>
</view>
<text class="field-unit">元</text>
</view>
<view class="field-row">
<view class="field-main">
<text class="field-label">养老按多少工资交</text>
<input class="field-input" type="digit" :value="monthlyPayBase" placeholder="例如 10000，不知道可不填" placeholder-class="input-placeholder" @input="handleAction4($event)">
</input>
<text class="helper-note">工资条里养老个人扣款 ÷ 8% 可粗略反推；不填时按下面的缴费水平估算。</text>
</view>
<text class="field-unit">元/月</text>
</view>
</view>
<text class="card__title" :style="{ marginTop: '16px' }">预计退休年龄</text>
<view class="field-row">
<view class="field-main">
<input class="field-input" type="digit" :value="retireAge" placeholder="可手动填写" placeholder-class="input-placeholder" @input="handleAction5($event)">
</input>
<view class="chip-row">
<template v-for="(item, index1) in retireAgeOptions" :key="index1">
<view :class="`chip ${retireAge === item.age ? 'is-active' : ''}`" @tap="handleAction6(item)">{{ item.age }}岁</view>
</template>
</view>
</view>
<text class="field-unit">岁</text>
</view>
<text class="card__title" :style="{ marginTop: '16px' }">未来缴费水平</text>
<view class="level-row">
<template v-for="(item, index2) in contributionLevelOptions" :key="index2">
<view :class="`level-item ${contributionLevel === item.id ? 'is-active' : ''}`" @tap="handleAction7(item)">
<text class="level-label">{{ item.label }}</text>
<text class="level-desc">{{ item.desc }}</text>
</view>
</template>
</view>
<view class="advanced-toggle" @tap="handleAction8()">高级设置 · {{ showAdvanced ? '收起' : '展开' }}</view>
<template v-if="showAdvanced">
<view class="field-list" :style="{ marginTop: '12px' }">
<view class="field-row">
<view class="field-main">
<text class="field-label">估算基准</text>
<input class="field-input" type="digit" :value="estimateBase" placeholder="默认 8000" placeholder-class="input-placeholder" @input="handleAction9($event)">
</input>
<view class="chip-row">
<template v-for="(item, index3) in baseQuickOptions" :key="index3">
<view :class="`chip ${estimateBase === item ? 'is-active' : ''}`" @tap="handleAction10(item)">{{ item }}</view>
</template>
</view>
</view>
<text class="field-unit">元/月</text>
</view>
<view class="field-row">
<view class="field-main">
<text class="field-label">个人账户计发月数</text>
<input class="field-input" type="number" :value="accountMonths" @input="handleAction11($event)">
</input>
</view>
<text class="field-unit">月</text>
</view>
<view class="field-row">
<view class="field-main">
<text class="field-label">其他月待遇</text>
<input class="field-input" type="digit" :value="extraMonthly" placeholder="没有可不填" placeholder-class="input-placeholder" @input="handleAction12($event)">
</input>
</view>
<text class="field-unit">元/月</text>
</view>
</view>
</template>
<text class="helper-note">普通估算会用“估算基准 8000 元/月”替代未来当地计发基数；如果你查到了当地口径，可以在高级设置里改得更接近。</text>
<view class="button-row">
<view class="calc-btn" @tap="onCalculate">开始估算</view>
</view>
</view>
<view class="result-card">
<view class="result-head">
<view>
<text class="result-label">预计每月养老金</text>
<text class="result-value result-value-sm">{{ result.monthlyTotal }}</text>
</view>
<text class="result-badge">{{ hasResult ? result.accountMonths : '待计算' }}</text>
</view>
<view class="summary-grid">
<view class="summary-item">
<text class="summary-label">基础养老金</text>
<text class="summary-value">{{ result.basePension }}</text>
</view>
<view class="summary-item">
<text class="summary-label">个人账户养老金</text>
<text class="summary-value">{{ result.accountPension }}</text>
</view>
<view class="summary-item">
<text class="summary-label">退休时缴费年限</text>
<text class="summary-value">{{ result.totalYears }}</text>
</view>
<view class="summary-item">
<text class="summary-label">退休时账户余额</text>
<text class="summary-value">{{ result.futureAccount }}</text>
</view>
<view class="summary-item">
<text class="summary-label">距退休继续缴</text>
<text class="summary-value">{{ result.futureYears }}</text>
</view>
<view class="summary-item">
<text class="summary-label">预计全年</text>
<text class="summary-value">{{ result.yearlyTotal }}</text>
</view>
</view>
<template v-if="hasResult">
<view class="detail-card">
<text class="detail-desc">{{ result.summary }}</text>
<text class="detail-tip">这是按当前输入做的粗略估算，不等同于社保部门最终核定金额。</text>
<text class="reset-link" @tap="onReset">重新填写</text>
</view>
</template>
<template v-else>
<text class="result-empty">填好年龄、已缴年限和个人账户余额后，这里会显示预估退休月待遇。</text>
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

import { calculatePension, getAccountMonthsByAge } from './retirement-pension.logic'

const retireAgeOptions = [
  { age: '50', months: 195 },
  { age: '55', months: 170 },
  { age: '60', months: 139 },
  { age: '65', months: 101 },
]

const contributionLevelOptions = [
  { id: 'low', label: '偏低', index: 0.6, desc: '约最低档' },
  { id: 'average', label: '平均', index: 1.0, desc: '接近社平' },
  { id: 'high', label: '较高', index: 1.5, desc: '高于平均' },
]

const baseQuickOptions = ['6000', '8000', '10000', '12000']

const PERSONAL_PENSION_RATE = 0.08

function toAmount(value: string) {
  const number = Number(value)
  return Number.isFinite(number) ? number : 0
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max)
}

function formatMoney(value: number) {
  if (!Number.isFinite(value)) return '--'
  return `${value.toFixed(0)} 元`
}

function formatYear(value: number) {
  if (!Number.isFinite(value)) return '--'
  return `${value.toFixed(1).replace(/\.0$/, '')} 年`
}

function formatRate(value: number) {
  return `${Number(value).toFixed(2)}`
}

const defaultResult = {
  monthlyTotal: '--',
  basePension: '--',
  accountPension: '--',
  yearlyTotal: '--',
  totalYears: '--',
  futureYears: '--',
  futureAccount: '--',
  accountMonths: '--',
  summary: '填好参数后，这里会显示预计每月养老金。',
}

const currentAge = shallowRef('')
const payYears = shallowRef('')
const accountBalance = shallowRef('')
const monthlyPayBase = shallowRef('')
const contributionLevel = shallowRef('average')
const retireAge = shallowRef('60')
const accountMonths = shallowRef('139')
const estimateBase = shallowRef('8000')
const extraMonthly = shallowRef('')
const showAdvanced = shallowRef(false)
const hasResult = shallowRef(false)
const result = shallowRef(defaultResult)
onShareAppMessage(() => ({
    imageUrl: friendShareImage(),
    title: '退休后每月养老金大概多少？先做个粗略估算',
    path: '/packages/tools/retirement-pension/retirement-pension',
  }))

onShareTimeline(() => ({
    imageUrl: timelineShareImage(),
    title: '养老金估算器：粗略估算退休后每月金额',
  }))

const clearResult = () => {
    hasResult.value = false
    result.value = defaultResult
  }

const onCalculate = () => {
    const current = toAmount(currentAge.value)
    const retire = toAmount(retireAge.value)
    const paid = toAmount(payYears.value)
    const balance = toAmount(accountBalance.value)
    const payBase = toAmount(monthlyPayBase.value)
    const base = toAmount(estimateBase.value)
    const months = toAmount(accountMonths.value)
    const extra = toAmount(extraMonthly.value)
    const level =
      contributionLevelOptions.find((item) => item.id === contributionLevel.value) || contributionLevelOptions[1]

    if (current <= 0 || current > 90) {
      uni.showToast({ title: '请填写当前年龄', icon: 'none' })
      return
    }
    if (retire <= 0 || retire > 90) {
      uni.showToast({ title: '请选择退休年龄', icon: 'none' })
      return
    }
    if (current > retire) {
      uni.showToast({ title: '当前年龄不能超过退休年龄', icon: 'none' })
      return
    }
    if (paid < 0 || paid > 80) {
      uni.showToast({ title: '请填写已缴年限', icon: 'none' })
      return
    }
    if (balance < 0) {
      uni.showToast({ title: '账户余额不能为负', icon: 'none' })
      return
    }
    if (payBase < 0) {
      uni.showToast({ title: '缴费基数不能为负', icon: 'none' })
      return
    }
    if (base <= 0) {
      uni.showToast({ title: '请填写估算基准', icon: 'none' })
      return
    }
    if (months <= 0 || months > 300) {
      uni.showToast({ title: '计发月数需大于 0', icon: 'none' })
      return
    }

    const futureYears = retire - current
    const totalYears = paid + futureYears
    if (totalYears <= 0) {
      uni.showToast({ title: '缴费年限不能为 0', icon: 'none' })
      return
    }

    const calculation = calculatePension({
      currentAge: current,
      retireAge: retire,
      paidYears: paid,
      accountBalance: balance,
      monthlyPayBase: payBase,
      estimateBase: base,
      contributionIndex: level.index,
      accountMonths: months,
      extraMonthly: extra,
    })
    const estimatedIndex = calculation.index
    const futureAccountBalance = calculation.futureAccount
    const basePension = calculation.basePension
    const accountPension = calculation.accountPension
    const monthlyTotal = calculation.monthlyTotal

    hasResult.value = true
    result.value = {
      monthlyTotal: formatMoney(monthlyTotal),
      basePension: formatMoney(basePension),
      accountPension: formatMoney(accountPension),
      yearlyTotal: formatMoney(monthlyTotal * 12),
      totalYears: formatYear(totalYears),
      futureYears: formatYear(futureYears),
      futureAccount: formatMoney(futureAccountBalance),
      accountMonths: `${months.toFixed(0)} 个月`,
      summary: `按估算基准 ${formatMoney(base)}、缴费指数 ${formatRate(estimatedIndex)}、退休前继续缴 ${formatYear(futureYears)} 粗略估算。`,
    }
  }

const onReset = () => {
    currentAge.value = ''
    payYears.value = ''
    accountBalance.value = ''
    monthlyPayBase.value = ''
    contributionLevel.value = 'average'
    retireAge.value = '60'
    accountMonths.value = '139'
    estimateBase.value = '8000'
    extraMonthly.value = ''
    showAdvanced.value = false
    clearResult()
  }

const handleAction1 = (e: any) => {
                      currentAge.value = e.detail.value
                      clearResult()
                    }

const handleAction2 = (e: any) => {
                      payYears.value = e.detail.value
                      clearResult()
                    }

const handleAction3 = (e: any) => {
                      accountBalance.value = e.detail.value
                      clearResult()
                    }

const handleAction4 = (e: any) => {
                      monthlyPayBase.value = e.detail.value
                      clearResult()
                    }

const handleAction5 = (e: any) => {
                    retireAge.value = e.detail.value
                    const nextAge = Number(e.detail.value)
                    if (nextAge >= 40 && nextAge <= 70) {
                      accountMonths.value = String(getAccountMonthsByAge(nextAge))
                    }
                    clearResult()
                  }

const handleAction6 = (captured1: any) => {
                        retireAge.value = captured1.age
                        accountMonths.value = String(captured1.months)
                        clearResult()
                      }

const handleAction7 = (captured1: any) => {
                    contributionLevel.value = captured1.id
                    clearResult()
                  }

const handleAction8 = () => { showAdvanced.value = !showAdvanced.value }

const handleAction9 = (e: any) => {
                        estimateBase.value = e.detail.value
                        clearResult()
                      }

const handleAction10 = (captured1: any) => {
                            estimateBase.value = captured1
                            clearResult()
                          }

const handleAction11 = (e: any) => {
                        accountMonths.value = e.detail.value
                        clearResult()
                      }

const handleAction12 = (e: any) => {
                        extraMonthly.value = e.detail.value
                        clearResult()
                      }
</script>

<style lang="scss" src="./retirement-pension.scss"></style>
