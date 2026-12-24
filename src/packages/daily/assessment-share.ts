const descriptions: Record<string, readonly string[]> = {
  'spring-personality': [
    '过年见亲戚前，先测测你的聚会人格',
    '看看你在过年饭局里负责什么',
    '过年聚会中，你是哪一种角色？',
  ],
  'personality-color': [
    '测测你的性格底色，看看准不准',
    '你的性格，究竟是哪一种颜色？',
    '朋友眼里的你，是什么颜色？',
  ],
  'social-energy': [
    '你是 E 人还是 I 人？测完就知道',
    '测测你的社交电量，还剩多少格',
    '聚会越多越开心，还是想马上回家？',
  ],
  'jung-archetype': [
    '面对不同场景，你是哪种心理原型？',
    '测测你更像哪一种人生角色',
    '你在关系里，常常扮演什么角色？',
  ],
  'romance-energy': [
    '心动之后，你的恋爱脑有几分？',
    '测测你的恋爱脑浓度，看看准不准',
    '你是清醒派，还是一谈恋爱就上头？',
  ],
}

const fallback = ['测测你的真实倾向，看看准不准', '关于你的答案，测完就知道', '来测测你是哪一种？'] as const

export function randomAssessmentShare(id: string, title: string) {
  const choices = descriptions[id] ?? fallback
  const description = choices[Math.floor(Math.random() * choices.length)]
  return { title: `${title}｜${description}`, description }
}
