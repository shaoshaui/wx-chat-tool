<template>
<view class="shell">
<NavigationBar title="比价计算" background="var(--s-1-weak, #f5f7fa)">
</NavigationBar>
<scroll-view class="page-scroll" :scroll-y="true" :enhanced="true" :show-scrollbar="false">
<view class="page">
<ToolIntroCard title="算出哪个商品更划算" description="输入价格和规格，统一换算单价后进行比较。">
</ToolIntroCard>
<view class="card">
<text class="card__title">比较方式</text>
<view class="segment-row">
<template v-for="(item, index1) in modeTabs" :key="index1">
<view :class="`segment-item ${activeMode === item.value ? 'is-active' : ''}`" @tap="handleAction1(item)">{{ item.label }}</view>
</template>
</view>
<template v-for="(item, index2) in items" :key="index2">
<view :class="`item-card ${item.isBest ? 'is-best' : ''}`">
<view class="item-head">
<text class="item-title">{{ item.displayName || `商品` }}</text>
<text class="item-remove" @tap="handleAction2(item)">删除</text>
</view>
<view class="field-list">
<view class="field-row">
<view class="field-main">
<text class="field-label">名称（可选）</text>
<input class="field-input" :value="item.name" placeholder="例如 A 品牌" placeholder-class="input-placeholder" @input="handleAction3($event, item)">
</input>
</view>
</view>
<view class="field-row">
<view class="field-main">
<text class="field-label">价格</text>
<input class="field-input" type="digit" :value="item.price" placeholder="请输入价格" placeholder-class="input-placeholder" @input="handleAction4($event, item)">
</input>
</view>
<text class="field-unit">元</text>
</view>
<view class="field-row">
<view class="field-main">
<text class="field-label">规格数量</text>
<input class="field-input" type="digit" :value="item.amount" placeholder="请输入数量" placeholder-class="input-placeholder" @input="handleAction5($event, item)">
</input>
</view>
</view>
<picker mode="selector" :range="unitOptions.map((u) => u.label)" :value="item.unitIndex" @change="handleAction6($event, item)">
<view class="field-row">
<view class="field-main">
<text class="field-label">单位</text>
<text class="picker-value">{{ item.unitName }}（{{ item.unitSymbol }}）</text>
</view>
</view>
</picker>
</view>
<text class="item-meta">单价 {{ item.unitPriceText }}{{ compareModes[activeMode].unitTargetText }}· {{ item.amountText }}</text>
<template v-if="item.savingText">
<text class="saving-text">{{ item.savingText }}</text>
</template>
</view>
</template>
<view class="add-btn" @tap="handleAction7()">添加商品</view>
</view>
<view class="result-card">
<view class="result-head">
<view>
<text class="result-label">比较结果</text>
<text class="result-value result-value-sm">{{ resultTitle }}</text>
</view>
<text class="result-badge">{{ hasResult ? `${comparedCount} 个有效` : '待比较' }}</text>
</view>
<view class="summary-grid">
<template v-for="(row, index3) in resultRows" :key="index3">
<view class="summary-item">
<text class="summary-label">{{ row.label }}</text>
<text class="summary-value">{{ row.value }}</text>
</view>
</template>
</view>
<template v-if="hasResult">
<text class="detail-desc">{{ resultSummary }}</text>
<text class="reset-link" @tap="handleAction8()">重新填写</text>
</template>
<template v-else>
<text class="result-empty">至少填写 2 个商品的价格和规格后，会自动比较单价。</text>
</template>
</view>
</view>
</scroll-view>
</view>
</template>

<script setup lang="ts">
import { friendShareImage, timelineShareImage } from '@/utils/share'
import { computed, shallowRef } from 'vue'

import { onShareAppMessage, onShareTimeline } from '@dcloudio/uni-app'


import NavigationBar from '@/components/NavigationBar/index.vue'

import ToolIntroCard from '@/packages/tools/components/ToolIntroCard/index.vue'

type Unit = { label: string; symbol: string; factor: number }

const compareModes: Record<
  string,
  {
    label: string
    unitTargetText: string
    displayAmount: number
    displayUnit: string
    baseUnit: string
    units: Unit[]
  }
> = {
  weight: {
    label: '重量',
    unitTargetText: '元 / 100g',
    displayAmount: 100,
    displayUnit: 'g',
    baseUnit: 'g',
    units: [
      { label: '克', symbol: 'g', factor: 1 },
      { label: '千克', symbol: 'kg', factor: 1000 },
      { label: '斤', symbol: '斤', factor: 500 },
    ],
  },
  volume: {
    label: '容量',
    unitTargetText: '元 / 100ml',
    displayAmount: 100,
    displayUnit: 'ml',
    baseUnit: 'ml',
    units: [
      { label: '毫升', symbol: 'ml', factor: 1 },
      { label: '升', symbol: 'L', factor: 1000 },
    ],
  },
  count: {
    label: '数量',
    unitTargetText: '元 / 件',
    displayAmount: 1,
    displayUnit: '件',
    baseUnit: '件',
    units: [
      { label: '件', symbol: '件', factor: 1 },
      { label: '个', symbol: '个', factor: 1 },
      { label: '包', symbol: '包', factor: 1 },
      { label: '片', symbol: '片', factor: 1 },
    ],
  },
}

const modeTabs = Object.keys(compareModes).map((value) => ({
  value,
  label: compareModes[value].label,
}))

const PRICE_EPSILON = 0.000001

type CompareItem = {
  id: string
  name: string
  price: string
  amount: string
  unitIndex: number
  unitName: string
  unitSymbol: string
  unitPrice: number
  unitPriceText: string
  amountText: string
  savingText: string
  hasValid: boolean
  isBest: boolean
  itemNumber?: number
  displayName?: string
}

function formatNumber(value: number, digits = 2) {
  if (!Number.isFinite(value)) return '--'
  return String(Number(value.toFixed(digits)))
}

function formatPrice(value: number) {
  if (!Number.isFinite(value)) return '--'
  if (value >= 100) return formatNumber(value, 2)
  if (value >= 10) return formatNumber(value, 3)
  return formatNumber(value, 4)
}

function createItem(mode = 'weight'): CompareItem {
  const unit = compareModes[mode].units[0]
  return {
    id: `item_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    name: '',
    price: '',
    amount: '',
    unitIndex: 0,
    unitName: unit.label,
    unitSymbol: unit.symbol,
    unitPrice: 0,
    unitPriceText: '--',
    amountText: '填写后自动换算',
    savingText: '',
    hasValid: false,
    isBest: false,
  }
}

function normalizeItem(item: CompareItem, modeKey: string) {
  const mode = compareModes[modeKey]
  const unit = mode.units[item.unitIndex] || mode.units[0]
  const price = Number(item.price)
  const amount = Number(item.amount)
  const baseAmount = amount * unit.factor
  const hasValid = price > 0 && amount > 0 && Number.isFinite(price) && Number.isFinite(amount)
  const unitPrice = hasValid ? (price / baseAmount) * mode.displayAmount : 0
  return {
    ...item,
    unitName: unit.label,
    unitSymbol: unit.symbol,
    unitPrice,
    unitPriceText: hasValid ? formatPrice(unitPrice) : '--',
    amountText: hasValid ? `折合 ${formatNumber(baseAmount, 2)} ${mode.baseUnit}` : '填写后自动换算',
    hasValid,
    isBest: false,
    savingText: '',
  }
}

const activeMode = shallowRef('weight')
const items = shallowRef<CompareItem[]>([createItem(), createItem()])
const comparedCount = shallowRef(0)
const hasResult = shallowRef(false)
const resultTitle = shallowRef('至少填写 2 个商品的价格和规格')
const resultSummary = shallowRef('')
const resultRows = shallowRef([
    { label: '最低单价', value: '--' },
    { label: '相比第二名', value: '--' },
  ])
onShareAppMessage(() => ({
    imageUrl: friendShareImage(),
    title: '同类商品哪个更划算？填价格和规格算单价',
    path: '/packages/tools/price-compare/price-compare',
  }))

onShareTimeline(() => ({
    imageUrl: timelineShareImage(),
    title: '比价计算器：快速比较哪个规格更便宜',
  }))

const getAdvantageText = (diffPrice: number, diffPercent: number, unitTargetText: string) => {
    if (Math.abs(diffPrice) < PRICE_EPSILON) return '和第二名单价相同'
    const percentText = formatNumber(diffPercent, diffPercent >= 10 ? 0 : 1)
    return `便宜 ${formatPrice(diffPrice)} ${unitTargetText}，约 ${percentText}%`
  }

const applyCompareState = (modeKey: string, sourceItems: CompareItem[]) => {
    const mode = compareModes[modeKey]
    const itemsWithName = sourceItems.map((item, index) => {
      const normalized = normalizeItem(item, modeKey)
      return {
        ...normalized,
        itemNumber: index + 1,
        displayName: normalized.name || `第 ${index + 1} 个商品`,
      }
    })
    const validItems = itemsWithName.filter((item) => item.hasValid)
    const rankedItems = [...validItems].sort((a, b) => a.unitPrice - b.unitPrice)
    const bestItem = rankedItems[0]
    const secondItem = rankedItems[1]
    const nextHasResult = validItems.length >= 2
    const bestPrice = bestItem ? bestItem.unitPrice : 0
    const tiedBestCount = nextHasResult
      ? validItems.filter((item) => Math.abs(item.unitPrice - bestPrice) < PRICE_EPSILON).length
      : 0
    const secondDiff = nextHasResult && secondItem ? secondItem.unitPrice - bestPrice : 0
    const secondDiffPercent = nextHasResult && bestPrice > 0 ? (secondDiff / bestPrice) * 100 : 0
    const advantageText = getAdvantageText(secondDiff, secondDiffPercent, mode.unitTargetText)

    const nextItems = itemsWithName.map((item) => {
      const isBest = nextHasResult && item.hasValid && Math.abs(item.unitPrice - bestPrice) < PRICE_EPSILON
      let savingText = ''
      if (isBest) savingText = tiedBestCount > 1 ? '并列最低' : '最划算'
      else if (nextHasResult && item.hasValid) {
        const percent = (item.unitPrice / bestPrice - 1) * 100
        savingText = `贵 ${formatNumber(percent, percent >= 10 ? 0 : 1)}%`
      }
      return { ...item, isBest, savingText }
    })

    let title = '至少填写 2 个商品的价格和规格'
    if (nextHasResult) {
      title = tiedBestCount > 1 ? `${tiedBestCount} 个商品单价持平` : `建议选第 ${bestItem.itemNumber} 个商品`
    }

    activeMode.value = modeKey
    items.value = nextItems
    comparedCount.value = validItems.length
    hasResult.value = nextHasResult
    resultTitle.value = title
    resultSummary.value = nextHasResult ? advantageText : ''
    resultRows.value = [
      {
        label: '最低单价',
        value: nextHasResult ? `${formatPrice(bestItem.unitPrice)} ${mode.unitTargetText}` : '--',
      },
      {
        label: '相比第二名',
        value: nextHasResult ? advantageText : '--',
      },
    ]
  }

const updateItem = (id: string, patch: Partial<CompareItem>) => {
    const next = items.value.map((item) => (item.id === id ? { ...item, ...patch } : item))
    applyCompareState(activeMode.value, next)
  }

const unitOptions = computed(() => (compareModes[activeMode.value].units))

const handleAction1 = (captured1: any) => {
                    if (captured1.value === activeMode.value) return
                    const mode = compareModes[captured1.value]
                    const firstUnit = mode.units[0]
                    const nextItems = items.value.map((row) => ({
                      ...row,
                      unitIndex: 0,
                      unitName: firstUnit.label,
                      unitSymbol: firstUnit.symbol,
                    }))
                    applyCompareState(captured1.value, nextItems)
                  }

const handleAction2 = (captured1: any) => {
                      if (items.value.length <= 2) {
                        uni.showToast({ title: '至少保留 2 个商品', icon: 'none' })
                        return
                      }
                      applyCompareState(
                        activeMode.value,
                        items.value.filter((row) => row.id !== captured1.id)
                      )
                    }

const handleAction3 = (e: any, captured1: any) => (updateItem(captured1.id, { name: e.detail.value }))

const handleAction4 = (e: any, captured1: any) => (updateItem(captured1.id, { price: e.detail.value }))

const handleAction5 = (e: any, captured1: any) => (updateItem(captured1.id, { amount: e.detail.value }))

const handleAction6 = (e: any, captured1: any) => {
                      const unitIndex = Number(e.detail.value)
                      const unit = unitOptions.value[unitIndex]
                      updateItem(captured1.id, {
                        unitIndex,
                        unitName: unit.label,
                        unitSymbol: unit.symbol,
                      })
                    }

const handleAction7 = () => {
                if (items.value.length >= 6) {
                  uni.showToast({ title: '最多比较 6 个商品', icon: 'none' })
                  return
                }
                applyCompareState(activeMode.value, [...items.value, createItem(activeMode.value)])
              }

const handleAction8 = () => (applyCompareState(activeMode.value, [createItem(activeMode.value), createItem(activeMode.value)]))
</script>

<style lang="scss" src="./price-compare.scss"></style>
