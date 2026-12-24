<template>
  <view class="shell sky-page sky-page--planet">
    <NavigationBar :title="editing ? '编辑奖池' : '我的奖池'" scene="planet" />
    <scroll-view class="page-scroll" scroll-y>
      <view class="lottery-page pools-page">
        <view v-if="!editing" class="gold-card pool-card">
          <view class="pool-heading">
            <text class="pool-title">我的奖池</text>
            <button class="lottery-button" :disabled="saving" @tap="returnToLottery">返回抽奖</button>
          </view>
          <view v-if="error" class="pool-notice" role="status">{{ error }}</view>
          <text v-if="loading" class="gold-muted" role="status">正在读取奖池…</text>
          <template v-else>
            <view class="lottery-form">
              <input v-model="newName" maxlength="20" placeholder="输入新奖池名称" @confirm="create(false)" />
              <button class="lottery-button lottery-primary" :disabled="saving" @tap="create(false)">新建奖池</button>
            </view>
            <view v-if="pools.length" class="pool-list">
              <button v-for="item in pools" :key="item.pool_id" class="pool-entry" :disabled="saving" @tap="edit(item)">
                <view><text class="lottery-title">{{ item.name }}</text>
                  <text class="gold-muted">{{ item.items.length }} 项 · {{ modeLabel(item) }}</text></view><text aria-hidden="true">›</text>
              </button>
            </view>
            <view v-else-if="loaded" class="pool-empty">
              <image src="/static/design/glyph-folder-cyan.png" mode="aspectFit" />
              <text class="lottery-title">还没有奖池</text><text class="gold-muted">新建后添加奖项，就可以在抽奖时使用。</text>
            </view>
            <view class="pool-heading pool-template">
              <text>内置奖池 · {{ samplePool.name }}</text>
              <button class="lottery-button" :disabled="saving" @tap="create(true)">复制模板</button>
            </view>
            <button v-if="legacy.length" class="lottery-button pool-standalone" :disabled="saving" @tap="importLegacy">导入 {{ legacy.length }} 个本机奖池</button>
            <button v-if="!loaded && error" class="lottery-button pool-standalone" @tap="load">重试</button>
          </template>
        </view>
        <view v-else class="gold-card pool-card editor">
          <view class="pool-heading">
            <text class="pool-title">编辑奖池</text>
            <button class="lottery-button" :disabled="saving" @tap="leaveEditor">返回列表</button>
          </view>
          <view v-if="error" class="pool-notice" role="status">{{ error }}</view>
          <input v-model="draftName" maxlength="20" placeholder="奖池名称" aria-label="奖池名称" />
          <view class="prize-row prize-head"><text>奖项</text><text>权重</text><text>概率</text><text>操作</text></view>
          <view v-for="(prize, index) in draftItems" :key="prize.id" class="prize-row">
            <input v-model="prize.label" maxlength="18" :aria-label="'奖项 ' + (index + 1)" />
            <input v-model="prize.weight" type="number" maxlength="3" :aria-label="prize.label + '权重'" />
            <text class="prize-chance">{{ chance(index) }}</text>
            <button class="lottery-button lottery-danger prize-remove" :aria-label="'删除' + prize.label" @tap="draftItems.splice(index, 1)">删除</button>
          </view>
          <view class="lottery-form"><input v-model="newPrize" maxlength="18" placeholder="输入奖项名称" @confirm="addPrize" />
            <button class="lottery-button" @tap="addPrize">添加奖项</button></view>
          <text class="lottery-hint">转盘支持 2–20 项，九宫格支持 2–9 项。权重为 1–100 的整数。</text>
          <view class="editor-actions">
            <button class="lottery-button lottery-primary" :disabled="saving" @tap="save()">保存奖池</button>
            <button class="lottery-button" :disabled="saving || draftItems.length < 2" @tap="save('wheel')">用于转盘</button>
            <button class="lottery-button" :disabled="saving || draftItems.length < 2 || draftItems.length > 9" @tap="save('grid')">用于九宫格</button>
            <button class="lottery-button lottery-danger" :disabled="saving" @tap="removePool">删除奖池</button>
          </view>
          <button v-if="conflict" class="lottery-button pool-standalone" :disabled="saving" @tap="refreshEditor">载入最新版</button>
        </view>
      </view>
    </scroll-view>
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import NavigationBar from '@/components/NavigationBar/index.vue'
import { accountFeature, ensureSession, FeatureError, submissionId } from '@/utils/feature-api'
import { poolKey, readPools, samplePool } from './lottery.logic'
import { fetchPools, poolPath, setPool, type LotteryMode, type SavedPool } from './prize-api'

const pools = ref<SavedPool[]>([])
const editing = ref<SavedPool>()
const draftName = ref('')
const draftItems = ref<{ id: string; label: string; weight: string }[]>([])
const newName = ref('')
const newPrize = ref('')
const loaded = ref(false)
const loading = ref(true)
const saving = ref(false)
const error = ref('')
const conflict = ref(false)
const uid = ref('')
const sourceMode = ref<LotteryMode>('wheel')
const selected = ref('')
const imported = ref<string[]>([])
const legacy = computed(() => readPools(uni.getStorageSync(poolKey)).filter(item => !imported.value.includes(item.id)))
let createDraft: { name: string; submission_id: string } | undefined

onLoad(query => {
  sourceMode.value = query?.mode === 'grid' ? 'grid' : 'wheel'
  selected.value = query?.selected ?? ''
  void load()
})

async function load() {
  error.value = ''
  loading.value = true
  try {
    uid.value = (await ensureSession()).user_id
    imported.value = uni.getStorageSync(poolKey + ':imported:' + uid.value) || []
    pools.value = (await fetchPools()).items
    loaded.value = true
    if (selected.value) {
      const initial = pools.value.find(pool => pool.pool_id === selected.value)
      if (initial) edit(initial)
      selected.value = ''
    }
  } catch (reason) { error.value = (reason as Error).message }
  finally { loading.value = false }
}

function modeLabel(pool: SavedPool) {
  return pool.supported_modes.length > 1 ? '转盘与九宫格' : pool.supported_modes.length ? '转盘' : '待添加奖项'
}
function edit(pool: SavedPool) {
  editing.value = pool
  draftName.value = pool.name
  draftItems.value = pool.items.map(item => ({ ...item, weight: String(item.weight) }))
  error.value = newPrize.value = ''
  conflict.value = false
}
function leaveEditor() { editing.value = undefined; error.value = '' }
function returnToLottery() {
  const pages = getCurrentPages()
  if (pages[pages.length - 2]?.route === 'packages/daily/lottery') {
    uni.navigateBack()
    return
  }
  uni.redirectTo({ url: '/packages/daily/lottery?mode=' + (sourceMode.value === 'grid' ? 'grid-lottery' : 'wheel') })
}
function chance(index: number) {
  const total = draftItems.value.reduce((sum, item) => sum + (Number(item.weight) || 0), 0)
  return total ? Number((100 * Number(draftItems.value[index].weight) / total).toFixed(1)) + '%' : '—'
}

async function create(copy: boolean) {
  if (saving.value) return
  let name = newName.value.trim()
  if (copy) {
    name = samplePool.name + ' · 我的'
    let suffix = 2
    while (pools.value.some(item => item.name === name)) name = samplePool.name + ' · 我的 ' + suffix++
  }
  if (!name) { error.value = '请输入奖池名称'; return }
  if (createDraft?.name !== name) createDraft = { name, submission_id: submissionId() }
  saving.value = true
  error.value = ''
  try {
    const pool = await accountFeature<SavedPool>(poolPath, 'POST', { ...createDraft, template_id: copy ? 'sample' : null })
    pools.value = [pool, ...pools.value.filter(item => item.pool_id !== pool.pool_id)]
    createDraft = undefined
    newName.value = ''
    edit(pool)
  } catch (reason) { error.value = (reason as Error).message }
  finally { saving.value = false }
}
function addPrize() {
  const label = newPrize.value.trim()
  if (!label || draftItems.value.length >= 20) return
  if (draftItems.value.some(item => item.label === label)) { error.value = '奖项名称不能重复'; return }
  draftItems.value.push({ id: submissionId(), label, weight: '1' })
  newPrize.value = error.value = ''
}
async function save(mode?: LotteryMode) {
  const pool = editing.value
  if (!pool || saving.value) return
  const items = draftItems.value.map(item => ({ label: item.label.trim(), weight: Number(item.weight) }))
  if (!draftName.value.trim() || items.some(item => !item.label || !Number.isInteger(item.weight) || item.weight < 1 || item.weight > 100)) {
    error.value = '请填写奖池名称、奖项名称和 1–100 的整数权重'
    return
  }
  saving.value = true
  error.value = ''
  try {
    const saved = await accountFeature<SavedPool>(poolPath + '/' + pool.pool_id, 'PUT', { version: pool.version, name: draftName.value, items })
    pools.value = pools.value.map(item => item.pool_id === saved.pool_id ? saved : item)
    edit(saved)
    if (mode) {
      await setPool(mode, saved.pool_id)
      if (mode === sourceMode.value && getCurrentPages().length > 1) uni.navigateBack()
      else uni.redirectTo({ url: '/packages/daily/lottery?mode=' + (mode === 'grid' ? 'grid-lottery' : 'wheel') })
    } else uni.showToast({ title: '奖池已保存', icon: 'success' })
  } catch (reason) {
    conflict.value = reason instanceof FeatureError && reason.status === 409
    error.value = (reason as Error).message
  } finally { saving.value = false }
}

async function refreshEditor() {
  if (!editing.value) return
  try { edit(await accountFeature<SavedPool>(poolPath + '/' + editing.value.pool_id)) }
  catch (reason) { error.value = (reason as Error).message }
}

async function removePool() {
  const pool = editing.value
  if (!pool || saving.value) return
  if (!(await uni.showModal({ title: '删除奖池', content: '删除「' + pool.name + '」及其奖项？' })).confirm) return
  saving.value = true
  try {
    await accountFeature(poolPath + '/' + pool.pool_id, 'DELETE', undefined, { 'If-Match': String(pool.version) })
    pools.value = pools.value.filter(item => item.pool_id !== pool.pool_id)
    leaveEditor()
  } catch (reason) {
    conflict.value = reason instanceof FeatureError && reason.status === 409
    error.value = (reason as Error).message
  } finally { saving.value = false }
}

async function importLegacy() {
  if (saving.value) return
  if (!(await uni.showModal({ title: '导入本机奖池', content: '将此设备的自定义奖池复制到当前账号？' })).confirm) return
  saving.value = true
  error.value = ''
  try {
    for (const item of legacy.value) {
      const id = ('legacy-' + item.id).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64)
      const pool = await accountFeature<SavedPool>(poolPath, 'POST', { submission_id: id, name: item.name, items: item.items })
      pools.value = [pool, ...pools.value.filter(value => value.pool_id !== pool.pool_id)]
      imported.value = [...imported.value, item.id]
      uni.setStorageSync(poolKey + ':imported:' + uid.value, imported.value)
    }
    uni.showToast({ title: '已导入奖池', icon: 'success' })
  } catch (reason) { error.value = (reason as Error).message }
  finally { saving.value = false }
}
</script>

<style scoped lang="scss" src="./lottery.scss"></style>
<style scoped>
.pools-page { max-width:650px; --lottery-action-width:94px; }
.pools-page .pool-card { display:grid; gap:12px; padding:14px; }
.pool-title { font-size:20px; font-weight:800; line-height:1.35; }
.pool-heading .lottery-button { flex:none; min-height:40px; }
.pool-list { display:grid; gap:8px; }
.pool-empty { display:grid; justify-items:center; text-align:center; gap:8px; padding:14px 10px; }
.pool-empty image { width:50px; height:50px; }
.pool-entry { display:flex; justify-content:space-between; align-items:center; gap:10px; width:100%; min-width:0; padding:10px 14px; border:0; border-radius:16px; background:#edf2ff; line-height:1.45; text-align:left; color:#273d73; }
.pool-entry text { display:block; }
.pool-entry::after { border:0; }
.pool-template { padding-top:12px; border-top:1px solid #e4ebfc; color:#435b8c; font-size:13px; }
.pool-notice { color:#a93956; font-size:13px; line-height:1.5; }
.editor .lottery-form,.editor .lottery-hint { margin-top:0; }
.editor .prize-row { grid-template-columns:minmax(0,1fr) 38px 52px 46px; gap:8px; padding:0; border:0; }
.prize-chance,.prize-remove,.editor-actions .lottery-button { white-space:nowrap; }
.prize-chance { font-variant-numeric:tabular-nums; }
.pool-standalone { justify-self:start; min-width:112px; }
@media (min-width:480px) {
  .editor-actions { grid-template-columns:repeat(4,minmax(0,1fr)); }
}
</style>
