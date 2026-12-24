<template>
<view class="shell">
<NavigationBar title="打牌记账" background="var(--s-1-weak, #f5f7fa)">
</NavigationBar>
<scroll-view class="page-scroll" :scroll-y="true" :enhanced="true" :show-scrollbar="false">
<view class="page">
<ToolIntroCard title="输赢记清，收局算清" description="单人本地记账，不联网也能自动结算谁付谁。">
</ToolIntroCard>
<view class="form-card form-card--first">
<text class="card-title">当前牌局</text>
<view class="field-list">
<view class="field-row">
<view class="field-icon tone-player">
<text class="field-icon-emoji">👥</text>
</view>
<view class="field-main">
<text class="field-label">添加玩家</text>
<view class="player-input-row">
<input class="field-input player-input" type="text" :value="draft.playerNameInput" placeholder="输入玩家名字" placeholder-class="input-placeholder" @input="handleAction1($event)">
</input>
<view class="mini-action" @tap="onAddPlayer">添加</view>
</view>
</view>
</view>
</view>
<view class="player-section">
<text class="section-label">玩家名单</text>
<template v-if="draft.players.length">
<view class="player-list">
<template v-for="(item, index1) in draft.players" :key="index1">
<view class="player-chip">
<text>{{ item.name }}</text>
<view class="player-chip-close" @tap="handleAction2(item)">
<text class="chip-close-text">×</text>
</view>
</view>
</template>
</view>
</template>
<template v-else>
<text class="empty-inline">先加玩家，再开始记输赢。</text>
</template>
</view>
<text class="helper-note">记录只保存在当前设备和当前微信里，不会同步到其他手机。记账时建议大家一起确认，收局结算更清楚。</text>
</view>
<view class="form-card">
<text class="card-title">记一笔输赢</text>
<view class="field-list compact-fields">
<template v-for="local2 in [true]" :key="0">
<template v-for="local3 in [local2 ? '输' : '赢']" :key="0">
<template v-for="local4 in [local2 ? 'tone-loser' : 'tone-winner']" :key="0">
<template v-for="local5 in [local2 ? 'loser' : 'winner']" :key="0">
<template v-for="local6 in [local2 ? '输家' : '赢家']" :key="0">
<template v-for="local7 in [local2 ? selectedState.selectedLoserName : selectedState.selectedWinnerName]" :key="0">
<template v-for="local8 in [local2 ? selectedState.selectedLoserIndex : selectedState.selectedWinnerIndex]" :key="0">
<template v-if="draft.players.length < 2">
<view class="field-row compact selector-row is-disabled">
<view :class="`field-icon ${local4}`">
<text :class="`field-icon-text ${local5}`">{{ local3 }}</text>
</view>
<view class="field-main">
<text class="field-label">{{ local6 }}</text>
<text class="selector-value">先添加至少 2 位玩家</text>
</view>
</view>
</template>
<template v-if="!(draft.players.length < 2)">
<picker mode="selector" :range="draft.players" range-key="name" :value="local8" @change="handleAction3($event, ('loser'))">
<view class="field-row compact selector-row">
<view :class="`field-icon ${local4}`">
<text :class="`field-icon-text ${local5}`">{{ local3 }}</text>
</view>
<view class="field-main">
<text class="field-label">{{ local6 }}</text>
<text :class="`selector-value ${local7 ? 'is-filled' : ''}`">{{ local7 || `点这里选择${local6}` }}</text>
</view>
<text class="selector-action">{{ local7 ? '重选' : '选择' }}</text>
</view>
</picker>
</template>
</template>
</template>
</template>
</template>
</template>
</template>
</template>
<template v-for="local9 in [false]" :key="0">
<template v-for="local10 in [local9 ? '输' : '赢']" :key="0">
<template v-for="local11 in [local9 ? 'tone-loser' : 'tone-winner']" :key="0">
<template v-for="local12 in [local9 ? 'loser' : 'winner']" :key="0">
<template v-for="local13 in [local9 ? '输家' : '赢家']" :key="0">
<template v-for="local14 in [local9 ? selectedState.selectedLoserName : selectedState.selectedWinnerName]" :key="0">
<template v-for="local15 in [local9 ? selectedState.selectedLoserIndex : selectedState.selectedWinnerIndex]" :key="0">
<template v-if="draft.players.length < 2">
<view class="field-row compact selector-row is-disabled">
<view :class="`field-icon ${local11}`">
<text :class="`field-icon-text ${local12}`">{{ local10 }}</text>
</view>
<view class="field-main">
<text class="field-label">{{ local13 }}</text>
<text class="selector-value">先添加至少 2 位玩家</text>
</view>
</view>
</template>
<template v-if="!(draft.players.length < 2)">
<picker mode="selector" :range="draft.players" range-key="name" :value="local15" @change="handleAction4($event, ('winner'))">
<view class="field-row compact selector-row">
<view :class="`field-icon ${local11}`">
<text :class="`field-icon-text ${local12}`">{{ local10 }}</text>
</view>
<view class="field-main">
<text class="field-label">{{ local13 }}</text>
<text :class="`selector-value ${local14 ? 'is-filled' : ''}`">{{ local14 || `点这里选择${local13}` }}</text>
</view>
<text class="selector-action">{{ local14 ? '重选' : '选择' }}</text>
</view>
</picker>
</template>
</template>
</template>
</template>
</template>
</template>
</template>
</template>
</view>
<view :class="`selection-preview ${selectedState.selectedLoserName && selectedState.selectedWinnerName ? 'is-ready' : ''}`">
<text>{{ selectedState.selectedPreviewText }}</text>
</view>
<view class="field-list compact-fields amount-fields">
<view class="field-row compact">
<view class="field-icon tone-amount">
<text class="field-icon-emoji">¥</text>
</view>
<view class="field-main">
<text class="field-label">金额</text>
<input class="field-input" type="digit" :value="draft.amountInput" placeholder="请输入金额" placeholder-class="input-placeholder" @input="handleAction5($event)">
</input>
</view>
<text class="field-unit">元</text>
</view>
<view class="field-row compact">
<view class="field-icon tone-note">
<text class="field-icon-emoji">📝</text>
</view>
<view class="field-main">
<text class="field-label">备注</text>
<input class="field-input" type="text" :value="draft.noteInput" placeholder="可选，例如自摸、包牌" placeholder-class="input-placeholder" @input="handleAction6($event)">
</input>
</view>
</view>
</view>
<view class="button-row">
<view class="primary-btn" @tap="onAddRecord">加入这一笔</view>
</view>
<view class="record-section">
<text class="section-label">当前记录</text>
<template v-if="recordsView.length">
<view class="record-list">
<template v-for="(item, index16) in recordsView" :key="index16">
<view class="record-item">
<view class="record-main">
<text class="record-title">{{ item.loserName }}→ {{ item.winnerName }}</text>
<template v-if="item.noteText">
<text class="record-note">{{ item.noteText }}</text>
</template>
</view>
<view class="record-side">
<text class="record-amount">{{ item.amountText }}元</text>
<text class="record-delete" @tap="handleAction7(item)">删除</text>
</view>
</view>
</template>
</view>
</template>
<template v-else>
<text class="empty-inline">还没有记录，记上一笔就会自动开始结算。</text>
</template>
</view>
</view>
<view class="result-card">
<view class="settlement-head">
<view>
<text class="settlement-title">自动结算</text>
<text class="settlement-subtitle">按净输赢合并，少转几笔也能算清。</text>
</view>
<text class="settlement-badge">{{ summary.transferCount }}笔转账</text>
</view>
<view class="settlement-stats">
<view class="stat-pill">
<text class="stat-label">玩家</text>
<text class="stat-value">{{ draft.players.length }}人</text>
</view>
<view class="stat-pill">
<text class="stat-label">记录</text>
<text class="stat-value">{{ summary.totalRounds }}笔</text>
</view>
<view class="stat-pill">
<text class="stat-label">流水</text>
<text class="stat-value">{{ summary.totalAmount }}元</text>
</view>
</view>
<view class="detail-card">
<text class="detail-title">每人净输赢</text>
<template v-if="summary.netPlayers.length">
<view class="balance-list">
<template v-for="(item, index17) in summary.netPlayers" :key="index17">
<view :class="`balance-item ${item.toneClass}`">
<text class="balance-name">{{ item.name }}</text>
<view class="balance-meta">
<text class="balance-status">{{ item.statusText }}</text>
<text class="balance-value">{{ item.netText }}元</text>
</view>
</view>
</template>
</view>
</template>
<template v-else>
<text class="empty-inline">先添加玩家，结算结果会显示在这里。</text>
</template>
<text class="detail-title transfer-title">建议结算</text>
<template v-if="summary.transfers.length">
<view class="transfer-list">
<template v-for="(item, index18) in summary.transfers" :key="index18">
<view class="transfer-item">
<text class="transfer-text">{{ item.fromName }}付给 {{ item.toName }}</text>
<text class="transfer-value">{{ item.amountText }}元</text>
</view>
</template>
</view>
</template>
<template v-else>
<text class="empty-inline">记完输赢后，这里会自动算出谁付谁。</text>
</template>
</view>
<view class="settlement-actions">
<view class="primary-btn save-button" @tap="onSaveSession">保存到本机</view>
<view class="new-session-link" @tap="onNewSession">清空并新开一局</view>
</view>
</view>
<view class="form-card">
<text class="card-title">本机牌局</text>
<template v-if="savedSessions.length">
<view class="saved-list">
<template v-for="(item, index19) in savedSessions" :key="index19">
<view class="saved-item">
<view class="saved-main">
<text class="saved-title">{{ item.title }}</text>
<text class="saved-meta">{{ item.metaText }}· {{ item.savedAtText }}</text>
<text class="saved-desc">当前流水 {{ item.totalAmountText }}元，建议结算 {{ item.summary.transferCount }}笔</text>
</view>
<view class="saved-actions">
<text class="saved-action" @tap="handleAction8(item)">继续记</text>
<text class="saved-action danger" @tap="handleAction9(item)">删除</text>
</view>
</view>
</template>
</view>
</template>
<template v-else>
<text class="empty-inline">还没有保存过牌局，点上面的“保存到本机”后会出现在这里。</text>
</template>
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

import { removePlayerAndRecords } from './poker-ledger.logic'

import {
  MAX_PLAYERS,
  buildRecordViews,
  buildSelectedPlayerState,
  buildSessionTitle,
  buildSummary,
  clonePlayers,
  cloneRecords,
  createId,
  getDefaultDraft,
  getEmptySummary,
  loadStoredDraft,
  mapSavedSessions,
  persistDraft,
  readSessions,
  writeSessions,
  type Draft,
  type RecordView,
  type SavedSession,
  type SelectedPlayerState,
  type Summary,
} from '@/utils/poker-ledger'

type DraftField = 'playerNameInput' | 'amountInput' | 'noteInput'

function mountedEffect(effect: () => void | (() => void)) {
  let cleanup: void | (() => void)
  onMounted(() => { cleanup = effect() })
  onBeforeUnmount(() => { if (cleanup) cleanup() })
}

const draft = shallowRef<Draft>(getDefaultDraft())
const summary = shallowRef<Summary>(getEmptySummary())
const recordsView = shallowRef<RecordView[]>([])
const selectedState = shallowRef<SelectedPlayerState>(buildSelectedPlayerState([], '', ''))
const savedSessions = shallowRef<SavedSession[]>([])
const refreshDerived = (nextDraft: Draft) => {
    summary.value = buildSummary(nextDraft.players, nextDraft.records)
    recordsView.value = buildRecordViews(nextDraft.players, nextDraft.records)
    selectedState.value = buildSelectedPlayerState(
      nextDraft.players,
      nextDraft.selectedLoserId,
      nextDraft.selectedWinnerId,
    )
  }

const applyDraft = (nextDraft: Draft, shouldPersist = true) => {
    draft.value = nextDraft
    refreshDerived(nextDraft)
    if (shouldPersist) persistDraft(nextDraft)
  }

const loadLocalData = () => {
    const nextDraft = loadStoredDraft()
    draft.value = nextDraft
    refreshDerived(nextDraft)
    savedSessions.value = mapSavedSessions(readSessions())
  }

const refreshSavedSessions = () => {
    savedSessions.value = mapSavedSessions(readSessions())
  }

const onInput = (field: DraftField, value: string) => {
    applyDraft({ ...draft.value, [field]: value })
  }

const onAddPlayer = () => {
    const name = String(draft.value.playerNameInput || '').trim()

    if (!name) {
      uni.showToast({ title: '先输入玩家名字', icon: 'none' })
      return
    }

    if (draft.value.players.length >= MAX_PLAYERS) {
      uni.showToast({ title: `最多支持 ${MAX_PLAYERS} 人`, icon: 'none' })
      return
    }

    if (draft.value.players.some((item) => item.name === name)) {
      uni.showToast({ title: '玩家名字不要重复', icon: 'none' })
      return
    }

    applyDraft({
      ...draft.value,
      players: [...draft.value.players, { id: createId('player'), name }],
      playerNameInput: '',
    })
  }

const removePlayer = (id: string) => {
    const player = draft.value.players.find((item) => item.id === id)
    if (!player) return

    const relatedRecordCount = draft.value.records.filter((item) => (
      item.loserId === id || item.winnerId === id
    )).length

    const { players, records } = removePlayerAndRecords(draft.value.players, draft.value.records, id)

    applyDraft({
      ...draft.value,
      players,
      records,
      selectedLoserId: draft.value.selectedLoserId === id ? '' : draft.value.selectedLoserId,
      selectedWinnerId: draft.value.selectedWinnerId === id ? '' : draft.value.selectedWinnerId,
    })

    uni.showToast({
      title: relatedRecordCount ? `已移除 ${player.name} 和相关记录` : `已移除 ${player.name}`,
      icon: 'none',
    })
  }

const onRemovePlayer = (id: string) => {
    const player = draft.value.players.find((item) => item.id === id)
    if (!player) return

    const relatedRecordCount = draft.value.records.filter((item) => (
      item.loserId === id || item.winnerId === id
    )).length

    if (relatedRecordCount) {
      uni.showModal({
        title: '移除玩家',
        content: `${player.name} 关联了 ${relatedRecordCount} 笔记录，移除后这些记录也会删除。`,
        confirmText: '移除',
        confirmColor: '#c56b6b',
        success: ({ confirm }) => {
          if (confirm) removePlayer(id)
        },
      })
      return
    }

    removePlayer(id)
  }

const onPickerChange = (role: 'loser' | 'winner', index: number) => {
    const player = draft.value.players[index]
    if (!player) return

    if (role === 'loser' && player.id === draft.value.selectedWinnerId) {
      uni.showToast({ title: '输家和赢家不能选同一个人', icon: 'none' })
      return
    }

    if (role === 'winner' && player.id === draft.value.selectedLoserId) {
      uni.showToast({ title: '输家和赢家不能选同一个人', icon: 'none' })
      return
    }

    applyDraft({
      ...draft.value,
      selectedLoserId: role === 'loser' ? player.id : draft.value.selectedLoserId,
      selectedWinnerId: role === 'winner' ? player.id : draft.value.selectedWinnerId,
    })
  }

const onAddRecord = () => {
    const amount = Number(draft.value.amountInput)
    const { selectedLoserId: loserId, selectedWinnerId: winnerId } = draft.value
    const note = String(draft.value.noteInput || '').trim()

    if (draft.value.players.length < 2) {
      uni.showToast({ title: '至少先添加 2 个玩家', icon: 'none' })
      return
    }

    if (!loserId || !winnerId) {
      uni.showToast({ title: '先选输家和赢家', icon: 'none' })
      return
    }

    if (loserId === winnerId) {
      uni.showToast({ title: '输家和赢家不能是同一人', icon: 'none' })
      return
    }

    if (!amount || amount <= 0) {
      uni.showToast({ title: '请输入正确金额', icon: 'none' })
      return
    }

    applyDraft({
      ...draft.value,
      records: [
        ...draft.value.records,
        {
          id: createId('record'),
          loserId,
          winnerId,
          amount: Number(amount.toFixed(2)),
          note,
          createdAt: Date.now(),
        },
      ],
      amountInput: '',
      noteInput: '',
    })
  }

const onDeleteRecord = (id: string) => {
    applyDraft({
      ...draft.value,
      records: draft.value.records.filter((item) => item.id !== id),
    })
  }

const getResolvedTitle = ({
    sessions,
    sessionId,
    createdAt,
  }: {
    sessions: ReturnType<typeof readSessions>
    sessionId: string
    createdAt: number
  }) => buildSessionTitle({
    sessions,
    sessionId,
    createdAt,
    players: draft.value.players,
  })

const onSaveSession = () => {
    if (!draft.value.players.length || !draft.value.records.length) {
      uni.showToast({ title: '先记几笔再保存', icon: 'none' })
      return
    }

    const sessions = readSessions()
    const now = Date.now()
    const sessionId = draft.value.activeSessionId || createId('session')
    const existingIndex = sessions.findIndex((item) => item.id === sessionId)
    const createdAt = existingIndex >= 0 ? sessions[existingIndex].createdAt : draft.value.draftStartedAt
    const sessionPayload = {
      id: sessionId,
      title: getResolvedTitle({ sessions, sessionId, createdAt }),
      createdAt,
      updatedAt: now,
      players: clonePlayers(draft.value.players),
      records: cloneRecords(draft.value.records),
    }

    if (existingIndex >= 0) {
      sessions.splice(existingIndex, 1, sessionPayload)
    } else {
      sessions.unshift(sessionPayload)
    }

    writeSessions(sessions)
    applyDraft({ ...draft.value, activeSessionId: sessionId, sessionTitle: '' })
    refreshSavedSessions()

    uni.showToast({
      title: existingIndex >= 0 ? '已更新到本机' : '已保存到本机',
      icon: 'none',
    })
  }

const onLoadSession = (id: string) => {
    const session = readSessions().find((item) => item.id === id)

    if (!session) {
      uni.showToast({ title: '这局记录没找到', icon: 'none' })
      refreshSavedSessions()
      return
    }

    const nextDraft = {
      activeSessionId: session.id,
      draftStartedAt: session.createdAt || Date.now(),
      sessionTitle: session.title || '',
      playerNameInput: '',
      players: clonePlayers(session.players),
      selectedLoserId: '',
      selectedWinnerId: '',
      amountInput: '',
      noteInput: '',
      records: cloneRecords(session.records),
    }

    applyDraft(nextDraft)
    uni.showToast({ title: '已载入这局牌', icon: 'none' })
  }

const onDeleteSession = (id: string) => {
    const target = savedSessions.value.find((item) => item.id === id)
    if (!target) return

    uni.showModal({
      title: '删除牌局',
      content: `确认删除“${target.title}”吗？`,
      success: ({ confirm }) => {
        if (!confirm) return

        const sessions = readSessions().filter((item) => item.id !== id)
        writeSessions(sessions)
        refreshSavedSessions()

        if (draft.value.activeSessionId === id) {
          applyDraft(getDefaultDraft())
        }

        uni.showToast({ title: '已删除', icon: 'none' })
      },
    })
  }

const resetDraft = () => {
    applyDraft(getDefaultDraft())
  }

const onNewSession = () => {
    const hasContent = draft.value.players.length || draft.value.records.length

    if (!hasContent) {
      resetDraft()
      return
    }

    uni.showModal({
      title: '开始新牌局',
      content: '当前编辑中的内容会清空，已保存到本机的历史牌局不会受影响。',
      success: ({ confirm }) => {
        if (confirm) resetDraft()
      },
    })
  }

onShareAppMessage(() => ({
    imageUrl: friendShareImage(),
    title: '打牌记账不用算半天，输赢结算自动汇总',
    path: '/packages/tools/poker-ledger/poker-ledger',
  }))

onShareTimeline(() => ({
    imageUrl: timelineShareImage(),
    title: '打牌记账工具：记录输赢，自动算谁付谁',
  }))

mountedEffect(() => {
    loadLocalData()
  })

const handleAction1 = (e: any) => (onInput('playerNameInput', e.detail.value))

const handleAction2 = (captured1: any) => (onRemovePlayer(captured1.id))

const handleAction3 = (e: any, captured1: any) => (onPickerChange(captured1, Number(e.detail.value)))

const handleAction4 = (e: any, captured1: any) => (onPickerChange(captured1, Number(e.detail.value)))

const handleAction5 = (e: any) => (onInput('amountInput', e.detail.value))

const handleAction6 = (e: any) => (onInput('noteInput', e.detail.value))

const handleAction7 = (captured1: any) => (onDeleteRecord(captured1.id))

const handleAction8 = (captured1: any) => (onLoadSession(captured1.id))

const handleAction9 = (captured1: any) => (onDeleteSession(captured1.id))
</script>

<style lang="scss" src="./poker-ledger.scss"></style>
