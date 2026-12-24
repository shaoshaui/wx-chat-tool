<template>
  <view class="shell sky-page sky-page--health">
    <NavigationBar title="盆底肌训练" scene="health" />
    <scroll-view class="page-scroll" scroll-y>
      <view class="training-page">
        <ToolIntroCard title="10 分钟训练" description="跟随节奏交替收紧与放松" />
        <view class="gold-card session-card">
          <view class="session-head">
            <text class="gold-tag">{{ phaseLabel }}</text>
            <text class="gold-tag" @tap="toggleSound">{{ soundOn ? '声音开启' : '声音关闭' }}</text>
          </view>
          <text class="training-clock">{{ screen === 'countdown' ? countdown : formatRemainClock(snapshot.remainingMs) }}</text>
          <text class="gold-muted">{{ stageLabel }}</text>
          <view class="training-rhythm" :class="{ running: screen === 'training' }">
            <view v-for="(bar,index) in bars" :key="index" :style="{ height: bar + '%', animationDelay: index * 90 + 'ms' }" />
          </view>
          <view class="progress-track"><view :style="{ width: progress + '%' }" /></view>
          <text class="gold-muted">{{ stageHint }}</text>
        </view>
        <button class="gold-primary train-primary" @tap="primaryAction">{{ primaryLabels[screen] }}</button>
        <button v-if="screen === 'training' || screen === 'paused'" class="training-secondary" @tap="resetReady">结束本次训练</button>
      </view>
    </scroll-view>
  </view>
</template>

<script setup lang="ts">
import { friendShareImage, timelineShareImage } from '@/utils/share'
import { computed, onBeforeUnmount, shallowRef } from 'vue'

import { onHide, onShareAppMessage, onShareTimeline } from '@dcloudio/uni-app'



import NavigationBar from '@/components/NavigationBar/index.vue'
import ToolIntroCard from '@/packages/tools/components/ToolIntroCard/index.vue'

import { PHASE_CUES } from './cues'

import {
  SESSION_MS,
  createSession,
  cueForTransition,
  formatRemainClock,
  getStateAt,
  readSoundEnabled,
  writeSoundEnabled,
  type Cue,
  type TrainingSnapshot,
} from './pelvic-floor.logic'

type Screen = 'ready' | 'countdown' | 'training' | 'paused' | 'done'

type CueAudio = {
  src: string
  stop: () => void
  play: () => void
  destroy: () => void
}

const screen = shallowRef<Screen>('ready')
const countdown = shallowRef(3)
const elapsedMs = shallowRef(0)
const soundOn = shallowRef(readSoundEnabled())
const session = shallowRef(createSession(Date.now()))
let origin = 0

let lastCue: TrainingSnapshot | null = null

let timers: Array<ReturnType<typeof setTimeout>> = []

let audio: CueAudio | null = null

const snapshot = computed(() => (getStateAt(elapsedMs.value, session.value)))

const clearTimers = () => {
    timers.forEach((timer) => clearTimeout(timer))
    timers = []
  }

const stopAudio = () => {
    try {
      audio?.stop()
    } catch {
      audio = null
    }
  }

const playSrc = (src: string) => {
    if (!soundOn.value || !src) return
    try {
      const player = audio || (uni.createInnerAudioContext() as CueAudio)
      audio = player
      player.stop()
      player.src = src
      player.play()
    } catch {
      audio = null
    }
  }

const playCue = (cue: Cue) => playSrc(PHASE_CUES[cue])

const cancelCountdown = () => {
    clearTimers()
    stopAudio()
    lastCue = null
    screen.value = 'ready'
  }

const tick = () => {
    if (screen.value !== 'training') return
    const elapsed = Date.now() - origin
    const next = getStateAt(elapsed, session.value)
    const cue = cueForTransition(lastCue, next)
    lastCue = next
    elapsedMs.value = next.elapsedMs
    if (cue) playCue(cue)
    if (next.status === 'done') {
      screen.value = 'done'
      return
    }
    timers.push(setTimeout(tick, 50))
  }

const startTraining = () => {
    clearTimers()
    origin = Date.now() - elapsedMs.value
    lastCue = elapsedMs.value > 0 ? getStateAt(elapsedMs.value, session.value) : null
    screen.value = 'training'
    tick()
  }

const pauseTraining = () => {
    if (screen.value !== 'training') return
    clearTimers()
    stopAudio()
    const elapsed = Math.min(Math.max(0, Date.now() - origin), SESSION_MS)
    elapsedMs.value = elapsed
    screen.value = 'paused'
  }

const beginCountdown = () => {
    if (screen.value !== 'ready' && screen.value !== 'done') return
    clearTimers()
    stopAudio()
    lastCue = null
    elapsedMs.value = 0
    countdown.value = 3
    screen.value = 'countdown'
    ;[1, 2].forEach((step) => {
      timers.push(setTimeout(() => {
        if (screen.value !== 'countdown') return
        countdown.value = 3 - step
      }, step * 1000))
    })
    timers.push(setTimeout(() => {
      if (screen.value !== 'countdown') return
      startTraining()
    }, 3000))
  }

const toggleSound = () => {
    const next = !soundOn.value
    soundOn.value = next
    writeSoundEnabled(next)
    if (!next) stopAudio()
  }

const resetReady = () => {
    clearTimers()
    stopAudio()
    const next = createSession(Date.now())
    session.value = next
    lastCue = null
    elapsedMs.value = 0
    screen.value = 'ready'
  }

onHide(() => {
    if (screen.value === 'training') pauseTraining()
    else if (screen.value === 'countdown') cancelCountdown()
  })

onShareAppMessage(() => ({
    imageUrl: friendShareImage(),
    title: '盆底肌训练：10分钟渐进组合',
    path: '/packages/tools/pelvic-floor/pelvic-floor',
  }))

onShareTimeline(() => ({
    imageUrl: timelineShareImage(),
    title: '盆底肌训练：1秒到6秒，跟着节奏收缩放松',
  }))

const bars = [38, 60, 48, 72, 56, 37]
const primaryLabels: Record<Screen, string> = { ready: '开始今日训练', countdown: '取消倒数', training: '暂停训练', paused: '继续训练', done: '再练一次' }
const phaseLabel = computed(() => screen.value === 'training' ? (snapshot.value.phase === 'contract' ? '收紧' : '放松') :
  ({ ready: '准备训练', countdown: '准备开始', paused: '已暂停', done: '训练完成' })[screen.value])
const progress = computed(() => Math.max(0, Math.min(100, 100 * snapshot.value.elapsedMs / SESSION_MS)))
const stageLabel = computed(() => {
  if (screen.value === 'done') return '本次已完成 10 分钟训练'
  if (screen.value === 'countdown') return '调整好姿势，跟随节奏'
  if (screen.value === 'ready') return '随机组合 · 1 / 2 / 4 / 6 秒'
  const state = snapshot.value
  return state.intervalSeconds + ' 秒节奏 · 第 ' + state.repNumber + ' / ' + state.stageReps + ' 轮'
})
const stageHint = computed(() => {
  if (screen.value === 'paused') return '继续后从当前进度开始'
  if (screen.value !== 'training') return '总训练时长 10 分钟'
  const state = snapshot.value
  return '当前阶段剩余 ' + Math.ceil((state.phaseDurationMs - state.phaseElapsedMs) / 1000) + ' 秒'
})
function primaryAction() {
  if (screen.value === 'countdown') cancelCountdown()
  else if (screen.value === 'training') pauseTraining()
  else if (screen.value === 'paused') startTraining()
  else {
    if (screen.value === 'done') resetReady()
    beginCountdown()
  }
}

onBeforeUnmount(() => {
    clearTimers()
    stopAudio()
    try {
      audio?.destroy()
    } catch {
      audio = null
    }
  })
</script>

<style scoped>
.training-page { display:flex; flex-direction:column; gap:8px; padding:12px 16px 25px; }
.session-card { text-align:center; background:#fbfdff; }
.session-head { display:flex; justify-content:space-between; }
.training-clock { display:block; color:#224483; font-size:56px; font-weight:850; line-height:1.25; margin-top:10px; }
.training-rhythm { height:56px; display:flex; align-items:center; justify-content:center; gap:10px; margin:13px 0; }
.training-rhythm view { width:13px; border-radius:9px; background:linear-gradient(180deg,#57c9f6,#7353fa); }
.training-rhythm.running view { animation: pulse .7s ease-in-out infinite alternate; }
@keyframes pulse { from { transform:scaleY(.53); } to { transform:scaleY(1.22); } }
.progress-track { margin:9px 0; height:7px; border-radius:9px; background:#e6efff; overflow:hidden; }
.progress-track view { height:100%; background:#4485fb; }
.train-primary,.training-secondary { margin:3px 0; font-size:14px; }
.training-secondary { border-radius:99px; background:#e9f0ff; color:#375994; }
</style>
