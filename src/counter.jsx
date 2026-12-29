import React from 'react'
import { ArrowRight } from 'lucide-react'
import { OfficeRound } from './office'
import { AmountText } from './question'
import { arrive } from './motion'
import { customerRound, exchange } from './counter.js'

export function CounterCard({ begin, data }) {
  const record = data.arcade['counter-' + data.gap]
  return (
    <button className="game-card counter" ref={arrive} onClick={() => begin({ game: 'counter' })}>
      <svg className="game-art" viewBox="0 0 124 105" aria-hidden="true">
        <g transform="rotate(-7 45 38)">
          <path fill="#f76654" d="M7 25Q7 7 25 7H72Q90 7 90 25V44Q90 61 74 61H41L18 76V60Q7 58 7 44Z" />
          <path stroke="white" fill="none" strokeLinecap="round" strokeWidth="6" d="M26 26H67M26 40H48" />
        </g>
        <g transform="rotate(6 80 67)">
          <path
            stroke="#fff0eb"
            strokeWidth="4"
            fill="#6e52be"
            d="M44 60Q44 43 61 43H103Q120 43 120 60V72Q120 84 110 86V100L90 88H61Q44 88 44 72Z"
          />
          {[66, 82, 98].map((cx) => (
            <circle key={cx} cx={cx} cy="65" r="4.3" fill="white" />
          ))}
        </g>
      </svg>
      <strong>Am Schalter</strong>
      <span>Führe ein Gespräch. Deine Antworten bestimmen, wie es weitergeht.</span>
      <b>
        Spielen <ArrowRight size={17} />
      </b>
      <small>{record ? 'Rekord ' + record.best + ' / 15 XP' : '3 Antworten · bis 15 XP'}</small>
    </button>
  )
}

function Talk({ round, history, idx, result, mark, quit }) {
  const [message, best, wrong, why] = exchange(round, history)
  const prompt = <AmountText text={message} />
  const reply = (choice) => <AmountText text={choice === 1 ? best : wrong} />
  function answer(choice) {
    if (result || quit) return
    const correct = choice === 1
    mark({
      points: correct ? 5 : 0,
      correction: 'So geht es besser',
      why: <AmountText text={correct ? why : '„' + best + '“ ' + why} />,
      title: 'Gesprächsschritt ' + (idx + 1),
      note: <AmountText text={'„' + message + '“ – „' + best + '“ ' + why} />,
      message: prompt,
      reply: reply(choice),
    })
  }
  return (
    <section className="talk">
      {history.length > 0 && (
        <details className="talk-log">
          <summary>Gesprächsverlauf</summary>
          {history.map((step, i) => (
            <div key={i}>
              <p>
                <b>{round.name}</b> {step.message}
              </p>
              <p>
                <b>Du {step.points ? '✓' : '↻'}</b> {step.reply}
              </p>
            </div>
          ))}
        </details>
      )}
      <div className="client-name">
        <span aria-hidden="true">{round.name[0]}</span>
        {round.name} · {round.place}
      </div>
      <p className="client-line">{prompt}</p>
      {result ? (
        <>
          <p className="my-line">{result.reply}</p>
          {idx === round.items.length - 1 && (
            <p className="client-line">{round.endings[result.points ? 0 : 1]}</p>
          )}
        </>
      ) : (
        <div className="replies" role="group" aria-label="Deine Antwort">
          <strong>Wie antwortest du?</strong>
          {round.orders[idx].map((choice, i) => (
            <button type="button" className="reply" key={choice} onClick={() => answer(choice)}>
              <span className="reply-key">{i === 0 ? 'A' : 'B'}</span>
              <span>{reply(choice)}</span>
            </button>
          ))}
        </div>
      )}
    </section>
  )
}

export function Counter(props) {
  return (
    <OfficeRound {...props} name="Am Schalter" build={customerRound}>
      {(state) => <Talk {...state} key={state.idx} />}
    </OfficeRound>
  )
}
