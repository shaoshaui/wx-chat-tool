import { assetUrl } from './public-assets'

export const assessmentCards = [
  { id: 'spring-personality', title: '测测你的过年聚会人格', desc: '看看你在春节聚会里扮演什么角色', count: 20, icon: 'glyph-family_restroom-pink', artwork: 'quiz-spring' },
  { id: 'personality-color', title: '测测你的性格主导色', desc: '从日常选择里找到你的性格底色', count: 16, icon: 'glyph-auto_awesome-violet', artwork: 'quiz-color' },
  { id: 'social-energy', title: 'E 人 I 人浓度测试', desc: '测测你的社交能量配比', count: 20, icon: 'glyph-person-ink', artwork: 'quiz-social' },
  { id: 'jung-archetype', title: '测测你的荣格心理原型', desc: '看看面对不同情境时，你更像哪个角色', count: 16, icon: 'glyph-auto_awesome-violet', artwork: 'quiz-archetype' },
  { id: 'romance-energy', title: '恋爱脑浓度测试', desc: '看看心动时，你会给感情留多少空间', count: 16, icon: 'glyph-family_restroom-pink', artwork: 'quiz-love' },
] as const

export type AssessmentId = typeof assessmentCards[number]['id']

const quizIcons = new Set<string>(assessmentCards.map(card => card.artwork))

export const assessmentIcon = (id: string) => assetUrl(`/static/design/assessment/${quizIcons.has(id) ? id : 'quiz-social'}.png`)
