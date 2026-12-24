<template>
<view class="shell">
<NavigationBar title="单位换算" background="var(--s-1-weak, #f5f7fa)">
</NavigationBar>
<scroll-view class="page-scroll" :scroll-y="true" :enhanced="true" :show-scrollbar="false">
<view class="page">
<ToolIntroCard title="常用单位快速换算" description="支持长度、面积、重量、体积和温度，输入数值即可换算。">
</ToolIntroCard>
<view class="card">
<text class="card__title">换算类型</text>
<view class="category-tabs">
<template v-for="(item, index1) in categoryTabs" :key="index1">
<view :class="`chip ${activeCategory === item.value ? 'is-active' : ''}`" @tap="handleAction1(item)">{{ item.label }}</view>
</template>
</view>
<view class="field-list">
<view class="field-row">
<view class="field-main">
<text class="field-label">输入数值</text>
<input class="field-input" type="digit" :value="fromValue" placeholder="请输入数值" placeholder-class="input-placeholder" @input="handleAction2($event)">
</input>
</view>
</view>
<picker mode="selector" :range="unitOptions.map((item) => item.label)" :value="fromUnitIndex" @change="handleAction3($event)">
<view class="field-row">
<view class="field-main">
<text class="field-label">从</text>
<text class="picker-value">{{ fromUnitName }}（{{ fromUnitSymbol }}）</text>
</view>
</view>
</picker>
<view class="swap-btn" @tap="handleAction4()">交换单位</view>
<picker mode="selector" :range="unitOptions.map((item) => item.label)" :value="toUnitIndex" @change="handleAction5($event)">
<view class="field-row">
<view class="field-main">
<text class="field-label">到</text>
<text class="picker-value">{{ toUnitName }}（{{ toUnitSymbol }}）</text>
</view>
</view>
</picker>
</view>
<text class="result-label" :style="{ marginTop: '12px' }">换算结果</text>
<text class="convert-result">{{ toValue }}</text>
<text class="helper-note">{{ toUnitName }}（{{ toUnitSymbol }}）</text>
<view class="action-links">
<text class="action-link" @tap="handleAction6()">清空</text>
</view>
</view>
<view class="card">
<text class="card__title">常用换算</text>
<template v-for="(item, index2) in commonRows" :key="index2">
<view class="common-row">
<text class="common-label">{{ item.label }}</text>
<text class="common-value">{{ item.value }}</text>
</view>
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

import { convertTemperature as convertTemperatureValue } from './converter.logic'

type Unit = { label: string; symbol: string; factor?: number; key?: string }

const unitGroups: Record<
  string,
  { label: string; defaults: number[]; units: Unit[]; commonRows: { label: string; value: string }[] }
> = {
  length: {
    label: '长度',
    defaults: [2, 1],
    units: [
      { label: '毫米', symbol: 'mm', factor: 0.001 },
      { label: '厘米', symbol: 'cm', factor: 0.01 },
      { label: '米', symbol: 'm', factor: 1 },
      { label: '千米', symbol: 'km', factor: 1000 },
      { label: '英寸', symbol: 'in', factor: 0.0254 },
      { label: '英尺', symbol: 'ft', factor: 0.3048 },
    ],
    commonRows: [
      { label: '1 米', value: '100 厘米' },
      { label: '1 千米', value: '1000 米' },
      { label: '1 英寸', value: '2.54 厘米' },
    ],
  },
  area: {
    label: '面积',
    defaults: [0, 3],
    units: [
      { label: '平方米', symbol: 'm²', factor: 1 },
      { label: '平方厘米', symbol: 'cm²', factor: 0.0001 },
      { label: '平方千米', symbol: 'km²', factor: 1000000 },
      { label: '亩', symbol: '亩', factor: 666.6666667 },
      { label: '公顷', symbol: 'ha', factor: 10000 },
      { label: '平方英尺', symbol: 'ft²', factor: 0.09290304 },
    ],
    commonRows: [
      { label: '1 亩', value: '约 666.67 平方米' },
      { label: '1 公顷', value: '15 亩' },
      { label: '1 平方千米', value: '100 公顷' },
    ],
  },
  weight: {
    label: '重量',
    defaults: [2, 1],
    units: [
      { label: '毫克', symbol: 'mg', factor: 0.000001 },
      { label: '克', symbol: 'g', factor: 0.001 },
      { label: '千克', symbol: 'kg', factor: 1 },
      { label: '吨', symbol: 't', factor: 1000 },
      { label: '斤', symbol: '斤', factor: 0.5 },
      { label: '磅', symbol: 'lb', factor: 0.45359237 },
    ],
    commonRows: [
      { label: '1 千克', value: '2 斤' },
      { label: '1 吨', value: '1000 千克' },
      { label: '1 磅', value: '约 0.4536 千克' },
    ],
  },
  volume: {
    label: '体积',
    defaults: [2, 1],
    units: [
      { label: '毫升', symbol: 'ml', factor: 0.001 },
      { label: '升', symbol: 'L', factor: 1 },
      { label: '立方米', symbol: 'm³', factor: 1000 },
      { label: '茶匙', symbol: 'tsp', factor: 0.00492892 },
      { label: '汤匙', symbol: 'tbsp', factor: 0.0147868 },
      { label: '液量盎司', symbol: 'fl oz', factor: 0.0295735 },
    ],
    commonRows: [
      { label: '1 升', value: '1000 毫升' },
      { label: '1 立方米', value: '1000 升' },
      { label: '1 汤匙', value: '约 15 毫升' },
    ],
  },
  temperature: {
    label: '温度',
    defaults: [0, 1],
    units: [
      { label: '摄氏度', symbol: '°C', key: 'celsius' },
      { label: '华氏度', symbol: '°F', key: 'fahrenheit' },
      { label: '开尔文', symbol: 'K', key: 'kelvin' },
    ],
    commonRows: [
      { label: '0 °C', value: '32 °F' },
      { label: '100 °C', value: '212 °F' },
      { label: '273.15 K', value: '0 °C' },
    ],
  },
}

const categoryTabs = Object.keys(unitGroups).map((value) => ({
  value,
  label: unitGroups[value].label,
}))

function formatNumber(value: number) {
  if (!Number.isFinite(value)) return '--'
  if (Math.abs(value) < 1e-10) return '0'
  const precision = Math.abs(value) >= 1000 ? 2 : 6
  return String(Number(value.toFixed(precision)))
}

function convertTemperature(value: number, fromKey?: string, toKey?: string) {
  const keys = { celsius: 'c', fahrenheit: 'f', kelvin: 'k' } as const
  return convertTemperatureValue(value, keys[fromKey as keyof typeof keys] || 'c', keys[toKey as keyof typeof keys] || 'c')
}

function getCategoryState(category: string, fromValue = '') {
  const group = unitGroups[category]
  const [fromUnitIndex, toUnitIndex] = group.defaults
  const fromUnit = group.units[fromUnitIndex]
  const toUnit = group.units[toUnitIndex]
  return {
    unitOptions: group.units,
    commonRows: group.commonRows,
    fromUnitIndex,
    toUnitIndex,
    fromUnitName: fromUnit.label,
    fromUnitSymbol: fromUnit.symbol,
    toUnitName: toUnit.label,
    toUnitSymbol: toUnit.symbol,
    fromValue,
    toValue: '--',
  }
}

const initial = getCategoryState('length')

const activeCategory = shallowRef('length')
const unitOptions = shallowRef(initial.unitOptions)
const commonRows = shallowRef(initial.commonRows)
const fromUnitIndex = shallowRef(initial.fromUnitIndex)
const toUnitIndex = shallowRef(initial.toUnitIndex)
const fromUnitName = shallowRef(initial.fromUnitName)
const fromUnitSymbol = shallowRef(initial.fromUnitSymbol)
const toUnitName = shallowRef(initial.toUnitName)
const toUnitSymbol = shallowRef(initial.toUnitSymbol)
const fromValue = shallowRef('')
const toValue = shallowRef('--')
onShareAppMessage(() => ({
    imageUrl: friendShareImage(),
    title: '长度、面积、重量、温度，常用单位快速换算',
    path: '/packages/tools/converter/converter',
  }))

onShareTimeline(() => ({
    imageUrl: timelineShareImage(),
    title: '单位换算工具：常用数据一键换算',
  }))

const updateUnitMeta = (category: string, fromIndex: number, toIndex: number) => {
    const group = unitGroups[category]
    const fromUnit = group.units[fromIndex]
    const toUnit = group.units[toIndex]
    fromUnitName.value = fromUnit.label
    fromUnitSymbol.value = fromUnit.symbol
    toUnitName.value = toUnit.label
    toUnitSymbol.value = toUnit.symbol
  }

const calculate = (
    category = activeCategory.value,
    valueStr = fromValue.value,
    fromIndex = fromUnitIndex.value,
    toIndex = toUnitIndex.value
  ) => {
    const value = Number(valueStr)
    if (valueStr === '' || Number.isNaN(value)) {
      toValue.value = '--'
      return
    }
    const group = unitGroups[category]
    const fromUnit = group.units[fromIndex]
    const toUnit = group.units[toIndex]
    const result =
      category === 'temperature'
        ? convertTemperature(value, fromUnit.key, toUnit.key)
        : (value * (fromUnit.factor || 1)) / (toUnit.factor || 1)
    toValue.value = formatNumber(result)
  }

const applyCategory = (value: string) => {
    const state = getCategoryState(value, fromValue.value)
    activeCategory.value = value
    unitOptions.value = state.unitOptions
    commonRows.value = state.commonRows
    fromUnitIndex.value = state.fromUnitIndex
    toUnitIndex.value = state.toUnitIndex
    fromUnitName.value = state.fromUnitName
    fromUnitSymbol.value = state.fromUnitSymbol
    toUnitName.value = state.toUnitName
    toUnitSymbol.value = state.toUnitSymbol
    calculate(value, fromValue.value, state.fromUnitIndex, state.toUnitIndex)
  }

const handleAction1 = (captured1: any) => (applyCategory(captured1.value))

const handleAction2 = (e: any) => {
                      fromValue.value = e.detail.value
                      calculate(activeCategory.value, e.detail.value)
                    }

const handleAction3 = (e: any) => {
                  const index = Number(e.detail.value)
                  fromUnitIndex.value = index
                  updateUnitMeta(activeCategory.value, index, toUnitIndex.value)
                  calculate(activeCategory.value, fromValue.value, index, toUnitIndex.value)
                }

const handleAction4 = () => {
                  const nextValue = toValue.value !== '--' ? toValue.value : fromValue.value
                  fromUnitIndex.value = toUnitIndex.value
                  toUnitIndex.value = fromUnitIndex.value
                  fromValue.value = nextValue
                  updateUnitMeta(activeCategory.value, toUnitIndex.value, fromUnitIndex.value)
                  calculate(activeCategory.value, nextValue, toUnitIndex.value, fromUnitIndex.value)
                }

const handleAction5 = (e: any) => {
                  const index = Number(e.detail.value)
                  toUnitIndex.value = index
                  updateUnitMeta(activeCategory.value, fromUnitIndex.value, index)
                  calculate(activeCategory.value, fromValue.value, fromUnitIndex.value, index)
                }

const handleAction6 = () => {
                  fromValue.value = ''
                  toValue.value = '--'
                }
</script>

<style lang="scss" src="./converter.scss"></style>
