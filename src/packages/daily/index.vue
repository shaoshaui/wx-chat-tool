<template>
  <view class="shell">
    <NavigationBar :title="tool?.title ?? '日常工具'" />
    <scroll-view class="page-scroll" scroll-y>
      <view class="daily-page">
        <view class="daily-head"><image :src="tool?.iconImage" mode="aspectFit" /><view><text class="daily-title">{{ tool?.title }}</text><text class="gold-muted">{{ tool?.desc }}</text></view></view>
        <template v-if="finance">
          <view class="gold-card">
            <template v-if="mode === 'fund'">
              <view v-for="field in fundFields" :key="field.id" class="gold-field"><text>{{ field.label }}</text><input v-model="values[field.id]" type="digit" :placeholder="field.placeholder" /><text class="gold-muted">{{ field.unit }}</text></view>
            </template>
            <template v-else>
              <view v-for="field in taxFields" :key="field.id" class="gold-field"><text>{{ field.label }}</text><input v-model="values[field.id]" type="digit" :placeholder="field.placeholder" /><text class="gold-muted">{{ field.unit }}</text></view>
              <view v-if="mode === 'bonus'" class="gold-field"><text>全年一次性奖金</text><input v-model="values.bonus" type="digit" placeholder="请输入奖金" /><text class="gold-muted">元</text></view>
            </template>
          </view>
          <button class="gold-primary" @tap="calculate">开始计算</button>
          <view v-if="rows.length" class="gold-card">
            <view v-for="row in rows" :key="row.title" class="gold-field metric"><text>{{ row.title }}</text><text>{{ money(row.amount) }} 元</text></view>
            <text class="gold-muted">{{ mode === 'fund' ? '按填写基数测算，实际基数上下限以当地规定为准。' : '居民个人按年度估算，年度基本减除费用 60,000 元。' }}</text>
          </view>
        </template>
        <view v-else-if="mode === 'calendar'" class="gold-card">
          <picker mode="date" :value="selectedDate" start="1901-01-01" end="2099-12-31" @change="changeDate">
            <view class="gold-field metric"><text>公历日期</text><text>{{ selectedDate }} ›</text></view>
          </picker>
          <view class="daily-highlight"><text>{{ calendar.lunar }}</text><text class="gold-muted">{{ calendar.week }} · {{ calendar.zodiac }}年</text></view>
          <view v-for="item in calendar.events" :key="item" class="gold-tag">{{ item }}</view>
          <view class="controls"><text class="gold-tag" @tap="shiftDate(-1)">前一天</text><text class="gold-tag" @tap="goToday">今天</text><text class="gold-tag" @tap="shiftDate(1)">后一天</text></view>
        </view>
        <template v-else-if="mode === 'timer'">
          <view class="gold-card">
            <view class="gold-field"><text>分钟</text><input v-model="minutes" type="number" :disabled="secondsLeft > 0" /></view>
            <view class="gold-field"><text>秒钟</text><input v-model="seconds" type="number" :disabled="secondsLeft > 0" /></view>
            <text class="timer-time">{{ clockText }}</text>
          </view>
          <view class="controls"><button class="gold-primary" @tap="toggleTimer">{{ running ? '暂停' : secondsLeft > 0 ? '继续' : '开始倒计时' }}</button><button class="gold-secondary" @tap="resetTimer">重置</button></view>
        </template>
        <view v-if="error" class="gold-card daily-error">{{ error }}</view>
      </view>
    </scroll-view>
  </view>
</template>
<script setup lang="ts">
import { computed, onBeforeUnmount, reactive, ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { Solar } from 'lunar-typescript'
import NavigationBar from '@/components/NavigationBar/index.vue'
import { toolById } from '@/utils/gold-catalog'
import { annualTax, bonusTax, taxableIncome } from './calculations'

const mode = ref('')
const tool = computed(() => toolById(mode.value))
const finance = computed(() => ['fund', 'tax', 'bonus'].includes(mode.value))
const values = reactive<Record<string, string>>({ employee: '7', employer: '7' })
const rows = ref<{ title: string; amount: number }[]>([])
const error = ref('')
const fundFields = [
  { id: 'base', label: '月缴存基数', unit: '元', placeholder: '请输入基数' },
  { id: 'employee', label: '个人比例', unit: '%', placeholder: '5–12' },
  { id: 'employer', label: '单位比例', unit: '%', placeholder: '5–12' },
]
const taxFields = [
  { id: 'income', label: '全年综合收入', unit: '元', placeholder: '请输入全年收入' },
  { id: 'deduct', label: '全年其他扣除', unit: '元', placeholder: '社保、专项附加等' },
]
onLoad(query => {
  if (query?.mode === 'wheel') {
    uni.redirectTo({ url: '/packages/daily/lottery?mode=wheel' })
    return
  }
  mode.value = query?.mode ?? ''
})
function money(value: number) { return value.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) }
function calculate() {
  error.value = ''
  rows.value = []
  const number = (id: string) => Number(values[id] || 0)
  if (Object.keys(values).some(key => !Number.isFinite(number(key)) || number(key) < 0)) { error.value = '请输入有效的非负数'; return }
  if (mode.value === 'fund') {
    const base = number('base'), employee = number('employee'), employer = number('employer')
    if (!base || employee < 5 || employee > 12 || employer < 5 || employer > 12) { error.value = '请填写缴存基数和 5%–12% 的比例'; return }
    const own = Math.round(base * employee / 100)
    const company = Math.round(base * employer / 100)
    rows.value = [{ title: '个人月缴存', amount: own }, { title: '单位月缴存', amount: company }, { title: '月缴存合计', amount: own + company }]
  } else if (mode.value === 'bonus') {
    const incomeAfterDeductions = number('income') - 60000 - number('deduct')
    const bonus = number('bonus')
    if (!bonus) { error.value = '请输入全年一次性奖金'; return }
    const { separate, combined } = bonusTax(bonus, incomeAfterDeductions)
    rows.value = [{ title: '奖金单独计税', amount: separate }, { title: '并入年度新增税额', amount: combined }, { title: '较低的奖金税额', amount: Math.min(separate, combined) }]
  } else {
    const taxable = taxableIncome(number('income'), number('deduct'))
    rows.value = [{ title: '应纳税所得额', amount: taxable }, { title: '年度应纳个税', amount: annualTax(taxable) }]
  }
}

const today = () => Solar.fromDate(new Date()).toYmd()
const selectedDate = ref(today())
const currentSolar = () => {
  const [year, month, day] = selectedDate.value.split('-').map(Number)
  return Solar.fromYmd(year, month, day)
}
const calendar = computed(() => {
  const solar = currentSolar()
  const lunar = solar.getLunar()
  const events = [...solar.getFestivals(), ...lunar.getFestivals(), lunar.getJieQi()].filter(Boolean)
  return { lunar: lunar.getMonthInChinese() + '月' + lunar.getDayInChinese(), week: '星期' + solar.getWeekInChinese(), zodiac: lunar.getYearShengXiao(), events: [...new Set(events)] }
})
function changeDate(event: { detail: { value: string | number } }) { selectedDate.value = String(event.detail.value) }
function goToday() { selectedDate.value = today() }
function shiftDate(days: number) {
  const next = currentSolar().next(days)
  if (next.getYear() >= 1901 && next.getYear() <= 2099) selectedDate.value = next.toYmd()
}

const minutes = ref('5'), seconds = ref('0')
const secondsLeft = ref(0), running = ref(false)
let deadline = 0
let interval: ReturnType<typeof setInterval> | undefined
const clockText = computed(() => [Math.floor(secondsLeft.value / 60), secondsLeft.value % 60].map(part => String(part).padStart(2, '0')).join(':'))
function pause() {
  if (interval) clearInterval(interval)
  interval = undefined
  running.value = false
}
function tick() {
  secondsLeft.value = Math.max(0, Math.ceil((deadline - Date.now()) / 1000))
  if (!secondsLeft.value) {
    pause()
    uni.vibrateShort()
    uni.showToast({ title: '倒计时结束', icon: 'none' })
  }
}
function toggleTimer() {
  if (running.value) { pause(); return }
  const total = secondsLeft.value || Math.floor(Number(minutes.value) * 60 + Number(seconds.value))
  if (!(total >= 1 && total <= 59999)) { error.value = '请输入 1 秒至 999 分钟的时长'; return }
  error.value = ''
  deadline = Date.now() + total * 1000
  secondsLeft.value = total
  running.value = true
  interval = setInterval(tick, 200)
}
function resetTimer() { pause(); secondsLeft.value = 0; error.value = '' }
onBeforeUnmount(pause)
</script>
<style scoped>
.daily-page { padding:14px; display:flex; flex-direction:column; gap:12px; }
.daily-head { background:linear-gradient(120deg,#cff2ff,#dcdfff); padding:16px; border-radius:18px; display:flex; align-items:center; gap:12px; }
.daily-head image { width:46px;height:46px; }
.daily-title { display:block;font-size:20px;font-weight:850;color:#18226b; }
.daily-highlight { display:flex; flex-direction:column; align-items:center; gap:5px; padding:15px; font-size:24px; font-weight:800; color:#1a50b4; }
.metric { justify-content:space-between; }
.controls { display:flex; flex-wrap:wrap; gap:8px; margin-top:8px; }
.controls button { margin:0; flex:1; }
.gold-secondary { min-height:44px; border-radius:99px; background:#eaf2ff; color:#286bdc; }
.timer-time { display:block;text-align:center;font-size:57px;font-weight:850;color:#225bcc;padding:17px; }
.daily-error { color:#a52e47; }
</style>
