<template>
<view class="shell sky-page sky-page--health">
<NavigationBar title="健康助手" scene="health" />
<scroll-view class="page-scroll" :scroll-y="true" :enhanced="true" :show-scrollbar="false">
<view class="page">
<ToolIntroCard title="估算每天的热量消耗" description="输入基础身体数据和活动水平，计算 BMR 与每日总消耗。">
</ToolIntroCard>
<view class="card">
<text class="card__title">基础数据</text>
<view class="gender-row">
<text class="gender-label">性别</text>
<view class="gender-selector">
<view :class="`gender-chip ${gender === 'male' ? 'is-active' : ''}`" @tap="handleAction1()">男性</view>
<view :class="`gender-chip ${gender === 'female' ? 'is-active' : ''}`" @tap="handleAction2()">女性</view>
</view>
</view>
<view class="field-list">
<view class="field-row">
<view class="field-main">
<text class="field-label">年龄</text>
<input class="field-input" type="number" :value="ageValue" placeholder="请输入年龄" placeholder-class="input-placeholder" @input="handleAction3($event)">
</input>
</view>
<text class="field-unit">岁</text>
</view>
<view class="field-row">
<view class="field-main">
<text class="field-label">身高</text>
<input class="field-input" type="digit" :value="heightValue" placeholder="请输入身高" placeholder-class="input-placeholder" @input="handleAction4($event)">
</input>
</view>
<text class="field-unit">cm</text>
</view>
<view class="field-row">
<view class="field-main">
<text class="field-label">体重</text>
<input class="field-input" type="digit" :value="weightValue" placeholder="请输入体重" placeholder-class="input-placeholder" @input="handleAction5($event)">
</input>
</view>
<text class="field-unit">kg</text>
</view>
</view>
<text class="card__title" :style="{ marginTop: '16px' }">日常活动水平</text>
<view class="activity-selector">
<template v-for="(item, index1) in activityOptions" :key="index1">
<view :class="`activity-btn ${activityKey === item.id ? 'is-active' : ''}`" @tap="handleAction6(item)">
<text class="activity-label">{{ item.label }}</text>
<text class="activity-desc">{{ item.desc }}</text>
</view>
</template>
</view>
<text class="helper-note">BMR 是静息状态的基础消耗，TDEE 会结合你的活动水平一起估算。</text>
<view class="button-row">
<view class="calc-btn" @tap="onCalculate">计算 BMR</view>
</view>
</view>
<view class="result-card">
<view class="result-head">
<view>
<text class="result-label">基础代谢率 BMR</text>
<view class="result-value-row">
<text class="result-value">{{ result.bmr }}</text>
<text class="result-unit">千卡/天</text>
</view>
</view>
<text class="result-badge">{{ hasResult ? result.activityLabel : '待计算' }}</text>
</view>
<view class="summary-grid">
<view class="summary-item">
<text class="summary-label">每日总消耗 TDEE</text>
<text class="summary-value">{{ result.tdee }}</text>
</view>
<view class="summary-item">
<text class="summary-label">估算方式</text>
<text class="summary-value">Mifflin-St Jeor</text>
<text class="summary-note">根据年龄、身高、体重和性别估算基础代谢</text>
</view>
</view>
<template v-if="hasResult">
<view class="detail-card">
<text class="detail-desc">{{ result.summary }}</text>
<view class="goal-grid">
<view class="goal-item">
<text class="goal-label">减脂参考</text>
<text class="goal-value">{{ result.cut }}</text>
<text class="goal-unit">千卡/天</text>
</view>
<view class="goal-item">
<text class="goal-label">维持当前</text>
<text class="goal-value">{{ result.maintain }}</text>
<text class="goal-unit">千卡/天</text>
</view>
<view class="goal-item">
<text class="goal-label">增重参考</text>
<text class="goal-value">{{ result.gain }}</text>
<text class="goal-unit">千卡/天</text>
</view>
</view>
<text class="detail-tip">结果适合成年人日常参考，不代替专业营养或医疗建议。</text>
<text class="reset-link" @tap="onReset">重新填写</text>
</view>
</template>
<template v-else>
<text class="result-empty">完成填写后，这里会显示基础代谢、每日总消耗和热量参考。</text>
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

import { calculateEnergyPlan } from './bmr.logic'

const activityOptions = [
  { id: 'sedentary', label: '久坐少动', desc: '办公学习为主，几乎不运动', factor: 1.2 },
  { id: 'light', label: '轻度活动', desc: '每周运动 1 到 3 天', factor: 1.375 },
  { id: 'moderate', label: '中度活动', desc: '每周运动 3 到 5 天', factor: 1.55 },
  { id: 'active', label: '高度活动', desc: '每周运动 6 到 7 天', factor: 1.725 },
]

const defaultResult = {
  bmr: '--',
  tdee: '--',
  cut: '--',
  maintain: '--',
  gain: '--',
  activityLabel: '',
  summary: '',
}

const gender = shallowRef('male')
const ageValue = shallowRef('')
const heightValue = shallowRef('')
const weightValue = shallowRef('')
const activityKey = shallowRef('sedentary')
const hasResult = shallowRef(false)
const result = shallowRef(defaultResult)
onShareAppMessage(() => ({
    imageUrl: friendShareImage(),
    title: '算一下每天基础代谢和热量消耗',
    path: '/packages/tools/bmr/bmr',
  }))

onShareTimeline(() => ({
    imageUrl: timelineShareImage(),
    title: '基础代谢率计算器：估算每日热量消耗',
  }))

const clearResult = () => {
    hasResult.value = false
    result.value = defaultResult
  }

const onCalculate = () => {
    const age = Number(ageValue.value)
    const height = Number(heightValue.value)
    const weight = Number(weightValue.value)
    const activity = activityOptions.find((item) => item.id === activityKey.value)

    if (!age || !height || !weight) {
      uni.showToast({ title: '请填写完整信息', icon: 'none' })
      return
    }
    if (age < 10 || age > 100) {
      uni.showToast({ title: '年龄范围不太对', icon: 'none' })
      return
    }
    if (height < 100 || height > 250) {
      uni.showToast({ title: '身高范围不太对', icon: 'none' })
      return
    }
    if (weight < 20 || weight > 300) {
      uni.showToast({ title: '体重范围不太对', icon: 'none' })
      return
    }
    if (!activity) return

    const plan = calculateEnergyPlan(gender.value as 'male' | 'female', age, height, weight, activity.factor)
    const { bmr, maintenance: maintain, fatLoss: cut } = plan
    const gain = Math.round(maintain + 250)

    hasResult.value = true
    result.value = {
      bmr: String(Math.round(bmr)),
      tdee: String(maintain),
      cut: String(cut),
      maintain: String(maintain),
      gain: String(gain),
      activityLabel: activity.label,
      summary: `按${activity.label}估算，你每天总消耗约 ${maintain} 千卡。`,
    }
  }

const onReset = () => {
    gender.value = 'male'
    ageValue.value = ''
    heightValue.value = ''
    weightValue.value = ''
    activityKey.value = 'sedentary'
    clearResult()
  }

const handleAction1 = () => {
                    gender.value = 'male'
                    clearResult()
                  }

const handleAction2 = () => {
                    gender.value = 'female'
                    clearResult()
                  }

const handleAction3 = (e: any) => {
                      ageValue.value = e.detail.value
                      clearResult()
                    }

const handleAction4 = (e: any) => {
                      heightValue.value = e.detail.value
                      clearResult()
                    }

const handleAction5 = (e: any) => {
                      weightValue.value = e.detail.value
                      clearResult()
                    }

const handleAction6 = (captured1: any) => {
                    activityKey.value = captured1.id
                    clearResult()
                  }
</script>

<style lang="scss" src="./bmr.scss"></style>
