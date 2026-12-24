<template>
<view class="shell">
<NavigationBar title="校准尺子" background="var(--s-1-weak, #f5f7fa)">
</NavigationBar>
<scroll-view class="page-scroll" :scroll-y="true" :enhanced="true" :show-scrollbar="false">
<view class="page">
<ToolIntroCard title="左边校准，右边测量" description="竖向比较更适合手机屏幕，银行卡长边也能放下。">
</ToolIntroCard>
<view class="card">
<view class="card__head">
<view>
<text class="card__title">测量面板</text>
<text class="card__subtitle">拖动左侧校准线，对齐实体卡片边长。</text>
</view>
<text :class="`status-badge ${hasCalibration ? 'is-ready' : ''}`">{{ statusText }}</text>
</view>
<view class="tool-meta">
<text class="meta-item">1 mm = {{ pxPerMmText }}px</text>
<text class="meta-item">{{ rulerLengthCm }}cm 可滑动</text>
</view>
<template v-if="dimensionWarning">
<text class="warning-row">{{ dimensionWarning }}</text>
</template>
<view class="measure-board" :style="{ height: `${panelHeight}px` }">
<view class="calibration-pane">
<text class="pane-label">校准</text>
<view class="calibration-stage">
<view class="calibration-line" :style="{ height: `${calibrationPx}px` }">
<view class="line-end top">
</view>
<view class="line-body">
</view>
<view class="line-guide">
</view>
<view class="line-end bottom">
</view>
</view>
<view class="drag-rail" :catch-move="true" @touchstart="onCalibrationTouchStart" @touchmove="onCalibrationTouchMove">
<view class="drag-rail-line">
</view>
<view class="drag-handle" :style="{ top: `${calibrationPx}px` }">
<view class="drag-handle-grip">
</view>
</view>
</view>
</view>
<text class="calibration-value">{{ standardLengthText }}mm</text>
</view>
<view class="ruler-pane">
<text class="pane-label ruler-label">尺子</text>
<scroll-view class="ruler-scroll" :scroll-y="true" :enhanced="true" :show-scrollbar="false">
<view class="ruler-track" :style="{ height: `${rulerHeight}px` }">
<template v-for="(item, index1) in rulerTicks" :key="index1">
<view :class="`tick tick-${item.type}`" :style="{ height: `${tickSize}px` }">
<view class="tick-line">
</view>
<template v-if="item.label">
<view class="tick-label">
<text class="tick-number">{{ item.label }}</text>
<text class="tick-unit">cm</text>
</view>
</template>
</view>
</template>
</view>
</scroll-view>
</view>
</view>
<view class="standard-row">
<picker mode="selector" :range="standardOptions" range-key="name" :value="standardIndex" @change="handleAction1($event)">
<view class="standard-picker">
<text class="standard-picker-text">{{ standardName }}</text>
<text class="standard-picker-arrow">▼</text>
</view>
</picker>
<text class="standard-desc">{{ standardDesc }}</text>
</view>
<template v-if="isCustomStandard">
<view class="custom-row">
<input class="custom-input" type="digit" :value="customLengthInput" placeholder="输入真实长度" placeholder-class="input-placeholder" @input="handleAction2($event)">
</input>
<text class="custom-unit">mm</text>
</view>
</template>
<view class="nudge-row">
<view class="nudge-button" @tap="handleAction3()">-5</view>
<view class="nudge-button" @tap="handleAction4()">-1</view>
<text class="nudge-value">{{ calibrationPx }}px</text>
<view class="nudge-button" @tap="handleAction5()">+1</view>
<view class="nudge-button" @tap="handleAction6()">+5</view>
</view>
<view class="button-row action-row">
<view class="calc-btn" @tap="onSaveCalibration">保存校准</view>
<view class="secondary-btn" @tap="onResetCalibration">恢复估算</view>
</view>
<text class="helper-note">{{ statusDesc }}</text>
<template v-if="calibrationTimeText">
<text class="helper-note">{{ calibrationTimeText }}</text>
</template>
<text class="helper-note">小程序无法读取真实 PPI，换手机、横竖屏或系统显示缩放变化后建议重新校准。</text>
</view>
</view>
</scroll-view>
</view>
</template>

<script setup lang="ts">
import { friendShareImage, timelineShareImage } from '@/utils/share'
import { onBeforeUnmount, onMounted, shallowRef } from 'vue'

import { onShareAppMessage, onShareTimeline } from '@dcloudio/uni-app'



import NavigationBar from '@/components/NavigationBar/index.vue'

import ToolIntroCard from '@/packages/tools/components/ToolIntroCard/index.vue'

const STORAGE_KEY = 'rulerCalibrationV1'

type StandardOption = {
  id: string
  name: string
  length: number
  desc: string
  custom?: boolean
}

type RulerTick = {
  mm: number
  type: 'minor' | 'middle' | 'major'
  label: string
}

type StoredCalibration = {
  pxPerMm: number
  standardId: string
  standardLength: number
  customLengthInput?: string
  calibrationPx: number
  windowWidth: number
  updatedAt: number
}

const standardOptions: StandardOption[] = [
  {
    id: 'card-short',
    name: '银行卡 / 身份证短边 53.98mm',
    length: 53.98,
    desc: '适合快速校准，放在左侧校准线旁比较',
  },
  {
    id: 'card-long',
    name: '银行卡 / 身份证长边 85.60mm',
    length: 85.6,
    desc: '竖向校准更推荐，手机竖屏通常也能放下',
  },
  {
    id: 'known-10',
    name: '已知长度 1cm / 10mm',
    length: 10,
    desc: '适合用身边明确为 1cm 的小物件校准',
  },
  {
    id: 'known-20',
    name: '已知长度 2cm / 20mm',
    length: 20,
    desc: '适合用身边明确为 2cm 的物件校准',
  },
  {
    id: 'known-30',
    name: '已知长度 3cm / 30mm',
    length: 30,
    desc: '适合用身边明确为 3cm 的物件校准',
  },
  {
    id: 'known-40',
    name: '已知长度 4cm / 40mm',
    length: 40,
    desc: '适合用身边明确为 4cm 的物件校准',
  },
  {
    id: 'known-50',
    name: '已知长度 5cm / 50mm',
    length: 50,
    desc: '适合用身边明确为 5cm 的物件校准',
  },
  {
    id: 'custom',
    name: '自定义长度',
    length: 50,
    custom: true,
    desc: '输入你手边已知物品的真实长度',
  },
]

const DEFAULT_STANDARD_INDEX = 1

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value))

const formatNumber = (value: number, digits = 2) => {
  if (!Number.isFinite(value)) return '--'
  return String(Number(value.toFixed(digits)))
}

const formatDateTime = (timestamp: number) => {
  if (!timestamp) return ''

  const date = new Date(timestamp)
  const pad = (val: number) => String(val).padStart(2, '0')

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

const getWindowSize = () => {
  try {
    const windowInfo = (uni.getWindowInfo?.() || uni.getSystemInfoSync()) as {
      windowWidth: number
      windowHeight: number
    }

    return {
      width: windowInfo.windowWidth,
      height: windowInfo.windowHeight,
    }
  } catch {
    return {
      width: 375,
      height: 667,
    }
  }
}

const getPanelHeight = (windowHeight: number) => clamp(Math.floor(windowHeight * 0.78), 660, 920)

const getCalibrationMax = (panelHeight: number) => Math.max(360, panelHeight - 80)

const getEstimatedPxPerMm = (windowWidth: number) => clamp(windowWidth / 68, 4.2, 6.4)

const buildTicks = (maxMm: number): RulerTick[] =>
  Array.from({ length: maxMm + 1 }, (_, mm) => {
    let type: RulerTick['type'] = 'minor'

    if (mm % 10 === 0) {
      type = 'major'
    } else if (mm % 5 === 0) {
      type = 'middle'
    }

    return {
      mm,
      type,
      label: mm % 10 === 0 ? String(mm / 10) : '',
    }
  })

const readCalibration = (): StoredCalibration | null => {
  try {
    const stored = uni.getStorageSync(STORAGE_KEY) as StoredCalibration | undefined

    if (stored && Number(stored.pxPerMm) > 0) {
      return stored
    }
  } catch {
    return null
  }

  return null
}

function mountedEffect(effect: () => void | (() => void)) {
  let cleanup: void | (() => void)
  onMounted(() => { cleanup = effect() })
  onBeforeUnmount(() => { if (cleanup) cleanup() })
}

let dragStartY = 0

let dragStartPx = 0

const standardIndex = shallowRef(DEFAULT_STANDARD_INDEX)
const standardName = shallowRef(standardOptions[DEFAULT_STANDARD_INDEX].name)
const standardDesc = shallowRef(standardOptions[DEFAULT_STANDARD_INDEX].desc)
const standardLength = shallowRef(standardOptions[DEFAULT_STANDARD_INDEX].length)
const standardLengthText = shallowRef(formatNumber(standardOptions[DEFAULT_STANDARD_INDEX].length))
const isCustomStandard = shallowRef(false)
const customLengthInput = shallowRef('')
const windowWidth = shallowRef(375)
const calibrationMax = shallowRef(580)
const panelHeight = shallowRef(660)
const calibrationPx = shallowRef(469)
const pxPerMm = shallowRef(5.48)
const pxPerMmText = shallowRef('5.48')
const tickSize = shallowRef(5.48)
const rulerHeight = shallowRef(1096)
const rulerTicks = shallowRef<RulerTick[]>(buildTicks(200))
const rulerLengthCm = shallowRef(20)
const hasCalibration = shallowRef(false)
const statusText = shallowRef('未校准')
const statusDesc = shallowRef('当前尺子按常见手机宽度估算，只适合临时参考。')
const calibrationTimeText = shallowRef('')
const dimensionWarning = shallowRef('')
const getLengthFromInput = (value: string) => {
    const length = Number(value)

    if (Number.isFinite(length) && length > 0) {
      return clamp(length, 5, 200)
    }

    return 50
  }

const getCustomLength = (input = customLengthInput.value) => {
      const customLength = Number(input)

      if (Number.isFinite(customLength) && customLength > 0) {
        return clamp(customLength, 5, 200)
      }

      return 50
    }

const syncCalibrationLine = (nextPx: number, max = calibrationMax.value) => {
      const clamped = clamp(Number(nextPx), 160, max)
      calibrationPx.value = clamped
      return clamped
    }

const rebuildRuler = (nextPxPerMm: number, width = windowWidth.value) => {
    const safePxPerMm = Number(nextPxPerMm) || getEstimatedPxPerMm(width)
    const rulerLengthMm = 20 * 10

    pxPerMm.value = safePxPerMm
    pxPerMmText.value = formatNumber(safePxPerMm)
    tickSize.value = safePxPerMm
    rulerTicks.value = buildTicks(rulerLengthMm)
    rulerHeight.value = Math.round(rulerLengthMm * safePxPerMm)
  }

const initRuler = () => {
    const windowSize = getWindowSize()
    const nextPanelHeight = getPanelHeight(windowSize.height)
    const nextCalibrationMax = getCalibrationMax(nextPanelHeight)
    const stored = readCalibration()
    const storedStandardIndex = stored ? standardOptions.findIndex((item) => item.id === stored.standardId) : -1
    const nextStandardIndex = storedStandardIndex >= 0 ? storedStandardIndex : DEFAULT_STANDARD_INDEX
    const standard = standardOptions[nextStandardIndex]
    const nextCustomLengthInput =
      stored && stored.standardId === 'custom'
        ? String(stored.customLengthInput || stored.standardLength || '')
        : ''
    const nextStandardLength = standard.custom
      ? getLengthFromInput(nextCustomLengthInput)
      : standard.length
    const nextPxPerMm = stored ? stored.pxPerMm : getEstimatedPxPerMm(windowSize.width)
    const nextCalibrationPx = clamp(Math.round(nextPxPerMm * nextStandardLength), 160, nextCalibrationMax)

    standardIndex.value = nextStandardIndex
    standardName.value = standard.name
    standardDesc.value = standard.desc
    standardLength.value = nextStandardLength
    standardLengthText.value = formatNumber(nextStandardLength)
    isCustomStandard.value = Boolean(standard.custom)
    customLengthInput.value = nextCustomLengthInput
    windowWidth.value = windowSize.width
    calibrationMax.value = nextCalibrationMax
    panelHeight.value = nextPanelHeight
    calibrationPx.value = nextCalibrationPx
    hasCalibration.value = Boolean(stored)
    statusText.value = stored ? '已校准' : '未校准'
    statusDesc.value = stored
        ? '当前尺子使用本机保存的校准值，适合同一台设备继续测量。'
        : '当前尺子按常见手机宽度估算，只适合临时参考。'
    calibrationTimeText.value = stored ? `上次校准：${formatDateTime(stored.updatedAt)}` : ''
    rebuildRuler(nextPxPerMm, windowSize.width)
  }

const handleResize = () => {
    const windowSize = getWindowSize()
    const nextPanelHeight = getPanelHeight(windowSize.height)
    const nextCalibrationMax = getCalibrationMax(nextPanelHeight)

    windowWidth.value = windowSize.width
    calibrationMax.value = nextCalibrationMax
    panelHeight.value = nextPanelHeight
    dimensionWarning.value = hasCalibration.value ? '屏幕方向或窗口尺寸变化后，建议重新校准一次。' : dimensionWarning.value
    syncCalibrationLine(calibrationPx.value, nextCalibrationMax)
    rebuildRuler(pxPerMm.value, windowSize.width)
  }

onShareAppMessage(() => ({
    imageUrl: friendShareImage(),
    title: '手机临时当尺子用，先校准再测量更靠谱',
    path: '/packages/tools/ruler/ruler',
  }))

onShareTimeline(() => ({
    imageUrl: timelineShareImage(),
    title: '校准尺子：用手机屏幕临时测量长度',
  }))

const updateCalibrationPx = (value: number) => {
    syncCalibrationLine(value)
  }

const onStandardChange = (nextIndex: number) => {
    const standard = standardOptions[nextIndex]
    const nextStandardLength = standard.custom ? getCustomLength() : standard.length
    const nextCalibrationPx = clamp(Math.round(pxPerMm.value * nextStandardLength), 160, calibrationMax.value)

    standardIndex.value = nextIndex
    standardName.value = standard.name
    standardDesc.value = standard.desc
    standardLength.value = nextStandardLength
    standardLengthText.value = formatNumber(nextStandardLength)
    isCustomStandard.value = Boolean(standard.custom)
    syncCalibrationLine(nextCalibrationPx)
  }

const onCustomLengthInput = (value: string) => {
    const nextStandardLength = getLengthFromInput(value)
    const nextCalibrationPx = clamp(Math.round(pxPerMm.value * nextStandardLength), 160, calibrationMax.value)

    customLengthInput.value = value
    standardLength.value = nextStandardLength
    standardLengthText.value = formatNumber(nextStandardLength)
    syncCalibrationLine(nextCalibrationPx)
  }

const onCalibrationTouchStart = (event: any) => {
    const touch = event.touches?.[0]
    if (!touch) return

    dragStartY = touch.clientY || touch.pageY || 0
    dragStartPx = calibrationPx.value
  }

const onCalibrationTouchMove = (event: any) => {
    const touch = event.touches?.[0]
    if (!touch) return

    const currentY = touch.clientY || touch.pageY || 0
    const delta = currentY - dragStartY
    updateCalibrationPx(dragStartPx + delta)
  }

const onNudgeTap = (delta: number) => {
    updateCalibrationPx(calibrationPx.value + delta)
  }

const onSaveCalibration = () => {
    if (!Number.isFinite(Number(standardLength.value)) || Number(standardLength.value) <= 0) {
      uni.showToast({ title: '请输入有效长度', icon: 'none' })
      return
    }

    const nextPxPerMm = Number(calibrationPx.value) / Number(standardLength.value)
    const payload: StoredCalibration = {
      pxPerMm: nextPxPerMm,
      standardId: standardOptions[standardIndex.value].id,
      standardLength: standardLength.value,
      customLengthInput: customLengthInput.value,
      calibrationPx: calibrationPx.value,
      windowWidth: windowWidth.value,
      updatedAt: Date.now(),
    }

    try {
      uni.setStorageSync(STORAGE_KEY, payload)
    } catch {
      uni.showToast({ title: '保存失败', icon: 'none' })
      return
    }

    pxPerMm.value = nextPxPerMm
    hasCalibration.value = true
    statusText.value = '已校准'
    statusDesc.value = '当前尺子使用本机保存的校准值，适合同一台设备继续测量。'
    calibrationTimeText.value = `上次校准：${formatDateTime(payload.updatedAt)}`
    dimensionWarning.value = ''
    rebuildRuler(nextPxPerMm)
    uni.showToast({ title: '已保存校准', icon: 'success' })
  }

const onResetCalibration = () => {
    try {
      uni.removeStorageSync(STORAGE_KEY)
    } catch {
      // 删除失败时继续回到估算值，避免用户卡在旧状态。
    }

    const nextPxPerMm = getEstimatedPxPerMm(windowWidth.value)
    const nextCalibrationPx = clamp(Math.round(nextPxPerMm * standardLength.value), 160, calibrationMax.value)

    pxPerMm.value = nextPxPerMm
    syncCalibrationLine(nextCalibrationPx)
    hasCalibration.value = false
    statusText.value = '未校准'
    statusDesc.value = '当前尺子按常见手机宽度估算，只适合临时参考。'
    calibrationTimeText.value = ''
    dimensionWarning.value = ''
    rebuildRuler(nextPxPerMm)
    uni.showToast({ title: '已恢复估算', icon: 'none' })
  }

mountedEffect(() => {
    initRuler()
  })

mountedEffect(() => {
    const handler = () => {
      handleResize()
    }

    uni.onWindowResize?.(handler)

    return () => {
      uni.offWindowResize?.(handler)
    }
  })

const handleAction1 = (event: any) => (onStandardChange(Number(event.detail.value)))

const handleAction2 = (event: any) => (onCustomLengthInput(event.detail.value))

const handleAction3 = () => (onNudgeTap(-5))

const handleAction4 = () => (onNudgeTap(-1))

const handleAction5 = () => (onNudgeTap(1))

const handleAction6 = () => (onNudgeTap(5))
</script>

<style lang="scss" src="./ruler.scss"></style>
