<template>
<view class="shell">
<NavigationBar title="选择困难助手" background="var(--s-1-weak, #f5f7fa)">
</NavigationBar>
<scroll-view class="page-scroll" :scroll-y="true" :enhanced="true" :show-scrollbar="false">
<view class="page">
<ToolIntroCard title="帮你从选项里随机挑一个" description="选择现成模板或输入自己的选项，交给随机结果做决定。">
</ToolIntroCard>
<view class="card">
<text class="card__title">选择场景</text>
<text class="card__subtitle">模板只负责缩小范围</text>
<scroll-view class="template-strip" :scroll-x="true" :enhanced="true" :show-scrollbar="false">
<view class="template-strip-inner">
<template v-for="(item, index1) in templates" :key="index1">
<view :class="`template-item ${activeTemplateId === item.id ? 'is-active' : ''}`" @tap="handleAction1(item)">{{ item.title }}</view>
</template>
</view>
</scroll-view>
<text class="helper-note">当前场景：{{ activeTemplateTitle }}，{{ activeTemplateDesc }}</text>
</view>
<view class="card">
<view class="card-head">
<view>
<text class="card__title">{{ activeTemplateTitle }}</text>
<text class="card__subtitle">{{ activeTemplateDesc }}</text>
</view>
<text class="option-count">{{ options.length }}个选项</text>
</view>
<view class="input-row">
<input class="option-input" type="text" :value="optionInput" :maxlength="18" placeholder="补充一个自己的选项" placeholder-class="input-placeholder" @input="handleAction2($event)">
</input>
<view class="add-action" @tap="handleAction3()">添加</view>
</view>
<template v-if="options.length">
<view class="option-list">
<template v-for="(item, index2) in options" :key="index2">
<view class="option-chip">
<text>{{ item.label }}</text>
<text class="option-chip-remove" @tap="handleAction4(item)">×</text>
</view>
</template>
</view>
</template>
<template v-else>
<text class="result-empty">当前没有可选项，先添加几个再抽。</text>
</template>
<view class="action-links">
<text class="action-link" @tap="handleAction5()">恢复模板</text>
</view>
</view>
<view class="result-card">
<view class="result-head">
<text class="result-label">抽选结果</text>
<text class="result-badge">{{ isPicking ? '抽选中' : hasResult ? '已决定' : '点击开始' }}</text>
</view>
<view class="reel-shell" @tap="onPick">
<view class="reel-window">
<template v-if="reelItems.length">
<view class="reel-highlight">
</view>
</template>
<template v-if="reelItems.length">
<view class="reel-track" :style="{ transform: `translateY(${reelOffset}px)`, transitionDuration: `${reelDuration}ms`, }">
<template v-for="(item, index3) in reelItems" :key="index3">
<view class="reel-item">{{ item.label }}</view>
</template>
</view>
</template>
<template v-else>
<template v-if="hasResult">
<view class="result-value-center">{{ resultText }}</view>
</template>
<template v-else>
<view class="result-empty-center">点击这里开始抽取</view>
</template>
</template>
</view>
</view>
<text class="detail-desc">{{ hasResult ? '这次先听它的。要是不服，再点一次中间抽选窗口。' : isPicking ? '正在上下滚动抽选，马上停下来。' : '点击中间抽选窗口直接开始。' }}</text>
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

import { cloneTemplate } from './choice-helper.logic'

type OptionItem = { id: string; label: string; builtIn: boolean }

type ReelItem = { id: string; label: string }

const templates = [
  { id: 'custom', title: '我命由我不由天', desc: '从空白开始自己填', options: [] as string[] },
  {
    id: 'meal',
    title: '今天吃什么',
    desc: '午饭晚饭都能用',
    options: ['麻辣烫', '盖饭', '粉面', '水饺', '炒饭', '黄焖鸡', '轻食', '汉堡'],
  },
  {
    id: 'drink',
    title: '喝什么',
    desc: '咖啡奶茶都可以',
    options: ['美式', '拿铁', '奶茶', '果茶', '气泡水', '豆浆', '酸奶', '柠檬水'],
  },
  {
    id: 'dessert',
    title: '下午茶吃什么',
    desc: '小点心快速决定',
    options: ['蛋挞', '面包', '蛋糕', '薯条', '鸡块', '水果杯', '饼干', '冰淇淋'],
  },
  {
    id: 'weekend',
    title: '周末做什么',
    desc: '宅家还是出门',
    options: ['睡觉', '看电影', '散步', '打游戏', '收拾房间', '去商场', '短途出门', '约朋友'],
  },
  {
    id: 'who',
    title: '谁来做',
    desc: '轮流也算答案',
    options: ['我来', '你来', '一起做', '轮流来', '今天先你', '今天先我'],
  },
  {
    id: 'movie',
    title: '看什么类型',
    desc: '先定类型再去选片',
    options: ['喜剧', '悬疑', '动作', '动画', '纪录片', '爱情', '科幻', '治愈'],
  },
]

const REEL_ITEM_HEIGHT = 48

const REEL_REPEAT_COUNT = 14

const REEL_TRANSITION_MS = 4200

const cloneTemplateOptions = (templateId: string): OptionItem[] => {
  const target = templates.find((item) => item.id === templateId) || templates[0]
  return cloneTemplate(target.options).map((label, index) => ({
    id: `${target.id}_${index}`,
    label,
    builtIn: true,
  }))
}

const createOption = (label: string): OptionItem => ({
  id: `custom_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
  label,
  builtIn: false,
})

function mountedEffect(effect: () => void | (() => void)) {
  let cleanup: void | (() => void)
  onMounted(() => { cleanup = effect() })
  onBeforeUnmount(() => { if (cleanup) cleanup() })
}

const activeTemplateId = shallowRef(templates[0].id)
const activeTemplateTitle = shallowRef(templates[0].title)
const activeTemplateDesc = shallowRef(templates[0].desc)
const optionInput = shallowRef('')
const options = shallowRef(cloneTemplateOptions(templates[0].id))
const hasResult = shallowRef(false)
const isPicking = shallowRef(false)
const resultText = shallowRef('')
const reelItems = shallowRef<ReelItem[]>([])
const reelOffset = shallowRef(0)
const reelDuration = shallowRef(0)
let pickTimer: ReturnType<typeof setTimeout> | null = null

let picking = false

onShareAppMessage(() => ({
    imageUrl: friendShareImage(),
    title: '选择困难时，让这个小工具帮你随机决定',
    path: '/packages/tools/choice-helper/choice-helper',
  }))

onShareTimeline(() => ({
    imageUrl: timelineShareImage(),
    title: '选择困难助手：今天吃什么、喝什么、做什么',
  }))

const clearPickTimer = () => {
    if (pickTimer) {
      clearTimeout(pickTimer)
      pickTimer = null
    }
  }

const resetPickState = (extra?: {
    activeTemplateId?: string
    activeTemplateTitle?: string
    activeTemplateDesc?: string
    optionInput?: string
    options?: OptionItem[]
  }) => {
    hasResult.value = false
    resultText.value = ''
    reelItems.value = []
    reelOffset.value = 0
    reelDuration.value = 0
    if (extra?.activeTemplateId !== undefined) activeTemplateId.value = extra.activeTemplateId
    if (extra?.activeTemplateTitle !== undefined) activeTemplateTitle.value = extra.activeTemplateTitle
    if (extra?.activeTemplateDesc !== undefined) activeTemplateDesc.value = extra.activeTemplateDesc
    if (extra?.optionInput !== undefined) optionInput.value = extra.optionInput
    if (extra?.options !== undefined) options.value = extra.options
  }

const buildReelData = (list: OptionItem[], finalIndex: number) => {
    const nextReelItems: ReelItem[] = []
    for (let repeat = 0; repeat < REEL_REPEAT_COUNT; repeat += 1) {
      list.forEach((item) => {
        nextReelItems.push({ id: `${item.id}_${repeat}`, label: item.label })
      })
    }
    const finalSlotIndex = list.length * 4 + finalIndex
    const startSlotIndex = finalSlotIndex + list.length * 3
    return { reelItems: nextReelItems, finalSlotIndex, startSlotIndex }
  }

const getReelOffset = (slotIndex: number) => Math.round(REEL_ITEM_HEIGHT - slotIndex * REEL_ITEM_HEIGHT)

const onPick = () => {
    if (picking || isPicking.value) return
    if (options.value.length < 2) {
      uni.showToast({ title: '至少保留 2 个选项', icon: 'none' })
      return
    }

    const finalIndex = Math.floor(Math.random() * options.value.length)
    const finalOption = options.value[finalIndex]
    const { reelItems: nextReelItems, startSlotIndex, finalSlotIndex } = buildReelData(options.value, finalIndex)

    clearPickTimer()
    picking = true
    isPicking.value = true
    hasResult.value = false
    resultText.value = ''
    reelItems.value = nextReelItems
    reelOffset.value = 0
    reelDuration.value = 0

    pickTimer = setTimeout(() => {
      if (!picking) return
      const startOffset = getReelOffset(startSlotIndex)
      const targetOffset = getReelOffset(finalSlotIndex)
      reelOffset.value = startOffset
      reelDuration.value = 0

      pickTimer = setTimeout(() => {
        reelOffset.value = targetOffset
        reelDuration.value = REEL_TRANSITION_MS
        pickTimer = setTimeout(() => {
          clearPickTimer()
          picking = false
          isPicking.value = false
          hasResult.value = true
          resultText.value = finalOption.label
          reelOffset.value = targetOffset
          reelDuration.value = 0
        }, REEL_TRANSITION_MS)
      }, 60)
    }, 30)
  }

mountedEffect(() => {
    return () => {
      if (pickTimer) clearTimeout(pickTimer)
    }
  })

const handleAction1 = (captured1: any) => {
                      if (captured1.id === activeTemplateId.value || isPicking.value) return
                      resetPickState({
                        activeTemplateId: captured1.id,
                        activeTemplateTitle: captured1.title,
                        activeTemplateDesc: captured1.desc,
                        optionInput: '',
                        options: cloneTemplateOptions(captured1.id),
                      })
                    }

const handleAction2 = (e: any) => { optionInput.value = e.detail.value || '' }

const handleAction3 = () => {
                  const value = String(optionInput.value || '').trim()
                  if (!value) {
                    uni.showToast({ title: '先输入一个选项', icon: 'none' })
                    return
                  }
                  if (options.value.some((item) => item.label === value)) {
                    uni.showToast({ title: '这个选项已经有了', icon: 'none' })
                    return
                  }
                  resetPickState({
                    optionInput: '',
                    options: [...options.value, createOption(value)],
                  })
                }

const handleAction4 = (captured1: any) => {
                        if (isPicking.value) return
                        resetPickState({
                          options: options.value.filter((row) => row.id !== captured1.id),
                        })
                      }

const handleAction5 = () => {
                  if (isPicking.value) return
                  const target = templates.find((item) => item.id === activeTemplateId.value) || templates[0]
                  resetPickState({
                    activeTemplateTitle: target.title,
                    activeTemplateDesc: target.desc,
                    optionInput: '',
                    options: cloneTemplateOptions(target.id),
                  })
                }
</script>

<style lang="scss" src="./choice-helper.scss"></style>
