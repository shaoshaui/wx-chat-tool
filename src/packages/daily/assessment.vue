<template>
  <view class="shell sky-page sky-page--planet">
    <NavigationBar :title="quiz.title" scene="planet" />
    <scroll-view class="page-scroll" scroll-y>
      <view class="assessment-page">
        <view v-if="stage === 'intro'" class="gold-card quiz-intro">
          <image :src="assessmentIcon(quiz.icon)" class="quiz-icon" mode="aspectFit" />
          <text class="quiz-title">{{ quiz.title }}</text>
          <text class="quiz-muted">{{ quiz.desc }}</text>
          <text class="quiz-muted">{{ quiz.questions.length }} 道单选题，按第一反应作答。</text>
          <button class="gold-primary quiz-primary" @tap="restart">开始测评</button>
        </view>
        <view v-else-if="stage === 'quiz'" class="gold-card">
          <view class="quiz-caption"><text>{{ quiz.title }}</text><text>第 {{ index + 1 }} / {{ quiz.questions.length }} 题</text></view>
          <view class="quiz-meter"><view :style="{ width: (index + 1) / quiz.questions.length * 100 + '%' }" /></view>
          <text class="question-title">{{ question.prompt }}</text>
          <radio-group :key="question.id" @change="choose">
            <label v-for="({ option, label, value }, position) in choices" :key="value" class="quiz-answer" :class="{ selected: answers[index] === option }">
              <text class="answer-letter">{{ 'ABCDE'[position] }}</text>
              <text class="answer-copy">{{ label }}</text>
              <radio class="answer-radio" :value="value" :checked="answers[index] === option" color="#6257ca" />
            </label>
          </radio-group>
          <view class="quiz-actions">
            <button class="quiz-secondary" :disabled="index === 0" @tap="index--">上一题</button>
            <button class="gold-primary quiz-primary" :disabled="answers[index] === undefined" @tap="advance">{{ last ? '查看结果' : '下一题' }}</button>
          </view>
        </view>
        <AssessmentReport v-else :result="saved?.result_snapshot ?? result" :assessment-id="id">
          <text v-if="saving" class="quiz-muted">正在保存测评记录…</text>
          <text v-else-if="saveError" class="quiz-muted">{{ saveError }}</text>
          <text v-else-if="saved" class="quiz-muted">已保存到「我的」中的测评记录</text>
          <view class="quiz-actions quiz-result-actions">
            <button class="quiz-secondary" :disabled="saving" @tap="restart">再测一次</button>
            <button v-if="saveError" class="gold-primary quiz-primary" @tap="saveResult">重试保存</button>
            <button v-else class="gold-primary quiz-primary" @tap="copyResult">复制结果</button>
          </view>
        </AssessmentReport>
      </view>
    </scroll-view>
    <canvas id="assessment-result-canvas" type="2d" class="result-canvas" />
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { onLoad, onShareAppMessage, onShareTimeline } from '@dcloudio/uni-app'
import NavigationBar from '@/components/NavigationBar/index.vue'
import { accountFeature, ensureSession, submissionId } from '@/utils/feature-api'
import { getQuiz, grade, type AssessmentAttempt } from './assessment-report'
import { assessmentIcon } from '@/utils/assessment-catalog'
import { assessmentChoices, selectAssessmentAnswer } from './assessment-selection'
import { randomAssessmentShare } from './assessment-share'
import AssessmentReport from './AssessmentReport.vue'

const id = ref('spring-personality')
const quiz = computed(() => getQuiz(id.value))
const stage = ref<'intro' | 'quiz' | 'result'>('intro')
const index = ref(0)
const answers = ref<number[]>([])
const question = computed(() => quiz.value.questions[index.value])
const choices = computed(() => assessmentChoices(question.value, index.value, quiz.value.model === 'profile'))
const last = computed(() => index.value === quiz.value.questions.length - 1)
const result = computed(() => grade(quiz.value, answers.value))
const saved = ref<AssessmentAttempt>()
const saving = ref(false)
const saveError = ref('')
let currentSubmission = ''

onLoad(query => {
  id.value = getQuiz(query?.mode).id
  void ensureSession().catch(() => {})
})
onShareAppMessage(() => {
  const share = randomAssessmentShare(id.value, quiz.value.title)
  return { title: share.title, path: '/packages/daily/assessment?mode=' + id.value }
})
onShareTimeline(() => {
  const share = randomAssessmentShare(id.value, quiz.value.title)
  return { title: share.title, query: 'mode=' + id.value }
})

function restart() {
  index.value = 0
  answers.value = []
  saved.value = undefined
  saveError.value = ''
  currentSubmission = submissionId()
  stage.value = 'quiz'
}
function choose(event: { detail: { value: string } }) {
  answers.value = selectAssessmentAnswer(answers.value, index.value, question.value, event.detail.value)
}
function advance() {
  if (answers.value[index.value] === undefined) return
  if (last.value) {
    stage.value = 'result'
    void saveResult()
  }
  else index.value++
}
async function saveResult() {
  if (saving.value) return
  saving.value = true
  saveError.value = ''
  try {
    const payload = {
      submission_id: currentSubmission, assessment_id: quiz.value.id, assessment_version: quiz.value.version,
      answers: Object.fromEntries(quiz.value.questions.map((question, i) => [question.id, answers.value[i]])),
    }
    saved.value = await accountFeature('/assessment-attempts', 'POST', payload)
  } catch (error) {
    saveError.value = (error as Error).message
  } finally {
    saving.value = false
  }
}
function copyResult() {
  uni.setClipboardData({ data: quiz.value.title + ' · 我的结果是「' + result.value.heading + '」' })
}
</script>

<style scoped>
.assessment-page { box-sizing: border-box; max-width: 650px; margin: auto; padding: 28px 14px 32px; color: #172954; }
.result-canvas { position:fixed; left:-9999px; width:1px; height:1px; }
.assessment-page button { margin: 0; }
.assessment-page button::after { border: 0; }
.quiz-intro { display: grid; justify-items: center; gap: 9px; padding: 27px 14px; background: linear-gradient(160deg,#fff,#eef1ff); text-align: center; }
.quiz-icon { width: 64px; height: 64px; }
.quiz-title { font-size: 21px; font-weight: 810; }
.quiz-muted { display: block; color: #55678c; font-size: 13px; line-height: 1.6; }
.quiz-intro .quiz-primary { width: min(100%, 258px); margin-top: 9px; }
.quiz-primary { background: linear-gradient(110deg,#337bed,#6254e1); font-size: 14px; }
.quiz-caption { display: flex; align-items: baseline; justify-content: space-between; gap: 6px; font-size: 13px; color: #51638a; }
.quiz-caption text:last-child { flex: none; }
.quiz-meter { height: 8px; border-radius: 12px; background: #edf1ff; overflow: hidden; margin: 9px 0 13px; }
.quiz-meter > view { height: 100%; border-radius: inherit; background: linear-gradient(100deg,#4ca7f9,#7263ee); transition: width .18s; }
.question-title { display: block; min-height: 48px; font-size: 19px; font-weight: 760; line-height: 1.45; padding: 4px 0 10px; }
.quiz-answer { box-sizing: border-box; display: flex; align-items: center; gap: 9px; width: 100%; min-height: 47px; margin-top: 8px; padding: 8px 11px; text-align: left; font-size: 14px; line-height: 1.45; border-radius: 13px; color: #213764; background: #f2f5ff; border: 1px solid #e8edff; }
.quiz-answer.selected { background: #eae8ff; border-color: #9c93ee; color: #343598; font-weight: 700; }
.answer-copy { flex: 1; min-width: 0; }
.answer-radio { flex: none; transform: scale(.8); }
.answer-letter { display: grid; place-items: center; width: 26px; height: 26px; flex: none; border-radius: 50%; color: #4059ae; background: #e3ebff; font-size: 12px; }
.quiz-answer.selected .answer-letter { background: #6257ca; color: #fff; }
.quiz-actions { display: grid; grid-template-columns: minmax(0,1fr) minmax(0,1.4fr); gap: 8px; margin-top: 16px; }
.quiz-result-actions { grid-template-columns: repeat(2,minmax(0,1fr)); }
.quiz-actions button { display: flex; align-items: center; justify-content: center; width: 100%; min-height: 43px; padding: 10px 14px; line-height: 1.4; text-align: center; }
.quiz-secondary { border-radius: 99px; background: #ecf2ff; color: #2f54aa; font-size: 14px; }
.assessment-page button[disabled] { opacity: .55; }
</style>
