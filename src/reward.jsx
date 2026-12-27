import React, { useId } from 'react'
import { Check } from 'lucide-react'
import { Bolt, Flame, Target } from './art'
import { day, streak } from './model'

function Cup() {
  const gold = useId(),
    stand = useId()
  return (
    <svg className="cup" viewBox="0 0 160 150">
      <defs>
        <linearGradient id={gold} x2=".3" y2="1">
          <stop stopColor="#fff6b0" />
          <stop offset=".45" stopColor="#ffcb45" />
          <stop offset="1" stopColor="#f8951a" />
        </linearGradient>
        <linearGradient id={stand} x2="0" y2="1">
          <stop stopColor="#8463ee" />
          <stop offset="1" stopColor="#4a30a4" />
        </linearGradient>
      </defs>
      <g fill="none" strokeLinecap="round">
        <path d="M46 34H31Q19 34 21 48Q25 70 52 73M114 34H129Q141 34 139 48Q135 70 108 73" stroke="#a75419" strokeWidth="14" />
        <path d="M46 34H31Q19 34 21 48Q25 70 52 73M114 34H129Q141 34 139 48Q135 70 108 73" stroke="#ffc23c" strokeWidth="9" />
        <path d="M44 31H31Q18 32 20 46M116 31H129" stroke="#fff3ad" strokeWidth="3" />
      </g>
      <g stroke="#a75419" strokeWidth="2.5" strokeLinejoin="round">
        <rect x="46" y="121" width="68" height="20" rx="7" fill={'url(#' + stand + ')'} stroke="#35217d" />
        <path d="M72 97H88L91 112H69Z" fill="#f39a1f" />
        <rect x="58" y="110" width="44" height="13" rx="6" fill={'url(#' + gold + ')'} />
        <path d="M43 20H117V56Q117 100 80 101Q43 100 43 56Z" fill={'url(#' + gold + ')'} />
        <rect x="37" y="11" width="86" height="15" rx="7.5" fill={'url(#' + gold + ')'} />
      </g>
      <path d="M50 31V57Q51 78 62 88Q56 74 57 31Z" fill="#fffbdc" opacity=".8" />
      <path d="M104 31H111V56Q110 82 90 93Q105 78 104 31" fill="#e07c10" opacity=".45" />
      <rect x="43" y="14.5" width="50" height="4" rx="2" fill="#fffce0" opacity=".85" />
      <rect x="68" y="127" width="24" height="8" rx="3" fill="#ffd561" />
      <path
        d="M80 35l8 15.500 17 2.600-12.200 12.300 2.700 17.100-15.500-7.800-15.500 7.800 2.700-17.100L55 53.100l17-2.600z"
        fill="#fffbe2"
        stroke="#d4790f"
        strokeWidth="3"
        strokeLinejoin="round"
      />
    </svg>
  )
}
const colors = ['#ffc83d', '#2fe0b4', '#9a7bff', '#ff8476', '#5fb0ff']
// Fixed angles instead of chance: the burst looks round every time.
const pieces = Array.from({ length: 20 }, (_, i) => {
  const angle = (i / 20) * Math.PI * 2 + (i % 3) * 0.13,
    far = 92 + ((i * 37) % 58)
  return {
    '--x': Math.round(Math.cos(angle) * far * 1.15) + 'px',
    '--y': Math.round(Math.sin(angle) * far * 0.8 - 26) + 'px',
    '--turn': (i % 2 ? 1 : -1) * (180 + i * 23) + 'deg',
    background: colors[i % colors.length],
  }
})
export function Cheer({ win, prize }) {
  return (
    <div className={'cheer' + (win ? ' win' : '')} aria-hidden="true">
      {win ? (
        <>
          <span className="cheer-rays" />
          {prize || <Cup />}
          {pieces.map((style, i) => (
            <i key={i} style={style} />
          ))}
        </>
      ) : (
        <Target />
      )}
    </div>
  )
}
export function Tally({ data, xp, correct, total }) {
  const chain = streak(data.days)
  return (
    <div className="tally">
      <span className="tone-amber">
        <b>
          <Bolt size={21} />+{xp}
        </b>
        <small>XP</small>
      </span>
      <span className="tone-teal">
        <b>{Math.round((correct / total) * 100)} %</b>
        <small>
          {correct} von {total} richtig
        </small>
      </span>
      <span className="tone-coral">
        <b>
          <Flame size={21} />
          {chain}
        </b>
        <small>{chain === 1 ? 'Tag in Folge' : 'Tage in Folge'}</small>
      </span>
    </div>
  )
}
// Shows how far this round has moved the daily goal.
export function DayGoal({ data, xp }) {
  const now = data.days[day()] || 0,
    done = now >= data.goal,
    previous = Math.max(0, now - xp)
  const part = (n) => Math.min(1, Math.max(0, n / data.goal))
  // Keep the actual score in the document once. The reel is visual only, with
  // at most six intermediate numbers even after a long practice exam.
  const steps = Math.min(now - previous, 6)
  return (
    <div className={'day-goal' + (done ? ' reached' : '') + (steps ? ' gained' : '')}>
      {steps > 0 && (
        <span className="xp-flight" aria-hidden="true">
          <Bolt size={24} />
        </span>
      )}
      <span className="icon-tile" aria-hidden="true">
        {done && previous < data.goal && (
          <span className="goal-counting">
            <Bolt size={25} />
          </span>
        )}
        {done ? <Check size={24} strokeWidth={4} /> : <Bolt size={25} />}
      </span>
      <div>
        <div className="between">
          <b className="goal-label">
            {steps > 0 && <span aria-hidden="true" className="goal-counting" />}
            <span>
              {done ? 'Tagesziel erreicht!' : 'Noch ' + (data.goal - now) + ' XP bis zum Tagesziel'}
            </span>
          </b>
          <small>
            <span className="xp-reel">
              <span>
                {Array.from({ length: steps }, (_, i) => (
                  <i
                    key={i}
                    aria-hidden="true"
                    data-score={previous + Math.round(((now - previous) * i) / steps)}
                  />
                ))}
                {now}
              </span>
            </span>{' '}
            / {data.goal}
          </small>
        </div>
        <span className="goal-bar">
          <i style={{ '--from': part(previous), '--to': part(now) }} />
        </span>
      </div>
    </div>
  )
}
