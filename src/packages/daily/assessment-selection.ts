type Question = { id: string; options: string[] }

export function assessmentChoices(question: Question, index: number, rotate: boolean) {
  const choices = question.options.map((label, option) => ({
    label, option, value: `${question.id}:${option}`,
  }))
  const offset = rotate && choices.length ? index % choices.length : 0
  return [...choices.slice(offset), ...choices.slice(0, offset)]
}

export function selectAssessmentAnswer(answers: number[], index: number, question: Question, value: string) {
  const option = question.options.findIndex((_, position) => value === `${question.id}:${position}`)
  if (option < 0 || answers[index] === option) return answers
  const next = [...answers]
  next[index] = option
  return next
}
