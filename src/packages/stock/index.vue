<template>
  <view class="shell sky-page sky-page--planet">
    <NavigationBar :title="tool?.title ?? '理财 / 股市'" scene="planet" />
    <scroll-view class="page-scroll" scroll-y>
      <view class="stock-page">
        <view class="stock-intro"><image :src="tool?.iconImage" mode="aspectFit" /><text>{{ tool?.desc }}</text></view>
        <view v-if="mode === 'limits'" class="stock-toggles">
          <view class="stock-option directions"><text>板方向</text><text :class="{ chosen: options.direction === 'up' }" @tap="options.direction = 'up'">涨停</text><text :class="{ chosen: options.direction === 'down' }" @tap="options.direction = 'down'">跌停</text></view>
          <picker :range="dayLabels" :value="dayIndex" @change="changeDays"><view class="stock-option"><text>推演天数</text><text>{{ options.days }} 天 ›</text></view></picker>
        </view>
        <view class="stock-grid">
          <view v-for="field in fields" :key="field.key" class="stock-field">
            <view class="stock-label"><text>{{ field.label }}</text><text v-if="field.key === 'sellPrice'" class="unit">{{ priceChange }}</text><text v-else-if="field.key.endsWith('Price') || field.key === 'basis'" class="unit">元</text></view>
            <view class="stock-step">
              <text :aria-label="'减少' + field.label" @tap="step(field, -1)">−</text>
              <input v-model="values[field.key]" :aria-label="field.label" :type="field.integer ? 'number' : 'digit'" />
              <text :aria-label="'增加' + field.label" @tap="step(field, 1)">＋</text>
            </view>
          </view>
        </view>
        <view v-if="mode !== 'limits'" class="stock-toggles">
          <view class="stock-option"><text>免五</text><switch :checked="options.waive" color="#3378f8" @change="toggle('waive', $event)" /></view>
          <view class="stock-option"><text>ETF</text><switch :checked="options.etf" color="#3378f8" @change="toggle('etf', $event)" /></view>
        </view>
        <view v-if="state.error" class="stock-error">{{ state.error }}</view>
        <template v-if="state.result">
          <view class="score">
            <view><text>{{ state.result.label }}</text><text class="score-note">{{ state.result.note }}</text></view>
            <text class="score-value" :class="{ negative: state.result.signed && (state.result.value ?? 0) < 0, positive: state.result.signed && (state.result.value ?? 0) > 0 }">{{ money(state.result.value, state.result.digits) }} <text v-if="state.result.value !== null" class="score-unit">元</text></text>
          </view>
          <view v-if="state.result.tables" class="stock-tables" :class="{ double: state.result.tables.length > 1 }">
            <view v-for="table in state.result.tables" :key="table.label" class="stock-table">
              <text v-if="table.label" class="table-title">{{ table.label }}</text>
              <view v-for="row in table.rows" :key="row.label" class="table-row"><text>{{ row.label }}</text><text>{{ money(row.value, row.digits) }}</text></view>
            </view>
          </view>
          <view v-else-if="state.result.trend" class="stock-table">
            <text class="table-title">逐日走势</text>
            <view class="table-row trend"><text>天数</text><text>股价（元）</text><text v-if="state.result.hasHoldings">持仓市值（元）</text></view>
            <view v-for="day in state.result.trend" :key="day.day" class="table-row trend"><text>第 {{ day.day }} 天</text><text>{{ money(day.price) }}</text><text v-if="state.result.hasHoldings">{{ money(day.market) }}</text></view>
          </view>
        </template>
        <text class="gold-muted">{{ mode === 'limits' ? '按设定涨跌幅逐日推演，以分为单位取整。' : '费率为可编辑的示例值，实际费用以交易结算为准。' }}</text>
      </view>
    </scroll-view>
  </view>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import NavigationBar from '@/components/NavigationBar/index.vue'
import { loadCategoryVisibility, toolById, toolPathVisible } from '@/utils/gold-catalog'
import { analyzeStock, dayOptions, stockFields, type Field, type StockMode } from './calculations'

const mode = ref<StockMode>('trade')
const values = reactive<Record<string, string>>({})
const options = reactive({ waive: false, etf: false, direction: 'up' as 'up' | 'down', days: 50 })
const tool = computed(() => toolById(mode.value))
const fields = computed(() => stockFields[mode.value])
const dayLabels = dayOptions.map(day => day + ' 天')
const dayIndex = computed(() => dayOptions.indexOf(options.days))
const state = computed(() => {
  try { return { result: analyzeStock(mode.value, values, options), error: '' } }
  catch (error) { return { result: null, error: (error as Error).message } }
})
const priceChange = computed(() => {
  const change = (Number(values.sellPrice) / Number(values.buyPrice) - 1) * 100
  return Number.isFinite(change) ? change.toFixed(2) + '%' : ''
})
async function ensureModeVisible(query?: { mode?: string }) {
  await loadCategoryVisibility()
  const requested = query?.mode && Object.prototype.hasOwnProperty.call(stockFields, query.mode) ? query.mode as StockMode : 'trade'
  if (!toolPathVisible('/packages/stock/index?mode=' + requested)) {
    uni.showToast({ title: '该工具暂未开放', icon: 'none' })
    uni.redirectTo({ url: '/pages/index/index' })
    return false
  }
  mode.value = requested
  for (const field of fields.value) values[field.key] = String(field.initial)
  return true
}
onLoad(query => { void ensureModeVisible(query) })
onShow(() => {
  if (mode.value === 'limits') void ensureModeVisible({ mode: mode.value })
})
const money = (value: number | null, digits = 2) => value === null ? '—' : Math.abs(value) >= 1e12 ? value.toExponential(3) : value.toLocaleString('zh-CN', { minimumFractionDigits: digits, maximumFractionDigits: digits })
function step(field: Field, direction: number) {
  const current = Number(values[field.key])
  const next = values[field.key] && Number.isFinite(current) ? current + field.step * direction : field.min
  values[field.key] = String(Number(Math.min(field.max, Math.max(field.min, next)).toFixed(5)))
}
function changeDays(event: { detail: { value: number | string } }) { options.days = dayOptions[Number(event.detail.value)] ?? 50 }
function toggle(key: 'waive' | 'etf', event: unknown) { options[key] = (event as { detail: { value: boolean } }).detail.value }
</script>

<style scoped>
.stock-page { padding:2px 16px 28px; display:flex; flex-direction:column; gap:8px; }
.stock-intro { display:flex; align-items:center; gap:8px; min-height:51px; padding:7px 11px; border:1px solid white; background:linear-gradient(120deg,#dbf4ffe6,#e8e2fdf2); color:#354976; border-radius:15px; font-size:12px; font-weight:700; }
.stock-intro image { width:36px;height:36px;flex:none; }
.stock-grid,.stock-toggles,.stock-tables.double { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:7px; }
.stock-field,.stock-option,.stock-table { background:#fff; border-radius:12px; padding:8px; box-shadow:0 3px 8px #5369ad10; }
.stock-label,.stock-option { display:flex; align-items:center; justify-content:space-between; font-size:12px; font-weight:750; gap:3px; }
.unit { color:#58739d; font-size:10px; }
.stock-option switch { transform:scale(.72); transform-origin:right center; }
.directions .chosen { background:#deebff; color:#2760db; padding:3px 5px; border-radius:7px; }
.stock-step { display:flex; gap:3px; align-items:center; border-radius:8px; background:#ebf1fe; margin-top:6px; min-height:33px; }
.stock-step text { color:#597bfb; font-size:17px; padding:4px 7px; }
.stock-step input { flex:1; width:0; min-width:0; text-align:center; color:#233e72; font-size:13px; }
.score { display:flex; gap:7px; align-items:center; justify-content:space-between; padding:12px; background:linear-gradient(115deg,#e4f4fd,#e8e7ff); border-radius:12px; color:#234980; font-size:13px; font-weight:800; }
.score-note { display:block; font-size:10px; font-weight:450; margin-top:4px; }
.score-value { font-size:25px; white-space:nowrap; color:#2156ae; }
.score-value.negative { color:#008261; }
.score-value.positive { color:#cd3658; }
.score-unit { font-size:11px; }
.table-title { font-weight:800; font-size:12px; color:#23477f; }
.table-row { display:flex; align-items:center; justify-content:space-between; gap:5px; padding:5px 1px; color:#52638c; border-bottom:1px solid #f0f3fc; font-size:10px; }
.table-row text:last-child { color:#22487d; font-weight:750; white-space:nowrap; }
.trend text { flex:1; }
.trend text:not(:first-child) { text-align:right; }
.stock-error { padding:10px; color:#af274d; border-radius:10px; background:#fff0f3; font-size:13px; }
</style>
