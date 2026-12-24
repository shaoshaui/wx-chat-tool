<template>
  <div ref="shell" class="pc-shell">
    <NativeButton type="button" class="pc-skip" @click="main?.focus()">跳到主要内容</NativeButton>
    <header class="pc-topbar">
      <div class="pc-wrap pc-top-inner">
        <NativeButton type="button" class="pc-brand" :aria-label="APP_NAME + '，返回首页'" @click="select('home')">
          <img class="pc-brand-mark" :src="skyLogo" alt="" width="40" height="40">
          <span><strong>{{ APP_NAME }}</strong><small>{{ APP_TAGLINE }}</small></span>
        </NativeButton>
        <nav class="pc-nav" aria-label="主导航">
          <NativeButton type="button" class="pc-nav-item" :aria-current="tab === 'home' ? 'page' : undefined" @click="select('home')">首页</NativeButton>
          <NativeButton type="button" class="pc-nav-item" :aria-current="tab === 'profile' ? 'page' : undefined" @click="select('profile')">我的</NativeButton>
        </nav>
        <NativeButton type="button" class="pc-about-trigger" aria-haspopup="dialog" aria-controls="pc-about-dialog" @click="showAbout">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true">
            <circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>
          </svg>
          关于
        </NativeButton>
      </div>
    </header>

    <main ref="main" class="pc-wrap pc-main" tabindex="-1">
      <template v-if="tab === 'home'">
        <div class="pc-hero-row">
          <DesktopCarousel />

          <aside class="pc-scan-card" aria-labelledby="pc-scan-title">
            <div class="pc-scan-head">
              <span class="pc-scan-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M8 3H4a1 1 0 0 0-1 1v4m13-5h4a1 1 0 0 1 1 1v4m0 8v4a1 1 0 0 1-1 1h-4M3 16v4a1 1 0 0 0 1 1h4M7 12h10"/></svg></span>
              <div><h2 id="pc-scan-title">微信扫码体验</h2><p>用手机微信扫一扫，继续使用工具。</p></div>
            </div>
            <div class="pc-scan-banner">
              <NativeButton type="button" class="pc-code" aria-label="放大小程序码" @click="showScan()">
                <img :src="qrCode" alt="" width="100" height="100">
              </NativeButton>
              <div class="pc-scan-copy">
                <span class="pc-wx-search"><b aria-hidden="true">✱</b> 微信搜一搜</span>
                <NativeButton type="button" class="pc-wx-name" :aria-label="'复制小程序名称：' + miniName" @click="copyName">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/></svg>{{ miniName }}
                </NativeButton>
              </div>
            </div>
            <p class="pc-scan-foot">点击小程序码可放大，点击名称可复制</p>
          </aside>
        </div>

        <section v-if="!trimmedQuery && popularTools.length" class="pc-assessment-panel" aria-labelledby="pc-popular-heading">
          <h2 id="pc-popular-heading" class="pc-popular-heading">热门工具</h2>
          <div class="pc-grid">
            <NativeButton v-for="tool in popularTools" :key="tool.id" type="button" class="pc-tool" @click="emit('open', tool)">
              <img :src="assetUrl(tool.iconImage)" alt="" width="36" height="36" loading="lazy">
              <span class="pc-tool-text"><strong>{{ tool.title }}</strong><small>{{ tool.desc }}</small></span>
              <span class="pc-tool-end" aria-hidden="true">›</span>
            </NativeButton>
          </div>
        </section>

        <section v-if="!trimmedQuery && assessmentVisible" class="pc-assessment-panel" aria-label="测评推荐">
          <AssessmentRecommendations @more="openAssessments" />
        </section>

        <section class="pc-catalog" aria-labelledby="pc-catalog-title">
          <div class="pc-catalog-top">
            <div>
              <p class="pc-eyebrow"><span aria-hidden="true"></span>工具目录</p>
              <h2 id="pc-catalog-title">{{ trimmedQuery ? '搜索结果' : '全部工具' }}</h2>
            </div>
            <NativeForm role="search" class="pc-search" @submit.prevent>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/></svg>
              <NativeInput
                ref="searchInput"
                class="pc-search-input"
                :value="query"
                type="search"
                aria-label="搜索工具"
                placeholder="搜索工具，如：图片压缩、房贷、PDF"
                autocomplete="off"
                @input="updateSearch"
                @compositionend="updateSearch"
              />
              <NativeButton v-if="query" type="button" class="pc-clear" aria-label="清空搜索" @click="clearSearch">×</NativeButton>
              <NativeButton type="submit" class="pc-primary">搜索</NativeButton>
            </NativeForm>
          </div>
          <p class="pc-results" role="status">{{ trimmedQuery ? `「${trimmedQuery}」匹配 ${toolCount} 项工具` : `${visibleGroups.length} 大类 · ${toolCount} 项工具 · 直接点击使用` }}</p>
          <div v-if="!toolCount" class="pc-empty">
            <h3>没有找到相关工具</h3>
            <p>试试更短的词，比如「图片」「PDF」或「房贷」。</p>
            <NativeButton type="button" class="pc-secondary" @click="clearSearch">清空搜索</NativeButton>
          </div>
          <section v-for="group in visibleGroups" :key="group.id" class="pc-district" :style="{ '--pc-tint': group.color }" :aria-labelledby="'pc-group-' + group.id">
            <div class="pc-district-head">
              <span class="pc-district-icon"><img :src="designAsset(group.art)" alt="" width="25" height="25"></span>
              <h3 :id="'pc-group-' + group.id">{{ group.name }}</h3>
              <span class="pc-count">{{ group.count }} 项</span>
            </div>
            <div v-for="section in group.sections" :key="section.id" class="pc-subsection">
              <h4 v-if="group.hasSections && section.name !== group.name">{{ section.name }}</h4>
              <div class="pc-grid">
                <NativeButton v-for="tool in section.tools" :key="tool.id" type="button" class="pc-tool" :data-tool="tool.id" @click="emit('open', tool)">
                  <img :src="assetUrl(tool.iconImage)" alt="" width="36" height="36" loading="lazy" @error="useGroupIcon($event, group.art)">
                  <span class="pc-tool-text"><strong>{{ tool.title }}</strong><small>{{ tool.desc }}</small></span>
                  <span class="pc-tool-end" aria-hidden="true">›</span>
                </NativeButton>
              </div>
            </div>
          </section>
        </section>
      </template>

      <template v-else>
        <section class="pc-profile-hero" :style="{ '--pc-hero-art': `url('${heroProfile}')` }">
          <div class="pc-profile-copy">
            <p class="pc-eyebrow"><span aria-hidden="true"></span>个人中心</p>
            <h1>我的</h1>
            <div class="pc-identity">
              <img :src="skyLogo" alt="" width="56" height="56">
              <div><strong>{{ APP_NAME }} · 访客</strong><small>{{ APP_TAGLINE }}</small></div>
            </div>
          </div>
        </section>
        <section v-for="section in profileSections" :key="section.title" class="pc-profile-section">
          <h2>{{ section.title }}</h2>
          <div class="pc-grid">
            <NativeButton
              v-for="[id, title, description, art] in section.items"
              :key="id"
              type="button"
              class="pc-tool pc-profile-item"
              @click="emit('profile', id)"
            >
              <img :src="designAsset(art)" alt="" width="36" height="36">
              <span class="pc-tool-text"><strong>{{ title }}</strong><small>{{ description }}</small></span>
              <span class="pc-tool-end" aria-hidden="true">›</span>
            </NativeButton>
          </div>
        </section>
      </template>
    </main>
    <footer class="pc-footer">
      <div class="pc-wrap pc-footer-inner">
        <small>Copyright © {{ copyrightYear }}</small>
        <a class="pc-footer-link" href="https://www.rainyun.com/MTMyODkwMw==_" target="_blank" rel="noopener noreferrer">雨云服务器<span aria-hidden="true">↗</span></a>
        <div class="pc-footer-wechat" @pointerenter="onFooterPointer" @pointerleave="onFooterPointer">
          <NativeButton type="button" class="pc-footer-trigger" aria-label="查看微信二维码" aria-controls="pc-footer-wechat-code"
            :aria-expanded="footerCodeOpen" @focus="onFooterFocus" @blur="footerCodeOpen = false" @click="toggleFooterCode">
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M10 2.8c-4.9 0-8.8 3.2-8.8 7.2 0 2 1 3.8 2.8 5.2l-.8 2.6 3.1-1.6c.8.3 1.7.5 2.6.6a6.1 6.1 0 0 1-.4-2.1c0-3.8 3.6-6.7 8-6.7.7 0 1.3.1 2 .2-1-3.2-4.4-5.4-8.5-5.4ZM7 9.3A1.05 1.05 0 1 1 7 7.2a1.05 1.05 0 0 1 0 2.1Zm5.4 0a1.05 1.05 0 1 1 0-2.1 1.05 1.05 0 0 1 0 2.1Z"/>
              <path d="M16.5 9.1C12.8 9.1 9.7 11.6 9.7 14.7s3.1 5.6 6.8 5.6c.8 0 1.6-.1 2.4-.4l2.4 1.2-.6-2c1.6-1 2.6-2.6 2.6-4.4 0-3.1-3-5.6-6.8-5.6Zm-2.1 4.7a.87.87 0 1 1 0-1.74.87.87 0 0 1 0 1.74Zm4.2 0a.87.87 0 1 1 0-1.74.87.87 0 0 1 0 1.74Z"/>
            </svg>
          </NativeButton>
          <div id="pc-footer-wechat-code" class="pc-footer-flyout" :hidden="!footerCodeOpen">
            <div class="pc-footer-code"><img :src="footerQr" alt="微信扫码添加好友：无锡五百万" width="888" height="1131"></div>
          </div>
        </div>
      </div>
    </footer>

    <dialog ref="scanDialog" class="pc-dialog" aria-labelledby="pc-dialog-title" @close="closeScan">
      <div class="pc-dialog-inner">
        <NativeButton type="button" class="pc-dialog-close" aria-label="关闭弹窗" autofocus @click="scanDialog?.close()">×</NativeButton>
        <p class="pc-eyebrow">微信小程序</p>
        <h2 id="pc-dialog-title">{{ miniName }}</h2>
        <p class="pc-dialog-copy">用手机微信扫一扫，或在微信搜一搜中输入「{{ miniName }}」。</p>
        <img :src="qrCode" :alt="miniName + '小程序码'" width="240" height="240" class="pc-dialog-code">
        <NativeButton type="button" class="pc-primary" @click="copyName">复制小程序名称</NativeButton>
        <div v-if="manualCopy" class="pc-manual-copy">
          <label for="pc-manual-name">可手动选中并复制名称</label>
          <NativeInput id="pc-manual-name" ref="copyInput" :value="miniName" readonly>
          </NativeInput>
        </div>
        <p class="pc-copy-status" role="status">{{ copyStatus }}</p>
      </div>
    </dialog>
    <dialog id="pc-about-dialog" ref="aboutDialog" class="pc-dialog pc-about-dialog" aria-labelledby="pc-about-title" @click.self="aboutDialog?.close()">
      <header class="pc-about-head">
        <h2 id="pc-about-title">关于</h2>
        <NativeButton type="button" class="pc-dialog-close" aria-label="关闭关于弹窗" autofocus @click="aboutDialog?.close()">×</NativeButton>
      </header>
      <div class="pc-about-body">
        <div class="pc-about-copy">
          <p><strong>👋 欢迎来到{{ APP_NAME }}！</strong></p>
          <p>📦 一个集合生活、办公、图片、视频、文档和金融计算等多种实用功能的在线工具平台。</p>
          <p>✨ 去水印、证件照制作、图片压缩、PDF 转 Word、长图拼接、二维码生成……</p>
          <p>💰 房贷计算、工资计算、股市辅助工具，生活中常用的计算和查询功能也一应俱全。</p>
          <p>🎯 无需安装多个软件，打开网站或小程序，就能快速找到需要的工具。</p>
          <p>🚀 持续更新，不断解锁更多实用功能。</p>
          <p>❤️ 让每一个小工具，都能解决一个小问题。</p>
        </div>
        <div class="pc-about-qr-groups">
          <section aria-labelledby="pc-about-support-title">
            <h3 id="pc-about-support-title">支持{{ APP_NAME }}</h3>
            <div class="pc-about-codes">
              <img :src="aboutWechatPay" alt="微信支付支持二维码" width="828" height="1124">
              <img :src="aboutAlipay" alt="支付宝支持二维码" width="1708" height="2560">
            </div>
          </section>
          <section aria-labelledby="pc-about-official-title">
            <h3 id="pc-about-official-title">关注微信公众号</h3>
            <img class="pc-about-official" :src="aboutWechatOfficial" alt="微信扫一扫关注公众号" width="1024" height="965">
          </section>
        </div>
      </div>
    </dialog>
    <p class="pc-toast" role="status">{{ toast }}</p>
  </div>
</template>

<script setup lang="ts">
import AssessmentRecommendations from '@/components/AssessmentRecommendations.vue'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { APP_NAME, APP_TAGLINE } from '@/utils/brand'
import { districtSections, groups, visibleToolById, type GoldTool } from '@/utils/gold-catalog'
import { popularIds } from '@/utils/tool-config'
import { sectionVisible } from '@/utils/gold-catalog'
import { assetUrl } from '@/utils/public-assets'
import DesktopCarousel from './DesktopCarousel.vue'

const heroProfile = assetUrl('/static/desktop/hero-profile.webp')
const qrCode = assetUrl('/static/desktop/mini-program.png')
const footerQr = assetUrl('/static/desktop/footer-wechat-qr.jpg')
const aboutWechatPay = assetUrl('/static/desktop/about-wechat-pay.jpg')
const aboutAlipay = assetUrl('/static/desktop/about-alipay.jpg')
const aboutWechatOfficial = assetUrl('/static/desktop/about-wechat-official.jpg')
const skyLogo = assetUrl('/static/design/sky-logo.jpg')

// Keep native H5 controls (the uni button/input abstractions are for the mobile layout).
const NativeButton = 'button'
const NativeInput = 'input'
const NativeForm = 'form'
type Tab = 'home' | 'profile'
const props = defineProps<{ tab: Tab; query: string }>()
const emit = defineEmits<{
  select: [tab: Tab]
  open: [tool: GoldTool]
  profile: [id: string]
  'update:query': [query: string]
}>()
const miniName = APP_NAME
const profileSections = [
  { title: '我的工具', items: [
    ['recent', '使用记录', '查看本机最近打开的工具', 'glyph-history-blue'],
    ['files', '我的文件', '查看在工具中保存的文件', 'glyph-folder-cyan'],
    ['assessment-history', '测评记录', '查看已完成的测评结果', 'glyph-history-blue'],
    ['share', '分享', '分享或复制文案和网页链接', 'glyph-share-violet'],
  ] },
  { title: '帮助与反馈', items: [
    ['help', '客服中心', '获取使用帮助', 'glyph-support_agent-blue'],
    ['guide', '新手使用指南', '了解如何找到和使用工具', 'glyph-auto_awesome-violet'],
    ['faq', '常见问题', '查看常见使用问题', 'glyph-help-blue'],
    ['feedback', '问题反馈', '反馈使用中遇到的问题', 'glyph-edit-blue'],
  ] },
] as const
const catalog = computed(() => groups.map(group => ({ ...group, sections: districtSections(group.id) })))
const assessmentVisible = computed(() => sectionVisible('assessment'))
const popularTools = computed(() => popularIds.value.map(visibleToolById).filter((tool): tool is GoldTool => !!tool))
const trimmedQuery = computed(() => props.query.trim())
const visibleGroups = computed(() => {
  const words = trimmedQuery.value.toLowerCase().split(/\s+/).filter(Boolean)
  return catalog.value.flatMap(group => {
    const sections = group.sections.map(section => ({
      ...section,
      tools: section.tools.filter(tool => {
        const searchText = [tool.title, tool.desc, section.name, group.name, ...tool.keywords].join(' ').toLowerCase()
        return words.every(word => searchText.includes(word))
      }),
    })).filter(section => section.tools.length)
    if (!sections.length) return []
    return [{ ...group, sections, count: sections.reduce((total, section) => total + section.tools.length, 0), hasSections: group.sections.length > 1 }]
  })
})
const toolCount = computed(() => visibleGroups.value.reduce((total, group) => total + group.count, 0))
const shell = ref<HTMLElement>()
const main = ref<HTMLElement>()
const searchInput = ref<HTMLInputElement>()
const scanDialog = ref<HTMLDialogElement>()
const aboutDialog = ref<HTMLDialogElement>()
const copyInput = ref<HTMLInputElement>()
const manualCopy = ref(false)
const copyStatus = ref('')
const toast = ref('')
const footerCodeOpen = ref(false)
const copyrightYear = new Date().getFullYear()
let toastTimer: ReturnType<typeof setTimeout> | undefined

const designAsset = (name: string) => assetUrl(`/static/design/${name}.png`)
function useGroupIcon(event: Event, art: string) {
  const image = event.currentTarget as HTMLImageElement
  const fallback = designAsset(art)
  if (image.getAttribute('src') !== fallback) image.src = fallback
}
function updateSearch(event: Event) {
  if ((event as InputEvent).isComposing) return
  emit('update:query', (event.currentTarget as HTMLInputElement).value)
}
function clearSearch() {
  emit('update:query', '')
  searchInput.value?.focus()
}
function select(tab: Tab) {
  emit('select', tab)
  if (shell.value) shell.value.scrollTop = 0
}
function openAssessments() {
  uni.navigateTo({ url: '/packages/daily/assessment-list' })
}
watch(() => props.tab, () => {
  footerCodeOpen.value = false
  aboutDialog.value?.close()
  if (shell.value) shell.value.scrollTop = 0
})

function onFooterPointer(event: Event) {
  if ((event as PointerEvent).pointerType !== 'mouse') return
  const trigger = (event.currentTarget as HTMLElement).querySelector('.pc-footer-trigger')
  if (event.type === 'pointerenter') footerCodeOpen.value = true
  else if (!trigger?.matches(':focus-visible')) footerCodeOpen.value = false
}
function onFooterFocus(event: Event) {
  if ((event.currentTarget as HTMLElement).matches(':focus-visible')) footerCodeOpen.value = true
}
function toggleFooterCode(event: MouseEvent) {
  footerCodeOpen.value = (event as PointerEvent).pointerType === 'mouse' || !footerCodeOpen.value
}
function dismissFooterCode(event: KeyboardEvent) {
  if (event.key === 'Escape') footerCodeOpen.value = false
}
onMounted(() => document.addEventListener('keydown', dismissFooterCode))

function showAbout() {
  footerCodeOpen.value = false
  if (aboutDialog.value && !aboutDialog.value.open) aboutDialog.value.showModal()
}
function showScan() {
  if (scanDialog.value && !scanDialog.value.open) scanDialog.value.showModal()
}
function closeScan() {
  manualCopy.value = false
  copyStatus.value = ''
}
async function copyName() {
  try {
    await navigator.clipboard.writeText(miniName)
    if (scanDialog.value?.open) {
      copyStatus.value = '已复制小程序名称。'
    } else if (shell.value) {
      toast.value = '已复制小程序名称'
      clearTimeout(toastTimer)
      toastTimer = setTimeout(() => { toast.value = '' }, 2200)
    }
  } catch {
    if (!scanDialog.value) return
    showScan()
    manualCopy.value = true
    await nextTick()
    copyInput.value?.focus()
    copyInput.value?.select()
  }
}
onBeforeUnmount(() => {
  document.removeEventListener('keydown', dismissFooterCode)
  clearTimeout(toastTimer)
  scanDialog.value?.close()
  aboutDialog.value?.close()
})
</script>

<style scoped lang="scss" src="./desktop.scss"></style>
<style scoped>
.pc-assessment-panel { padding: 17px; margin: 0 0 16px; border: 1px solid #e1e9fc; border-radius: 19px; background: #fff; }
.pc-popular-heading { margin:0 0 12px; font-size:17px; }
</style>
