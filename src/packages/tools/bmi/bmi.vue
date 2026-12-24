<template>
<view class="shell sky-page sky-page--health">
<NavigationBar title="健康助手" scene="health" />
<scroll-view class="page-scroll" :scroll-y="true" :enhanced="true" :show-scrollbar="false">
<view class="page">
<ToolIntroCard title="BMI 计算器" description="根据身高和体重评估健康范围。">
</ToolIntroCard>
<view class="card">

<view class="field-list">
<view class="field-row">
<view class="field-main">
<text class="field-label">身高</text>
<input class="field-input" type="digit" :value="heightValue" placeholder="请输入身高" placeholder-class="input-placeholder" @input="handleAction1($event)">
</input>
</view>
<text class="field-unit">cm</text>
</view>
<view class="field-row">
<view class="field-main">
<text class="field-label">体重</text>
<input class="field-input" type="digit" :value="weightValue" placeholder="请输入体重" placeholder-class="input-placeholder" @input="handleAction2($event)">
</input>
</view>
<text class="field-unit">kg</text>
</view>
</view>
</view>
<view :class="`result-card result-${resultTone}`">
<view class="result-head">
<view>
<text class="result-label">您的 BMI 指数</text>
<text class="result-value">{{ bmiValue }}</text>
</view>
<text class="result-badge">{{ hasResult ? bmiLevel : '待计算' }}</text>
</view>
<view v-if="hasResult" class="gauge">
<view class="gauge-track">
<view class="gauge-segment segment-low">
</view>
<view class="gauge-segment segment-normal">
</view>
<view class="gauge-segment segment-high">
</view>
<view class="gauge-segment segment-alert">
</view>
<template v-if="hasResult">
<view class="gauge-marker" :style="{ left: `${markerPercent}%` }">
</view>
</template>
</view>
<view class="gauge-labels">
<text>偏瘦</text>
<text>正常</text>
<text>超重</text>
<text>肥胖</text>
</view>
</view>
<template v-if="hasResult">
<view class="result-detail">
<text class="detail-desc">{{ bmiDesc }}</text>
<view class="ideal-card">
<text class="ideal-title">健康体重参考</text>
<text class="ideal-value">{{ idealRange }}</text>
</view>
<text class="reset-link" @tap="onReset">重新填写</text>
</view>
</template>
<template v-else>
<text class="result-empty">成人健康参考范围 18.5–23.9</text>
</template>
</view>
<view class="button-row"><view class="calc-btn" @tap="onCalculate">开始计算</view></view>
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

import { calculateBmi } from './bmi.logic'

type ResultTone = 'normal' | 'low' | 'high' | 'alert'

function getBmiResult(bmi: number) {
  if (bmi < 18.5) {
    return {
      level: '偏瘦',
      desc: '可以适当增加优质蛋白和力量训练，让身体状态更稳。',
      tone: 'low' as ResultTone,
    }
  }
  if (bmi < 24) {
    return {
      level: '正常',
      desc: '当前 BMI 位于健康区间，继续保持规律饮食和运动。',
      tone: 'normal' as ResultTone,
    }
  }
  if (bmi < 28) {
    return {
      level: '超重',
      desc: '建议关注腰围、饮食结构和日常活动量，慢慢调回舒适区。',
      tone: 'high' as ResultTone,
    }
  }
  return {
    level: '肥胖',
    desc: '建议结合身体状况制定减重计划，必要时咨询专业医生。',
    tone: 'alert' as ResultTone,
  }
}

function getMarkerPercent(bmi: number) {
  const min = 14
  const max = 34
  const clamped = Math.min(Math.max(bmi, min), max)
  return Math.round(((clamped - min) / (max - min)) * 100)
}

const heightValue = shallowRef('')
const weightValue = shallowRef('')
const hasResult = shallowRef(false)
const bmiValue = shallowRef('--')
const bmiLevel = shallowRef('')
const bmiDesc = shallowRef('')
const idealRange = shallowRef('')
const markerPercent = shallowRef(0)
const resultTone = shallowRef<ResultTone>('normal')
onShareAppMessage(() => ({
    imageUrl: friendShareImage(),
    title: '输入身高体重，快速算一下自己的 BMI',
    path: '/packages/tools/bmi/bmi',
  }))

onShareTimeline(() => ({
    imageUrl: timelineShareImage(),
    title: 'BMI 计算器：看看体重状态是否在健康区间',
  }))

const onCalculate = () => {
    const height = Number(heightValue.value)
    const weight = Number(weightValue.value)

    if (!height || !weight) {
      uni.showToast({ title: '请填写身高和体重', icon: 'none' })
      return
    }
    if (height < 80 || height > 250) {
      uni.showToast({ title: '身高范围不太对', icon: 'none' })
      return
    }
    if (weight < 20 || weight > 300) {
      uni.showToast({ title: '体重范围不太对', icon: 'none' })
      return
    }

    const calculation = calculateBmi(height, weight)
    const bmi = calculation.bmi
    const result = getBmiResult(bmi)
    const [minWeight, maxWeight] = calculation.healthyWeight

    hasResult.value = true
    bmiValue.value = bmi.toFixed(1)
    bmiLevel.value = result.level
    bmiDesc.value = result.desc
    resultTone.value = result.tone
    idealRange.value = `${minWeight.toFixed(1)} - ${maxWeight.toFixed(1)} kg`
    markerPercent.value = Math.round(calculation.markerPercent)
  }

const onReset = () => {
    heightValue.value = ''
    weightValue.value = ''
    hasResult.value = false
    bmiValue.value = '--'
    bmiLevel.value = ''
    bmiDesc.value = ''
    idealRange.value = ''
    markerPercent.value = 0
    resultTone.value = 'normal'
  }

const handleAction1 = (e: any) => { heightValue.value = e.detail.value }

const handleAction2 = (e: any) => { weightValue.value = e.detail.value }
</script>

<style lang="scss" src="./bmi.scss"></style>
