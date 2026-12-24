import bank from './assessment-bank.json'
import type { AssessmentId } from '@/utils/assessment-catalog'

type Profile = { name: string; color: string; desc: string }
type Question = { id: string; prompt: string; options: string[]; reverse?: boolean }
export interface AssessmentResult {
  title: string
  icon: string
  heading: string
  profiles: Profile[]
  bars: { label: string; value: number; color?: string }[]
}
export interface AssessmentAttempt {
  attempt_id: string
  assessment_id: AssessmentId
  assessment_version: number
  completed_at: string
  result_snapshot: AssessmentResult
}
export interface AssessmentQuiz { id: string; title: string; desc: string; icon: string; version: number; model: string; questions: Question[]; profiles: Profile[] }
export const quizzes: AssessmentQuiz[] = bank.assessments
export function getQuiz(id?: string) { return quizzes.find(quiz => quiz.id === id) ?? quizzes[0] }

export function grade(quiz: AssessmentQuiz, choices: number[]): AssessmentResult {
  const { title, icon, profiles, questions } = quiz
  const percent = (score: number, maximum: number) => Math.round(100 * score / maximum)
  if (quiz.model === 'ipip-ei') {
    const sum = choices.reduce((total, choice, index) => total + (questions[index].reverse ? choice : 4 - choice), 0)
    const value = percent(sum, questions.length * 4)
    const profile = profiles[value >= 65 ? 0 : value <= 35 ? 2 : 1]
    const prefix = value === 50 ? 'E/I 各 50%' : value > 50 ? 'E ' + value + '%' : 'I ' + (100 - value) + '%'
    return { title, icon, heading: prefix + ' · ' + profile.name, profiles: [profile],
      bars: [{ label: 'E 外向倾向', value }, { label: 'I 内向倾向', value: 100 - value }] }
  }
  if (quiz.model === 'intensity') {
    const value = percent(choices.reduce((total, choice) => total + 3 - choice, 0), choices.length * 3)
    const profile = profiles[value >= 67 ? 0 : value <= 33 ? 2 : 1]
    const groups = { 注意力投入: [0, 2, 10, 12], 共处倾向: [1, 5, 9, 13], 情绪关注: [6, 7, 14, 15], 表达投入: [3, 4, 8, 11] }
    const bars = Object.entries(groups).map(([label, indexes]) => ({
      label, value: percent(indexes.reduce((total, index) => total + 3 - choices[index], 0), indexes.length * 3),
    }))
    return { title, icon, heading: profile.name + ' · ' + value + '%', profiles: [profile], bars }
  }
  const counts = profiles.map((_, i) => choices.filter(choice => choice === i).length)
  const leaders = profiles.filter((_, index) => counts[index] === Math.max(...counts))
  return { title, icon, heading: leaders.map(profile => profile.name).join(' / '), profiles: leaders,
    bars: profiles.map((profile, index) => ({ label: profile.name, color: profile.color, value: percent(counts[index], choices.length) })) }
}
