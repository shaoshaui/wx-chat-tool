<template>
  <view class="shell sky-page sky-page--planet">
    <NavigationBar :title="title" scene="planet" />
    <scroll-view class="page-scroll" scroll-y>
      <view class="lottery-page">
        <view class="lottery-tabs">
          <button v-for="tab in tabs" :key="tab.id" class="lottery-button" :class="{ selected: mode === tab.id }"
            :aria-pressed="mode === tab.id" :disabled="busy" @tap="switchMode(tab.id)">{{ tab.label }}</button>
        </view>
        <view class="lottery-layout">
          <view class="gold-card draw-card">
            <view class="draw-heading"><text class="lottery-title">{{ pool.name }}</text><text class="gold-muted">{{ pool.items.length }} 项</text></view>
            <view v-if="mode === 'wheel'" class="wheel-area">
              <view class="wheel-pointer" />
              <view class="wheel-disc" :class="{ spinning: busy }" :style="{ background: wheelBackground, transform: 'rotate(' + rotation + 'deg)' }">
                <view v-for="segment in slices" :key="segment.id" class="wheel-label"
                  :style="{ transform: 'rotate(' + segment.center + 'deg)' }">
                  <text v-if="segment.end - segment.start >= 11">{{ segment.label.slice(0, 5) }}</text>
                </view>
              </view>
              <view class="wheel-center">✦</view>
            </view>
            <view v-else class="lottery-grid">
              <view v-for="(item, index) in cells" :key="index" class="lottery-cell"
                :class="{ lit: activeCell === index, empty: !item }"><text>{{ item?.label ?? '·' }}</text></view>
            </view>
            <button class="lottery-button lottery-primary lottery-start" :disabled="busy || !canDraw" @tap="draw">{{ busy ? '抽取中…' : '开始抽奖' }}</button>
            <text v-if="winner" class="lottery-result" role="status">抽中了 · {{ winner }}</text>
            <text v-else-if="!canDraw" class="lottery-hint">{{ rangeHint }}</text>
          </view>

          <view class="gold-card pool-card">
            <view class="pool-heading"><text class="lottery-title">我的奖池</text></view>
            <text class="gold-muted pool-current">当前使用 {{ pool.name }}</text>
            <view class="pool-actions" :class="{ 'pool-actions--single': pool.id === samplePool.id }">
              <button class="lottery-button lottery-primary" :disabled="busy" @tap="manage">管理或切换奖池</button>
              <button v-if="pool.id !== samplePool.id" class="lottery-button" :disabled="busy" @tap="resetPool">使用内置奖池</button>
            </view>
            <text v-if="message" class="lottery-hint" role="status">{{ message }}</text>
          </view>
        </view>
      </view>
    </scroll-view>
  </view>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { onLoad, onShareAppMessage, onShow } from '@dcloudio/uni-app'
import NavigationBar from '@/components/NavigationBar/index.vue'
import { recordClick } from '@/utils/analytics'
import { recordTool } from '@/utils/local-data'
import { choosePrize, gridCapacity, gridSequence, maxPrizeCount, prizeCells, samplePool, segments, wheelStop } from './lottery.logic'
import { fetchPools, fetchPreferences, setPool, type LotteryMode, type LotteryPreferences, type SavedPool } from './prize-api'

type Mode = 'wheel' | 'grid-lottery'
const tabs = [{ id: 'wheel', label: '幸运大转盘' }, { id: 'grid-lottery', label: '九宫格抽奖' }] as const
const mode = ref<Mode>('wheel')
const title = computed(() => mode.value === 'wheel' ? tabs[0].label : tabs[1].label)
const activeMode = computed<LotteryMode>(() => mode.value === 'wheel' ? 'wheel' : 'grid')
const preferences = ref<LotteryPreferences>({ wheel: null, grid: null })
const pools = ref<SavedPool[]>([])
const pool = computed(() => {
  const chosen = pools.value.find(entry => entry.pool_id === preferences.value[activeMode.value])
  return chosen && chosen.supported_modes.includes(activeMode.value) ? { ...chosen, id: chosen.pool_id } : samplePool
})
const slices = computed(() => segments(pool.value.items))
const cells = computed(() => prizeCells(pool.value.items))
const capacity = computed(() => mode.value === 'wheel' ? maxPrizeCount : gridCapacity)
const canDraw = computed(() => slices.value.length >= 2 && slices.value.length <= capacity.value)
const rangeHint = computed(() => title.value + '支持 2 至 ' + capacity.value + ' 个奖项')
const wheelBackground = computed(() => slices.value.length
  ? 'conic-gradient(' + slices.value.map(item => item.color + ' ' + item.start + 'deg ' + item.end + 'deg').join(',') + ')'
  : '#edf3ff')
const busy = ref(false)
const winner = ref('')
const message = ref('')
const rotation = ref(0)
const activeCell = ref(-1)
let timer: ReturnType<typeof setTimeout> | undefined

onLoad(query => { if (query?.mode === 'grid-lottery') mode.value = 'grid-lottery' })
onShow(() => { void refreshPools() })
onShareAppMessage(() => ({ title: title.value, path: '/packages/daily/lottery?mode=' + mode.value }))
onBeforeUnmount(() => clearTimeout(timer))

async function refreshPools() {
  try {
    const [list, selected] = await Promise.all([fetchPools(), fetchPreferences()])
    pools.value = list.items
    preferences.value = selected
    message.value = ''
    resetResult()
  } catch (error) { message.value = (error as Error).message }
}
function resetResult() {
  winner.value = ''
  activeCell.value = -1
  rotation.value = 0
}
function switchMode(next: Mode) {
  if (busy.value || next === mode.value) return
  mode.value = next
  resetResult()
  recordTool(next)
  recordClick(next, title.value)
}
function manage() {
  uni.navigateTo({ url: '/packages/daily/prize-pools?mode=' + activeMode.value })
}
async function resetPool() {
  try {
    await setPool(activeMode.value, null)
    await refreshPools()
  } catch (error) { message.value = (error as Error).message }
}
function draw() {
  if (!canDraw.value || busy.value) return
  const prize = choosePrize(slices.value)
  if (!prize) return
  const finish = () => { winner.value = prize.label; busy.value = false }
  busy.value = true
  winner.value = message.value = ''
  if (mode.value === 'wheel') {
    rotation.value = wheelStop(rotation.value, prize.center)
    timer = setTimeout(finish, 1650)
    return
  }
  const sequence = gridSequence(slices.value.length, slices.value.findIndex(item => item.id === prize.id))
  let step = 0
  function advance() {
    activeCell.value = sequence[step++]
    if (step === sequence.length) { finish(); return }
    timer = setTimeout(advance, 45 + Math.max(0, step - sequence.length + 6) * 25)
  }
  advance()
}
</script>

<style scoped lang="scss" src="./lottery.scss"></style>
