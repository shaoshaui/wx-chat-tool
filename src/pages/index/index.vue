<template>
  <!-- #ifdef H5 -->
  <DesktopHome
    v-if="isDesktop"
    v-model:query="homeQuery"
    :tab="tab === 'profile' ? 'profile' : 'home'"
    @select="selectTab"
    @open="desktopOpenTool"
    @profile="desktopProfileAction"
  />
  <!-- #endif -->
  <view v-if="!isDesktop" class="dashboard sky-page" :class="'sky-page--' + tab">
    <scroll-view class="dashboard-scroll" scroll-y :scroll-top="top" :key="tab">
      <view class="dashboard-stage">
      <image class="dashboard-sky" :src="asset(tabArtwork[tab])" mode="scaleToFill" />
      <template v-if="tab === 'home'">
        <view class="home-hero" :style="{ paddingTop: (status || 32) + 'px' }">
          <view class="hero-copy">
            <text class="hero-title">{{ APP_NAME }}</text>
            <text class="hero-subtitle">{{ APP_TAGLINE }}</text>
          </view>
        </view>
        <view class="dashboard-content home-content">
          <view class="search-pill">
            <image :src="asset('glyph-search-ink')" mode="aspectFit" />
            <input v-model="homeQuery" aria-label="搜索工具" placeholder="想用什么工具？搜一下" confirm-type="search" @confirm="search(homeQuery)" />
            <text class="search-submit" @tap="search(homeQuery)">搜索</text>
          </view>
          <scroll-view class="home-strip" scroll-x :show-scrollbar="false">
            <view class="home-queries">
              <view v-for="query in homeQueries" :key="query.title" class="home-query" @tap="search(query.title)">
                <image :src="asset(query.icon)" mode="aspectFit" />
                <text>{{ query.title }}</text>
              </view>
            </view>
          </scroll-view>
          <view v-if="popular.length" class="dashboard-panel">
            <HomeSectionHeading title="热门工具" @more="search()" />
            <ToolList :tools="popular" paired @open="openTool" />
          </view>
          <view v-if="assessmentVisible" class="dashboard-panel"><AssessmentRecommendations @more="selectTab('assessment')" /></view>
          <view v-if="visibleGroups.length" class="dashboard-panel">
            <HomeSectionHeading title="工具分类" @more="selectTab('category')" />
            <view class="home-grid">
              <view v-for="item in visibleGroups" :key="item.id" class="home-tile" @tap="openDistrict(item.id)">
                <image :src="asset(item.art)" mode="aspectFit" /><text>{{ item.name }}</text>
              </view>
            </view>
          </view>
        </view>
      </template>

      <template v-else-if="tab === 'category'">
        <view class="section-hero" :style="{ paddingTop: headingTop + 'px' }">
          <view class="tab-heading">
            <text>工具分类</text>
            <image class="section-search" :style="{ marginRight: searchInset + 'px' }" :src="asset('glyph-search-ink')" mode="aspectFit" aria-label="搜索工具" @tap="search()" />
          </view>
          <ToolRecommendationCarousel><view class="city-banner">
            <text class="banner-title">发现更多实用工具</text><text class="banner-desc">按用途浏览全部工具</text>
          </view></ToolRecommendationCarousel>
        </view>
        <view class="dashboard-content category-content">
          <view v-if="!visibleGroups.length" class="gold-empty">暂无可用工具分类</view>
          <view v-else class="category-grid">
            <view v-for="item in visibleGroups" :key="item.id" class="category-tile" :style="{ background: 'linear-gradient(135deg,#ffffffe8,' + item.color + ')' }" @tap="openDistrict(item.id)">
              <image :src="asset(item.art)" mode="aspectFit" />
              <view><text class="category-name">{{ item.name }}</text><text class="category-count">{{ counts[item.id] }} 项</text></view>
            </view>
          </view>
        </view>
      </template>

      <template v-else-if="tab === 'assessment'">
        <view class="section-hero" :style="{ paddingTop: headingTop + 'px' }">
          <view class="tab-heading">趣味测评</view>
        </view>
        <view class="dashboard-content assessment-content">
          <AssessmentToolList />
        </view>
      </template>

      <template v-else>
        <view class="profile-hero" :style="{ paddingTop: headingTop + 'px' }">
          <view class="tab-heading">我的</view>
          <view class="profile-row">
            <image class="avatar" :src="brandAvatar" mode="aspectFill" />
            <view class="profile-copy">
              <text class="profile-name">{{ profileName }}</text>
              <text v-if="!sessionNickname" class="profile-note">{{ APP_TAGLINE }}</text>
            </view>
            <!-- #ifdef MP-WEIXIN -->
            <button class="profile-account" @tap="profileAction('login')">{{ nicknameAction }}</button>
            <!-- #endif -->
          </view>
        </view>
        <view class="dashboard-content account-content">
          <view class="profile-grid">
            <view v-for="item in shortcuts" :key="item.id" class="profile-shortcut" @tap="profileAction(item.id)">
              <image class="profile-icon" :src="asset(item.icon)" mode="aspectFit" /><text>{{ item.title }}</text>
            </view>
            <!-- #ifdef MP-WEIXIN -->
            <button class="profile-shortcut" open-type="share">
              <image class="profile-icon" :src="asset('glyph-share-violet')" mode="aspectFit" /><text>分享</text>
            </button>
            <!-- #endif -->
            <!-- #ifndef MP-WEIXIN -->
            <button class="profile-shortcut" @tap="profileAction('share')">
              <image class="profile-icon" :src="asset('glyph-share-violet')" mode="aspectFit" /><text>分享</text>
            </button>
            <!-- #endif -->
          </view>
          <view class="gold-card settings">
            <view v-for="item in settings" :key="item.id" class="settings-row">
              <!-- #ifdef MP-WEIXIN -->
              <button v-if="item.id === 'feedback'" class="settings-contact" open-type="contact">
                <image class="setting-icon" :src="asset(item.icon)" mode="aspectFit" />
                <text class="setting-title">{{ item.title }}</text><text>›</text>
              </button>
              <view v-else @tap="profileAction(item.id)">
                <image class="setting-icon" :src="asset(item.icon)" mode="aspectFit" />
                <text class="setting-title">{{ item.title }}</text><text>›</text>
              </view>
              <!-- #endif -->
              <!-- #ifndef MP-WEIXIN -->
              <view @tap="profileAction(item.id)">
                <image class="setting-icon" :src="asset(item.icon)" mode="aspectFit" />
                <text class="setting-title">{{ item.title }}</text><text>›</text>
              </view>
              <!-- #endif -->
            </view>
          </view>
        </view>
      </template>
      </view>
    </scroll-view>

    <view class="tabs">
      <view v-for="item in visibleTabs" :key="item.id" class="tab" :class="{ active: tab === item.id }" @tap="selectTab(item.id)">
        <image class="tab-icon" :src="asset(tab === item.id ? item.active : item.icon)" mode="aspectFit" /><text>{{ item.title }}</text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { onLoad, onShow, onShareAppMessage, onShareTimeline } from '@dcloudio/uni-app'
import ToolList from '@/components/ToolList.vue'
import ToolRecommendationCarousel from '@/components/ToolRecommendationCarousel.vue'
import AssessmentRecommendations from '@/components/AssessmentRecommendations.vue'
import AssessmentToolList from '@/components/AssessmentToolList.vue'
import HomeSectionHeading from '@/components/HomeSectionHeading.vue'
import { APP_NAME, APP_TAGLINE } from '@/utils/brand'
import { districtSections, findTools, groups, toolById, visibleToolById, type GoldTool } from '@/utils/gold-catalog'
import { sectionVisible } from '@/utils/gold-catalog'
import { openAppPage, openTool, openWatermarkHelp } from '@/utils/navigate'
import { sessionNickname } from '@/utils/feature-api'
// #ifdef MP-WEIXIN
import { sessionUserId } from '@/utils/feature-api'
// #endif
// #ifdef MP-WEIXIN
import { ensureSession } from '@/utils/feature-api'
// #endif
import { loadToolConfig, popularIds } from '@/utils/tool-config'
import { shareSpec, shareTimelineSpec } from '@/utils/share'
import { assetUrl } from '@/utils/public-assets'
import { recordHomeVisit } from '@/utils/analytics'
// #ifdef H5
import { onBeforeUnmount, onMounted } from 'vue'
import DesktopHome from './DesktopHome.vue'
// #endif

const tabs = [
  { id: 'home', title: '首页', icon: 'tab-home', active: 'tab-home-active' },
  { id: 'category', title: '分类', icon: 'glyph-category-ink', active: 'glyph-category-blue' },
  { id: 'assessment', title: '测评', icon: 'glyph-auto_awesome-violet', active: 'glyph-auto_awesome-violet' },
  { id: 'profile', title: '我的', icon: 'glyph-person-ink', active: 'tab-profile-active' },
] as const
type Tab = typeof tabs[number]['id']
const shortcuts = [
  { id: 'recent', title: '使用记录', icon: 'glyph-history-blue' }, { id: 'files', title: '我的文件', icon: 'glyph-folder-cyan' },
  { id: 'help', title: '客服中心', icon: 'glyph-support_agent-blue' },
]
const settings = [
  { id: 'assessment-history', title: '测评记录', icon: 'glyph-history-blue' },
  { id: 'guide', title: '新手使用指南', icon: 'glyph-auto_awesome-violet' },
  { id: 'faq', title: '常见问题', icon: 'glyph-help-blue' },
  { id: 'feedback', title: '问题反馈', icon: 'glyph-edit-blue' },
]
const tab = ref<Tab>('home')
const top = ref(0)
const windowInfo = uni.getWindowInfo?.() ?? uni.getSystemInfoSync()
const status = windowInfo.statusBarHeight ?? 0
const menu = typeof wx === 'undefined' ? undefined : wx.getMenuButtonBoundingClientRect?.()
const headingTop = menu?.top ? menu.top - 1 : status + 38
const searchInset = menu?.left ? Math.max(0, windowInfo.windowWidth - menu.left - 10) : 0
const tabArtwork: Record<Tab, string> = { home: 'skyHome', category: 'skyCategory', assessment: 'skyCategory', profile: 'skyProfile' }
const counts = computed(() => Object.fromEntries(groups.map(item => [item.id, districtSections(item.id).reduce((total, section) => total + section.tools.length, 0)])))
const visibleGroups = computed(() => groups.filter(group => counts.value[group.id] > 0))
const assessmentVisible = computed(() => sectionVisible('assessment'))
const visibleTabs = computed(() => tabs.filter(item => item.id !== 'assessment' || assessmentVisible.value))
watch(assessmentVisible, visible => { if (!visible && tab.value === 'assessment') selectTab('home') })
const homeQuery = ref('')
const allHomeQueries = [
  { title: '图片', icon: 'images', section: 'image' },
  { title: '去水印', icon: 'video', section: 'video' },
  { title: '股市', icon: 'finance', section: 'stocks' },
  { title: '计算', icon: 'math' },
  { title: '生活健康', icon: 'health-icon' },
  { title: '房贷', icon: 'home-loan' },
  { title: '星座', icon: 'wheel' },
]
const homeQueries = computed(() => allHomeQueries.filter(item => (!item.section || sectionVisible(item.section)) && findTools(item.title).length))
const getTools = (ids: string[]) => ids.map(visibleToolById).filter((tool): tool is GoldTool => Boolean(tool))
const popular = computed(() => getTools(popularIds.value))
const asset = (name: string) => assetUrl('/static/design/' + name + '.png')
const brandAvatar = assetUrl('/static/design/sky-logo.jpg')
// #ifdef MP-WEIXIN
const nicknameAction = computed(() => {
  if (sessionNickname.value) return '编辑昵称'
  return sessionUserId.value ? '设置昵称' : '微信账号'
})
// #endif
const profileName = computed(() => {
  if (sessionNickname.value) return sessionNickname.value
  // #ifdef MP-WEIXIN
  if (sessionUserId.value) return '微信用户'
  // #endif
  return `${APP_NAME} · 访客`
})

const isDesktop = ref(false)
let restoredDesktopState = false
// #ifdef H5
const desktopMedia = typeof window !== 'undefined' && typeof window.matchMedia === 'function'
  ? window.matchMedia('(min-width: 1024px)')
  : undefined
const syncLayout = () => { isDesktop.value = desktopMedia?.matches ?? false }
syncLayout()
onMounted(() => {
  if (desktopMedia?.addEventListener) desktopMedia.addEventListener('change', syncLayout)
  else desktopMedia?.addListener(syncLayout)
  syncLayout()
})
onBeforeUnmount(() => {
  if (desktopMedia?.removeEventListener) desktopMedia.removeEventListener('change', syncLayout)
  else desktopMedia?.removeListener(syncLayout)
})

// uni-app can remount the index page after browser Back. Keep PC state on
// this history entry without changing the address or leaking into new visits.
const historyKey = 'goldDesktopHome'
const saved = typeof window !== 'undefined' ? window.history.state?.[historyKey] : undefined
if (saved && (saved.tab === 'home' || saved.tab === 'profile' || saved.tab === 'category') && typeof saved.query === 'string') {
  tab.value = saved.tab
  homeQuery.value = saved.query
  restoredDesktopState = true
}
function saveDesktopState() {
  const state = window.history.state
  window.history.replaceState({ ...state, [historyKey]: { tab: tab.value, query: homeQuery.value } }, '')
}
function desktopOpenTool(tool: GoldTool) {
  saveDesktopState()
  openTool(tool)
}
function desktopProfileAction(id: string) {
  saveDesktopState()
  const tool = id === 'guide' ? toolById(id) : undefined
  if (tool) openTool(tool)
  else profileAction(id)
}
// #endif

onShareAppMessage(shareSpec)
onShareTimeline(shareTimelineSpec)
onLoad(query => {
  const initial = query?.tab
  if (!restoredDesktopState && (initial === 'category' || initial === 'assessment' || initial === 'profile')) selectTab(initial)
})
onShow(() => {
  if (tab.value === 'home') recordHomeVisit()
  void loadToolConfig()
})

function selectTab(value: Tab) {
  if (value === 'assessment' && !assessmentVisible.value) return
  tab.value = value
  if (value === 'home') recordHomeVisit()
  // #ifdef MP-WEIXIN
  if (value === 'profile') void ensureSession().catch(() => {})
  // #endif
  top.value = 1
  nextTick(() => { top.value = 0 })
}
function openDistrict(id: string) {
  uni.navigateTo({ url: '/pages/category/index?id=' + id })
}
function search(query = '') {
  const value = query.trim()
  uni.navigateTo({ url: '/pages/search/search' + (value ? '?query=' + encodeURIComponent(value) : '') })
}
function profileAction(id: string) {
  if (id === 'assessment-history') {
    openAppPage('/packages/daily/assessment-history')
    return
  }
  if (id === 'faq') {
    openWatermarkHelp('faq')
    return
  }
  if (id === 'guide') {
    uni.navigateTo({ url: '/packages/tools/guide/guide' })
    return
  }
  uni.navigateTo({ url: '/pages/profile/index?mode=' + id })
}
</script>

<style lang="scss" src="./dashboard.scss"></style>
