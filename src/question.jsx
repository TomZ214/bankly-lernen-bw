import React from 'react'

// Keep the original text, including the space, for copying, saved questions
// and assistive technology. A date or abbreviation can contain a full stop.
const finalQuestion = /^(.+[.!?] )((?!(?:Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember)\b)\p{Lu}\p{Ll}+.*\?)$/u

// Keep a number with its unit without changing the learner's original spaces.
export function AmountText({ text }) {
  return text.split(/([+-]?\d[\d.,]* (?:€|%|XP\b|EUR\b|Euro\b))/g).map((part, i) =>
    i % 2 ? <span key={i} className="question-amount">{part}</span> : part,
  )
}

export function QuestionText({ prompt, number }) {
  const match = finalQuestion.exec(prompt)
  const prefix = number ? number + '. ' : ''
  if (!match) return <AmountText text={prefix + prompt} />
  return (
    <>
      <span className="question-facts"><AmountText text={prefix + match[1]} /></span>
      <AmountText text={match[2]} />
    </>
  )
}
