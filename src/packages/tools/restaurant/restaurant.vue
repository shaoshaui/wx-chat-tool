<template>
<view class="shell">
<NavigationBar title="餐饮投资计算" background="var(--s-1-weak, #f5f7fa)">
</NavigationBar>
<scroll-view class="page-scroll" :scroll-y="true" :enhanced="true" :show-scrollbar="false">
<view class="page">
<ToolIntroCard title="先算清开店成本和保本线" description="可估算启动成本、保本营业额和经营收益，结果仅供测算参考。">
</ToolIntroCard>
<view class="card">
<view class="module-tabs">
<template v-for="(item, index1) in modules" :key="index1">
<view :class="`module-tab ${activeModule === item.value ? 'is-active' : ''}`" @tap="handleAction1(item)">{{ item.label }}</view>
</template>
</view>
<view class="field-list">
<template v-if="activeModule === 'cost'">
<view class="field-row">
<view class="field-main">
<text class="field-label">{{ ('每月房租') }}</text>
<input class="field-input" :type="('digit')" v-model="monthlyRent" :placeholder="('请输入每月房租')" placeholder-class="input-placeholder">
</input>
</view>
<text class="field-unit">{{ ('万元') }}</text>
</view>
<view class="field-row">
<view class="field-main">
<text class="field-label">{{ ('几个月一付') }}</text>
<input class="field-input" :type="('number')" v-model="rentPayMonths" :placeholder="('请输入付款月数')" placeholder-class="input-placeholder">
</input>
</view>
<text class="field-unit">{{ ('个月') }}</text>
</view>
<view class="field-row">
<view class="field-main">
<text class="field-label">{{ ('押金') }}</text>
<input class="field-input" :type="('digit')" v-model="rentDeposit" :placeholder="('请输入押金')" placeholder-class="input-placeholder">
</input>
</view>
<text class="field-unit">{{ ('万元') }}</text>
</view>
<view class="field-row">
<view class="field-main">
<text class="field-label">{{ ('转让费/中介费') }}</text>
<input class="field-input" :type="('digit')" v-model="transferFee" :placeholder="('没有可不填')" placeholder-class="input-placeholder">
</input>
</view>
<text class="field-unit">{{ ('万元') }}</text>
</view>
<view class="field-row">
<view class="field-main">
<text class="field-label">{{ ('加盟费/学习费') }}</text>
<input class="field-input" :type="('digit')" v-model="franchiseFee" :placeholder="('没有可不填')" placeholder-class="input-placeholder">
</input>
</view>
<text class="field-unit">{{ ('万元') }}</text>
</view>
<view class="field-row">
<view class="field-main">
<text class="field-label">{{ ('装修费/广告费') }}</text>
<input class="field-input" :type="('digit')" v-model="decorationAdCost" :placeholder="('请输入装修和广告费用')" placeholder-class="input-placeholder">
</input>
</view>
<text class="field-unit">{{ ('万元') }}</text>
</view>
<view class="field-row">
<view class="field-main">
<text class="field-label">{{ ('设备费') }}</text>
<input class="field-input" :type="('digit')" v-model="equipmentCost" :placeholder="('请输入设备费用')" placeholder-class="input-placeholder">
</input>
</view>
<text class="field-unit">{{ ('万元') }}</text>
</view>
<view class="field-row">
<view class="field-main">
<text class="field-label">{{ ('首批物料') }}</text>
<input class="field-input" :type="('digit')" v-model="openingStock" :placeholder="('请输入首批物料费用')" placeholder-class="input-placeholder">
</input>
</view>
<text class="field-unit">{{ ('万元') }}</text>
</view>
</template>
<template v-if="activeModule === 'breakEven'">
<view class="field-row">
<view class="field-main">
<text class="field-label">{{ ('线下毛利率') }}</text>
<input class="field-input" :type="('digit')" v-model="offlineGrossMarginRate" :placeholder="('请输入线下毛利率')" placeholder-class="input-placeholder">
</input>
</view>
<text class="field-unit">{{ ('%') }}</text>
</view>
<view class="field-row">
<view class="field-main">
<text class="field-label">{{ ('外卖毛利率') }}</text>
<input class="field-input" :type="('digit')" v-model="deliveryGrossMarginRate" :placeholder="('请输入外卖毛利率')" placeholder-class="input-placeholder">
</input>
</view>
<text class="field-unit">{{ ('%') }}</text>
</view>
<view class="field-row">
<view class="field-main">
<text class="field-label">{{ ('线下销售占比') }}</text>
<input class="field-input" :type="('digit')" :value="(offlineSalesRate)" :placeholder="('请输入线下销售占比')" placeholder-class="input-placeholder" @input="handleAction12($event, updateOfflineRate)">
</input>
</view>
<text class="field-unit">{{ ('%') }}</text>
</view>
<view class="field-row">
<view class="field-main">
<text class="field-label">{{ ('外卖销售占比') }}</text>
<input class="field-input" :type="('digit')" :value="(deliverySalesRate)" :placeholder="('请输入外卖销售占比')" placeholder-class="input-placeholder" @input="handleAction13($event, updateDeliveryRate)">
</input>
</view>
<text class="field-unit">{{ ('%') }}</text>
</view>
<view class="field-row">
<view class="field-main">
<text class="field-label">{{ ('月租金') }}</text>
<input class="field-input" :type="('digit')" v-model="fixedRent" :placeholder="('请输入月租金')" placeholder-class="input-placeholder">
</input>
</view>
<text class="field-unit">{{ ('元') }}</text>
</view>
<view class="field-row">
<view class="field-main">
<text class="field-label">{{ ('月人工') }}</text>
<input class="field-input" :type="('digit')" v-model="fixedLabor" :placeholder="('请输入月人工成本')" placeholder-class="input-placeholder">
</input>
</view>
<text class="field-unit">{{ ('元') }}</text>
</view>
<view class="field-row">
<view class="field-main">
<text class="field-label">{{ ('水电杂费') }}</text>
<input class="field-input" :type="('digit')" v-model="fixedUtilities" :placeholder="('请输入水电杂费')" placeholder-class="input-placeholder">
</input>
</view>
<text class="field-unit">{{ ('元') }}</text>
</view>
<view class="field-row">
<view class="field-main">
<text class="field-label">{{ ('其他固定成本') }}</text>
<input class="field-input" :type="('digit')" v-model="fixedOther" :placeholder="('没有可不填')" placeholder-class="input-placeholder">
</input>
</view>
<text class="field-unit">{{ ('元') }}</text>
</view>
</template>
<template v-if="activeModule === 'analysis'">
<view class="field-row">
<view class="field-main">
<text class="field-label">{{ ('月营业额') }}</text>
<input class="field-input" :type="('digit')" v-model="monthlyRevenue" :placeholder="('请输入月营业额')" placeholder-class="input-placeholder">
</input>
</view>
<text class="field-unit">{{ ('元') }}</text>
</view>
<view class="field-row">
<view class="field-main">
<text class="field-label">{{ ('食材成本') }}</text>
<input class="field-input" :type="('digit')" v-model="foodCost" :placeholder="('请输入食材成本')" placeholder-class="input-placeholder">
</input>
</view>
<text class="field-unit">{{ ('元') }}</text>
</view>
<view class="field-row">
<view class="field-main">
<text class="field-label">{{ ('人工成本') }}</text>
<input class="field-input" :type="('digit')" v-model="laborCost" :placeholder="('请输入人工成本')" placeholder-class="input-placeholder">
</input>
</view>
<text class="field-unit">{{ ('元') }}</text>
</view>
<view class="field-row">
<view class="field-main">
<text class="field-label">{{ ('房租成本') }}</text>
<input class="field-input" :type="('digit')" v-model="rentCost" :placeholder="('请输入房租成本')" placeholder-class="input-placeholder">
</input>
</view>
<text class="field-unit">{{ ('元') }}</text>
</view>
<view class="field-row">
<view class="field-main">
<text class="field-label">{{ ('平台费用') }}</text>
<input class="field-input" :type="('digit')" v-model="platformCost" :placeholder="('外卖佣金等，没有可不填')" placeholder-class="input-placeholder">
</input>
</view>
<text class="field-unit">{{ ('元') }}</text>
</view>
<view class="field-row">
<view class="field-main">
<text class="field-label">{{ ('水电杂费') }}</text>
<input class="field-input" :type="('digit')" v-model="utilityCost" :placeholder="('请输入水电杂费')" placeholder-class="input-placeholder">
</input>
</view>
<text class="field-unit">{{ ('元') }}</text>
</view>
<view class="field-row">
<view class="field-main">
<text class="field-label">{{ ('其他支出') }}</text>
<input class="field-input" :type="('digit')" v-model="otherCost" :placeholder="('没有可不填')" placeholder-class="input-placeholder">
</input>
</view>
<text class="field-unit">{{ ('元') }}</text>
</view>
</template>
</view>
<view class="button-row">
<view class="calc-btn" @tap="onCalculate">开始计算</view>
</view>
</view>
<view class="result-card">
<view class="result-head">
<view>
<text class="result-label">{{ result.primaryLabel }}</text>
<text class="result-value result-value-sm">{{ result.primaryValue }}</text>
</view>
<text class="result-badge">{{ result.badge }}</text>
</view>
<template v-if="hasResult && result.notice">
<text class="result-notice">{{ result.notice }}</text>
</template>
<template v-if="hasResult">
<template v-for="(row, index2) in result.rows" :key="index2">
<view class="detail-row">
<text class="detail-label">{{ row.label }}</text>
<text class="detail-value">{{ row.value }}</text>
</view>
</template>
</template>
<text class="result-tip">{{ result.tip }}</text>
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

const modules = [
  { label: '建店成本', value: 'cost' },
  { label: '盈亏平衡', value: 'breakEven' },
  { label: '经营分析', value: 'analysis' },
]

type ResultState = {
  primaryLabel: string
  primaryValue: string
  badge: string
  notice: string
  rows: { label: string; value: string }[]
  tip: string
}

function getEmptyResult(module: string): ResultState {
  if (module === 'breakEven') {
    return {
      primaryLabel: '保本营业额',
      primaryValue: '--',
      badge: '待计算',
      notice: '',
      rows: [],
      tip: '填好数据后，这里会显示保本营业额、亏损线和综合毛利率。',
    }
  }
  if (module === 'analysis') {
    return {
      primaryLabel: '月净利润',
      primaryValue: '--',
      badge: '待计算',
      notice: '',
      rows: [],
      tip: '填好数据后，这里会显示经营健康度。',
    }
  }
  return {
    primaryLabel: '预计投入',
    primaryValue: '--',
    badge: '待计算',
    notice: '',
    rows: [],
    tip: '填好数据后，这里会显示关键指标。',
  }
}

function formatMoney(value: number) {
  if (Math.abs(value) >= 10000) return `${(value / 10000).toFixed(2)} 万`
  return `${value.toFixed(0)} 元`
}

function formatWan(value: number) {
  return `${value.toFixed(2)} 万`
}

function formatPercent(value: number) {
  if (!Number.isFinite(value)) return '--'
  return `${value.toFixed(1).replace(/\.0$/, '')}%`
}

const activeModule = shallowRef('cost')
const monthlyRent = shallowRef('')
const rentPayMonths = shallowRef('')
const rentDeposit = shallowRef('')
const transferFee = shallowRef('')
const franchiseFee = shallowRef('')
const decorationAdCost = shallowRef('')
const equipmentCost = shallowRef('')
const openingStock = shallowRef('')
const offlineGrossMarginRate = shallowRef('')
const deliveryGrossMarginRate = shallowRef('')
const offlineSalesRate = shallowRef('60')
const deliverySalesRate = shallowRef('40')
const fixedRent = shallowRef('')
const fixedLabor = shallowRef('')
const fixedUtilities = shallowRef('')
const fixedOther = shallowRef('')
const monthlyRevenue = shallowRef('')
const foodCost = shallowRef('')
const laborCost = shallowRef('')
const rentCost = shallowRef('')
const platformCost = shallowRef('')
const utilityCost = shallowRef('')
const otherCost = shallowRef('')
const hasResult = shallowRef(false)
const result = shallowRef(getEmptyResult('cost'))
onShareAppMessage(() => ({
    imageUrl: friendShareImage(),
    title: '想开餐饮店？先算算启动成本和保本营业额',
    path: '/packages/tools/restaurant/restaurant',
  }))

onShareTimeline(() => ({
    imageUrl: timelineShareImage(),
    title: '餐饮投资计算器：开店成本、保本线和经营分析',
  }))

const getNumber = (value: string) => Number(value || 0)

const getComplementRate = (value: string) => {
    if (value === '') return ''
    const rate = Number(value)
    if (Number.isNaN(rate)) return ''
    return String(Math.max(0, 100 - rate))
  }

const getHealthLabel = (profitRate: number) => {
    if (profitRate >= 15) return '经营健康'
    if (profitRate >= 5) return '有利润'
    if (profitRate >= 0) return '微利'
    return '亏损'
  }

const getAnalysisTip = (profitRate: number, foodRate: number, laborRate: number, rentRate: number) => {
    if (profitRate < 0) return '当前为亏损状态，优先检查食材、人工、房租和平台费用是否过高。'
    if (foodRate > 38) return '食材成本率偏高，可以检查菜单定价、损耗和采购价格。'
    if (laborRate > 25) return '人工占比偏高，可以检查排班效率和高峰时段配置。'
    if (rentRate > 15) return '房租占比偏高，需要更谨慎评估客流和翻台效率。'
    return '成本结构相对稳，建议继续观察客流、复购和单品毛利。'
  }

const calculateCost = () => {
    const rentStartupCost = getNumber(monthlyRent.value) * getNumber(rentPayMonths.value) + getNumber(rentDeposit.value)
    const items: [string, number][] = [
      ['房租启动', rentStartupCost],
      ['转让费用', getNumber(transferFee.value)],
      ['加盟学习', getNumber(franchiseFee.value)],
      ['装修广告', getNumber(decorationAdCost.value)],
      ['设备费用', getNumber(equipmentCost.value)],
      ['首批物料', getNumber(openingStock.value)],
    ]
    const total = items.reduce((sum, item) => sum + item[1], 0)
    if (!total) {
      uni.showToast({ title: '请填写至少一项建店成本', icon: 'none' })
      return
    }
    const rentRate = total ? formatPercent((rentStartupCost / total) * 100) : '--'
    const entryCost = getNumber(transferFee.value) + getNumber(franchiseFee.value)
    const buildCost = getNumber(decorationAdCost.value) + getNumber(equipmentCost.value)
    hasResult.value = true
    result.value = {
      primaryLabel: '建店总成本',
      primaryValue: formatWan(total),
      badge: rentRate === '--' ? '已估算' : `房租 ${rentRate}`,
      notice: '',
      rows: [
        { label: '房租启动成本', value: formatWan(rentStartupCost) },
        { label: '转让/加盟小计', value: formatWan(entryCost) },
        { label: '装修设备小计', value: formatWan(buildCost) },
        { label: '首批物料', value: formatWan(getNumber(openingStock.value)) },
        { label: '建议安全预算', value: formatWan(total * 1.1) },
      ],
      tip: '建店成本已按“月租 × 几个月一付 + 押金 + 各项杂费”估算，建议额外预留 10%-15% 应对施工延期和试营业波动。',
    }
  }

const calculateBreakEven = () => {
    const offlineGrossMargin = getNumber(offlineGrossMarginRate.value) / 100
    const deliveryGrossMargin = getNumber(deliveryGrossMarginRate.value) / 100
    const offlineRate = getNumber(offlineSalesRate.value)
    const deliveryRate = getNumber(deliverySalesRate.value)
    const salesRateTotal = offlineRate + deliveryRate
    const fixedCost =
      getNumber(fixedRent.value) + getNumber(fixedLabor.value) + getNumber(fixedUtilities.value) + getNumber(fixedOther.value)
    const blendedGrossMargin = offlineGrossMargin * (offlineRate / 100) + deliveryGrossMargin * (deliveryRate / 100)

    if (!fixedCost || blendedGrossMargin <= 0) {
      uni.showToast({ title: '请填写毛利率、销售占比和固定成本', icon: 'none' })
      return
    }
    if (Math.abs(salesRateTotal - 100) > 0.001) {
      uni.showToast({ title: '线下和外卖销售占比合计需为 100%', icon: 'none' })
      return
    }

    const breakEvenRevenue = fixedCost / blendedGrossMargin
    const safetyRevenue = breakEvenRevenue * 1.1
    const extraProfitPerWan = 10000 * blendedGrossMargin
    const offlineRevenue = (breakEvenRevenue * offlineRate) / 100
    const deliveryRevenue = (breakEvenRevenue * deliveryRate) / 100
    const blendedGrossMarginPercent = blendedGrossMargin * 100
    const marginText = formatPercent(blendedGrossMarginPercent)
    const notice =
      blendedGrossMarginPercent < 20
        ? `综合毛利率只有 ${marginText}，保本营业额会被放大；如果你想表达 50%，这里要填 50。`
        : ''

    hasResult.value = true
    result.value = {
      primaryLabel: '保本营业额',
      primaryValue: formatMoney(breakEvenRevenue),
      badge: '保本线',
      notice,
      rows: [
        { label: '月固定成本', value: formatMoney(fixedCost) },
        { label: '综合毛利率', value: marginText },
        { label: '保本公式', value: `${formatMoney(fixedCost)} ÷ ${marginText}` },
        { label: '低于保本营业额', value: '通常亏损' },
        { label: '建议安全营业额', value: formatMoney(safetyRevenue) },
        { label: '线下需贡献', value: formatMoney(offlineRevenue) },
        { label: '外卖需贡献', value: formatMoney(deliveryRevenue) },
        {
          label: '月营业额超过保本线后，每多卖 1 万',
          value: `约多赚 ${formatMoney(extraProfitPerWan)}`,
        },
      ],
      tip: `保本营业额 = 月固定成本 ÷ 综合毛利率。按当前数据，月营业额做到 ${formatMoney(breakEvenRevenue)} 左右才是不赚不亏，超过保本线的部分会按 ${marginText} 贡献利润。`,
    }
  }

const calculateAnalysis = () => {
    const revenue = getNumber(monthlyRevenue.value)
    const food = getNumber(foodCost.value)
    const labor = getNumber(laborCost.value)
    const rent = getNumber(rentCost.value)
    const platform = getNumber(platformCost.value)
    const utilities = getNumber(utilityCost.value)
    const other = getNumber(otherCost.value)
    const totalCost = food + labor + rent + platform + utilities + other
    const profit = revenue - totalCost

    if (!revenue) {
      uni.showToast({ title: '请填写月营业额', icon: 'none' })
      return
    }

    const profitRate = (profit / revenue) * 100
    const foodRate = (food / revenue) * 100
    const laborRate = (labor / revenue) * 100
    const rentRate = (rent / revenue) * 100

    hasResult.value = true
    result.value = {
      primaryLabel: '月净利润',
      primaryValue: formatMoney(profit),
      badge: getHealthLabel(profitRate),
      notice: '',
      rows: [
        { label: '净利率', value: formatPercent(profitRate) },
        { label: '食材成本率', value: formatPercent(foodRate) },
        { label: '人工成本率', value: formatPercent(laborRate) },
        { label: '房租占比', value: formatPercent(rentRate) },
      ],
      tip: getAnalysisTip(profitRate, foodRate, laborRate, rentRate),
    }
  }

const onCalculate = () => {
    if (activeModule.value === 'cost') {
      calculateCost()
      return
    }
    if (activeModule.value === 'breakEven') {
      calculateBreakEven()
      return
    }
    calculateAnalysis()
  }

const handleAction1 = (captured1: any) => {
                    activeModule.value = captured1.value
                    hasResult.value = false
                    result.value = getEmptyResult(captured1.value)
                  }

function updateOfflineRate(value: string) {
  offlineSalesRate.value = value
  deliverySalesRate.value = getComplementRate(value)
}

function updateDeliveryRate(value: string) {
  deliverySalesRate.value = value
  offlineSalesRate.value = getComplementRate(value)
}

const handleAction12 = (e: any, captured1: any) => (captured1(e.detail.value))

const handleAction13 = (e: any, captured1: any) => (captured1(e.detail.value))

</script>

<style lang="scss" src="./restaurant.scss"></style>
