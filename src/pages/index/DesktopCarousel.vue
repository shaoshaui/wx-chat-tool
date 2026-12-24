<template>
  <section class="carousel" aria-label="首页轮播" aria-roledescription="轮播"
    @pointerenter="hovered = true" @pointerleave="hovered = false"
    @focusin="focusInside = true" @focusout="leaveFocus">
    <div v-if="!article" class="carousel-slide carousel-default" :style="{ '--hero-art': `url('${heroHome}')` }">
      <div class="carousel-copy">
        <h1>常用工具，<br>一个首页就够了</h1>
        <p>从图片处理到生活计算，所有工具都在这里。</p>
      </div>
    </div>
    <a v-else class="carousel-slide carousel-article" :href="article.url" target="_blank" rel="noopener noreferrer">
      <img :src="goldApi + article.cover" alt="" width="1080" height="300">
      <div class="carousel-copy">
        <h2>{{ article.title }}</h2>
        <p>{{ article.description }}</p>
      </div>
    </a>
    <div v-if="articles.length" class="carousel-controls" aria-label="切换轮播">
      <component :is="NativeButton" type="button" class="carousel-control" aria-label="上一张" @click="move(-1)">‹</component>
      <component :is="NativeButton" type="button" class="carousel-control" aria-label="下一张" @click="move(1)">›</component>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { goldApi } from '@/utils/analytics'
import { assetUrl } from '@/utils/public-assets'

const heroHome = assetUrl('/static/desktop/hero-home.webp')

interface Article { id: string; title: string; description: string; url: string; cover: string }

const NativeButton = 'button'
const articles = ref<Article[]>([])
const index = ref(0)
const hovered = ref(false)
const focusInside = ref(false)
const hidden = ref(false)
const reducedMotion = ref(false)
const article = computed(() => articles.value[index.value - 1])
const request = new AbortController()
let motion: MediaQueryList | undefined

function move(offset: number) {
  const count = articles.value.length + 1
  index.value = (index.value + offset + count) % count
}

function leaveFocus(event: FocusEvent) {
  focusInside.value = (event.currentTarget as HTMLElement).contains(event.relatedTarget as Node | null)
}

function syncEnvironment() {
  reducedMotion.value = motion?.matches ?? false
  hidden.value = document.hidden
}

watch([index, articles, hovered, focusInside, hidden, reducedMotion], (_, __, cleanup) => {
  if (!articles.value.length || hovered.value || focusInside.value || hidden.value || reducedMotion.value) return
  const timer = window.setTimeout(() => move(1), 6000)
  cleanup(() => window.clearTimeout(timer))
})

onMounted(async () => {
  motion = window.matchMedia('(prefers-reduced-motion: reduce)')
  motion.addEventListener('change', syncEnvironment)
  document.addEventListener('visibilitychange', syncEnvironment)
  syncEnvironment()
  if (!goldApi) return
  try {
    const response = await fetch(`${goldApi}/api/v1/home-carousel`, { signal: request.signal })
    if (!response.ok) return
    const payload = await response.json() as { items?: Article[] }
    if (Array.isArray(payload.items) && !request.signal.aborted) articles.value = payload.items
  } catch {
    // Keep the built-in banner visible if the API is temporarily unavailable.
  }
})

onBeforeUnmount(() => {
  request.abort()
  motion?.removeEventListener('change', syncEnvironment)
  document.removeEventListener('visibilitychange', syncEnvironment)
})
</script>

<style scoped lang="scss">
.carousel { position: relative; align-self: start; width: 100%; min-width: 0; aspect-ratio: 18 / 5; border-radius: 24px; box-shadow: var(--pc-shadow); }
.carousel-slide { display: flex; align-items: center; position: absolute; inset: 0; isolation: isolate; border-radius: inherit; overflow: hidden; box-shadow: inset 0 0 0 1px #fff; }
.carousel-default { background: linear-gradient(115deg, #eaf7ff 8%, #d1eaff 55%, #cbdcff); }
.carousel-default::before { content: ''; position: absolute; z-index: -1; inset: 0 0 0 25%; background: var(--hero-art) center 51%/cover no-repeat; mask-image: linear-gradient(90deg, transparent 4%, #000 58%); }
.carousel-copy {
  display: grid;
  grid-template-rows: auto 22.5px;
  width: 69%;
  min-width: 0;
  padding: 18px clamp(24px, 3vw, 34px) 26px;
}
.carousel-copy h1, .carousel-copy h2 {
  position: relative;
  top: -16px;
  height: 2.32em;
  margin: 0 0 20px;
  font-size: clamp(28px, calc(4vw - 6px), 42px);
  line-height: 1.16;
  letter-spacing: -.052em;
  font-weight: 900;
}
.carousel-copy p { align-self: start; margin: 0; color: #264879; font-size: 15px; line-height: 1.5; }
.carousel-article { color: #fff; background: #21395d; text-decoration: none; }
.carousel-article img { position: absolute; z-index: -2; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.carousel-article::after { content: ''; position: absolute; z-index: -1; inset: 0; background: linear-gradient(90deg, #101c37f2 0%, #101c37db 34%, #101c37a8 56%, #101c3700 100%); }
.carousel-article h2, .carousel-article p { display: -webkit-box; overflow: hidden; -webkit-box-orient: vertical; overflow-wrap: anywhere; }
.carousel-article h2 { -webkit-line-clamp: 2; }
.carousel-article p { color: #f1f5ff; -webkit-line-clamp: 2; }
.carousel-controls { position: absolute; display: flex; gap: 6px; right: 14px; bottom: 12px; }
.carousel-controls .carousel-control { width: 22.4px; height: 22.4px; line-height: 1; border: 1px solid #ffffff80; border-radius: 50%; padding: 0; background: #17234abf; color: white; font-size: 13.6px; }
.carousel-controls .carousel-control:hover { background: #17234a; }
@media (max-width: 1180px) {
  .carousel-copy { width: 81%; }
}
</style>
