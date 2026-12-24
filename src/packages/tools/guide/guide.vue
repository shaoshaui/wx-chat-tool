<template>
<view class="shell">
<NavigationBar title="新手必读" background="var(--s-1-weak, #f5f7fa)">
</NavigationBar>
<scroll-view class="page-scroll" :scroll-y="true" :enhanced="true" :show-scrollbar="false">
<view class="page">
<ToolIntroCard title="四步就能用" description="找到工具、填好内容、开始处理、保存结果。大多数功能都按这个顺序操作。">
</ToolIntroCard>
<view class="card">
<text class="card__title">最简单的使用方法</text>
<view class="step-list">
<template v-for="(item, index1) in quickSteps" :key="index1">
<view class="step-row">
<view class="step-number">{{ item.number }}</view>
<view class="step-copy">
<text class="step-title">{{ item.title }}</text>
<text class="step-desc">{{ item.desc }}</text>
</view>
</view>
</template>
</view>
</view>
<view class="card">
<text class="card__title">处理图片和视频</text>
<text class="card__lead">相册、拍摄和处理结果，都在这里说明。</text>
<view class="plain-list">
<template v-for="(item, index2) in mediaSteps" :key="index2">
<view class="plain-row">
<text class="plain-title">{{ item.title }}</text>
<text class="plain-desc">{{ item.desc }}</text>
</view>
</template>
</view>
</view>
<view class="card">
<text class="card__title">不同工具怎么用</text>
<view class="category-list">
<template v-for="(item, index3) in categoryTips" :key="index3">
<view class="category-row">
<text class="category-title">{{ item.title }}</text>
<text class="category-desc">{{ item.desc }}</text>
</view>
</template>
</view>
</view>
<view class="card">
<text class="card__title">遇到问题先看这里</text>
<view class="faq-list">
<template v-for="(item, index4) in commonQuestions" :key="index4">
<view class="faq-row">
<text class="faq-question">{{ item.question }}</text>
<text class="faq-answer">{{ item.answer }}</text>
</view>
</template>
</view>
</view>
<view class="notice-card">
<text class="notice-card__title">放心使用</text>
<text class="notice-card__text">本地图片工具和视频压缩在手机上完成。在线转换会在操作前询问是否上传文件。</text>
</view>
</view>
</scroll-view>
</view>
</template>

<script setup lang="ts">
import { friendShareImage, timelineShareImage } from '@/utils/share'
import { onShareAppMessage, onShareTimeline } from '@dcloudio/uni-app'

import NavigationBar from '@/components/NavigationBar/index.vue'

import ToolIntroCard from '@/packages/tools/components/ToolIntroCard/index.vue'

const quickSteps = [
  {
    number: '1',
    title: '先找到工具',
    desc: '首页可以直接点主推或热门工具。没看到想要的，就点搜索框，输入“压缩、长图、房贷、日期”等关键词。',
  },
  {
    number: '2',
    title: '按页面提示填写',
    desc: '需要图片就先选图片，需要计算就填写数字。带“可选”的内容可以先不填，必填内容没填完时按钮会保持灰色。',
  },
  {
    number: '3',
    title: '点击开始处理',
    desc: '确认设置后点击蓝色按钮。图片较大、视频较长时会多等一会儿，处理过程中不要连续点击。',
  },
  {
    number: '4',
    title: '保存处理结果',
    desc: '图片和视频处理完成后，可以保存到手机相册，再由你自行使用。',
  },
]

const mediaSteps = [
  {
    title: '从哪里选文件？',
    desc: '图片工具可以从手机相册选择，也可以直接拍照；视频工具请按页面提示选择来源。',
  },
  {
    title: '怎么直接拍照？',
    desc: '在图片选择菜单中点击“拍摄照片”，拍摄完成并确认后即可继续处理。',
  },
  {
    title: '为什么保存失败？',
    desc: '第一次保存时需要允许访问相册。如果之前点了拒绝，请到微信设置中重新开启相册权限。',
  },
]

const categoryTips = [
  {
    title: '图片与视频',
    desc: '适合压缩文件、调整尺寸、加水印、拼接长图、切九宫格和生成二维码。处理前先看清格式、尺寸和数量提示。',
  },
  {
    title: '生活计算',
    desc: '适合快速估算房贷、工资、养老金、日期和商品单价。结果用于参考，实际金额和政策口径以官方信息为准。',
  },
  {
    title: '日常小助手',
    desc: '选择困难、单位换算、校准尺子和打牌记账都在搜索页里。直接搜索名称会比翻列表更快。',
  },
  {
    title: '官方服务入口',
    desc: '电子社保卡、12333 等入口会跳转到对应官方小程序，返回后仍可继续使用当前工具箱。',
  },
]

const commonQuestions = [
  {
    question: '按钮为什么点不了？',
    answer: '通常是必填内容还没填、图片还没选，或者上一次处理还没结束。看看页面上的灰色提示，补齐后按钮会自动变蓝。',
  },
  {
    question: '我的图片和视频会被上传吗？',
    answer: '标记为本地处理的工具在手机上加工图片或文件。转换结果可以保存到相册或在「我的文件」中查看。',
  },
  {
    question: '计算结果一定准确吗？',
    answer: '计算工具适合快速估算和比较。房贷、工资、退休等结果会受地区、时间和政策影响，办理业务时请以合同或官方结果为准。',
  },
  {
    question: '换手机后记录还在吗？',
    answer: '打牌记账等本地记录只保存在当前设备和当前微信环境。清理微信数据、重装小程序或换手机后，记录可能无法恢复。',
  },
  {
    question: '搜索为什么没有网页结果？',
    answer: '这里的搜索只用来找工具箱中已有的功能，不会联网搜索网页。可以换一个更短的关键词再试。',
  },
]

onShareAppMessage(() => ({
    imageUrl: friendShareImage(),
    title: '全能工具箱新手指南：四步学会使用',
    path: '/packages/tools/guide/guide',
  }))

onShareTimeline(() => ({
    imageUrl: timelineShareImage(),
    title: '全能工具箱新手指南',
  }))
</script>

<style lang="scss" src="./guide.scss"></style>
