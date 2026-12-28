import React, { useEffect, useRef, useState } from 'react'
import { ArrowLeftRight, ArrowRight, BookOpen, Check, ChevronDown, Lightbulb, Pencil, Stamp, X } from 'lucide-react'
import { OfficeRound } from './office'
import { accounts, ledgerRound } from './ledger.js'
import { arrive } from './motion'
import './ledger.css'

const amount = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' })
const sides = ['Soll', 'Haben']
const name = (id) => accounts[id][0]
const wrap = (id) => name(id).replace(/^(Bundesbank|Geschäfts|Provisions|Abschrei|Kunden)(?=\S)/, '$1\u00ad')
const entry = (item) => name(item.debit) + ' an ' + name(item.credit)

export function LedgerCard({ begin, data }) {
  const best = data.arcade['ledger-7']?.best
  return (
    <button className="game-card ledger-card" ref={arrive} onClick={() => begin({ game: 'ledger' })}>
      <svg viewBox="0 0 174 145" className="ledger-art" aria-hidden="true">
        <ellipse cx="93" cy="127" rx="76" ry="12" fill="#152961" opacity=".27" />
        <g transform="rotate(-9 92 70)">
          <path fill="#142649" d="M13 21h138a8 8 0 018 8v89a8 8 0 01-8 8H13z" />
          <path fill="#367cea" d="M7 25q0-9 10-9h134q9 0 9 10v89q0 7-9 7H17q-10 0-10-10z" />
          <path fill="#a2c3dd" d="M13 24q30-12 69-2 37-10 71 0v92q-38-8-71 2-38-10-69-1z" />
          <path fill="#f3f8ff" d="M13 18Q38 6 82 18v91q-32-11-69-2z" />
          <path fill="#fffdf3" d="M82 18q34-12 71-3v91q-35-9-71 3z" />
          <path d="M82 18v91" stroke="#bfd3eb" strokeWidth="3" />
          <g strokeLinecap="round" fill="none" strokeWidth="6">
            <path d="M26 30h25m44-2h27" stroke="#039e80" />
            <path d="M26 46h42m27-2h36M26 60h25m44-2h33M26 74h42m27-2h21M26 88h28" stroke="#b1c9df" />
            <path d="M46 74h21m27-30h27" stroke="#599af3" />
          </g>
          <g fill="#e0b158" stroke="#ae6324" strokeWidth="1">
            {[30, 52, 74, 96].map((y) => <rect key={y} x="74" y={y} width="16" height="6" rx="3" />)}
          </g>
        </g>
        <g transform="rotate(32 123 67)">
          <path d="M111 38v57l10 23 10-23V38z" fill="#1e3463" opacity=".18" />
          <rect x="114" y="7" width="21" height="86" rx="7" fill="#e17511" />
          <rect x="114" y="7" width="16" height="86" rx="6" fill="#ffb332" />
          <path d="M118 36v50" stroke="#ffdc68" strokeWidth="6" strokeLinecap="round" />
          <path fill="#fdd7a9" d="M114 90h21l-10.5 24z" />
          <path fill="#21375c" d="M120 104h9l-4.5 10z" />
          <rect x="114" y="23" width="21" height="8" fill="#f6fbff" />
        </g>
      </svg>
      <small>Berufsschule · LF 7</small>
      <strong>Buchungswerkstatt</strong>
      <span>Ordne für fünf Belege die Konten im Soll und Haben zu.</span>
      <b>Spielen <ArrowRight size={17} /></b>
      <small>{best === undefined ? '20 Fälle · bis 15 XP' : 'Rekord ' + best + ' / 15 XP'}</small>
    </button>
  )
}

function Rules() {
  return (
    <details className="ledger-rules">
      <summary><BookOpen size={16} /> Kontenhilfe <ChevronDown size={16} /></summary>
      <p>Lies die Buchung von links nach rechts als „Sollkonto an Habenkonto“. Die Tabelle zeigt, auf welcher Seite ein Konto zu- oder abnimmt.</p>
      <table>
        <thead><tr><th>Konto</th><th>Soll</th><th>Haben</th></tr></thead>
        <tbody>
          <tr><th scope="row">Aktiv</th><td>Zugang</td><td>Abgang</td></tr>
          <tr><th scope="row">Passiv</th><td>Abgang</td><td>Zugang</td></tr>
          <tr><th scope="row">Aufwand</th><td>Zugang</td><td>Minderung</td></tr>
          <tr><th scope="row">Ertrag</th><td>Minderung</td><td>Zugang</td></tr>
        </tbody>
      </table>
      <p>Denke aus Sicht der Bank. Sie schuldet ihren Kunden das Guthaben. Bei einem Kredit oder einer Kontoüberziehung hat sie selbst eine Forderung.</p>
    </details>
  )
}

function Slip({ item, number, booked }) {
  return (
    <div className="ledger-slip">
      <div className="ledger-imprint">
        <img src="/mark.svg" alt="" width="18" height="18" /> Bankly
        <small>Beleg {String(number).padStart(2, '0')}</small>
      </div>
      <div className="ledger-total">
        <span>{item.title}</span>
        <strong>{amount.format(item.amount)}</strong>
      </div>
      <p>{item.text}</p>
      {booked && <span className="ledger-stamp" aria-hidden="true"><Check size={17} /> Gebucht</span>}
    </div>
  )
}

function Posting({ item, number, result, mark }) {
  const [values, setValues] = useState([null, null])
  const [side, target] = useState(0)
  const [retry, setRetry] = useState(null)
  const hint = useRef(null)
  const postButton = useRef(null)
  const [debit, credit] = values
  const complete = !!(debit && credit)
  const changed = !retry || retry.debit !== debit || retry.credit !== credit
  useEffect(() => {
    if (complete && changed) postButton.current?.scrollIntoView({ block: 'nearest' })
  }, [complete, changed])
  useEffect(() => {
    if (!retry) return
    hint.current.focus({ preventScroll: true })
    hint.current.scrollIntoView({ block: 'nearest' })
  }, [retry])

  function place(id) {
    if (result) return
    const next = values.slice()
    const old = values.indexOf(id)
    if (old >= 0) {
      next[old] = null
      target(old)
    } else {
      next[side] = id
      target(next[1 - side] ? side : 1 - side)
    }
    setValues(next)
  }

  function post() {
    if (!complete || !changed || result) return
    const correct = debit === item.debit && credit === item.credit
    if (!correct && !retry) {
      const clue = debit === item.credit && credit === item.debit
        ? 'Die Konten passen. Tausche Soll und Haben.'
        : debit === item.debit ? 'Soll stimmt. Überprüfe das Haben.'
        : credit === item.credit ? 'Haben stimmt. Überprüfe das Soll.'
        : 'Prüfe beide Seiten aus Sicht der Bank.'
      target(debit === item.debit ? 1 : 0)
      setRetry({ debit, credit, clue })
      return
    }
    const solution = entry(item)
    const total = amount.format(item.amount)
    mark({
      points: correct ? (retry ? 1 : 3) : 0,
      correction: 'So bucht die Bank',
      title: item.title,
      why: <><b>{solution} <span>{total}</span></b>{item.why}</>,
      note: solution + ' · ' + total + '. ' + item.why,
    })
  }
  return (
    <div className="ledger-desk">
      <Slip item={item} number={number} booked={!!result?.points} />
      {result?.points === 0 && <p className="ledger-status">Deine Buchung</p>}
      <div className="ledger-pair" role="group" aria-label="Buchungssatz aus Sicht der Bank">
        {sides.map((label, index) => {
          const value = values[index]
          const right = value === (index === 0 ? item.debit : item.credit)
          const active = side === index && !result
          return (
            <button key={label} aria-pressed={active} disabled={!!result}
              className={result ? right ? 'matched' : 'different' : ''}
              onClick={() => target(index)}>
              <small>
                {label}
                {active && <Pencil size={13} aria-hidden="true" />}
                {result && (right ? <Check size={16} role="img" aria-label="richtig" />
                  : <X size={16} role="img" aria-label="falsch" />)}
              </small>
              <span key={value}>{value ? wrap(value) : 'Konto wählen'}</span>
            </button>
          )
        })}
      </div>
      {!result && (
        <>
          {retry && <div className="ledger-tip" tabIndex={-1} ref={hint} role="status">
            <strong><Lightbulb size={17} /> {changed ? 'Zweiter Versuch' : retry.clue}</strong>
            <p>{item.hint}</p>
          </div>}
          <div className="ledger-tools">
            <p className="ledger-status" role="status">
              {complete ? 'Wähle zum Ändern Soll oder Haben.' : 'Wähle das ' + sides[side] + 'konto.'}
            </p>
            <button className="ledger-swap" aria-label="Soll und Haben tauschen"
              disabled={!debit && !credit} onClick={() => {
                setValues([credit, debit])
                target(1 - side)
              }}>
              <ArrowLeftRight size={17} aria-hidden="true" /> Tauschen
            </button>
          </div>
          <div className="ledger-options" role="group" aria-label="Konten">
            {item.options.map((id) => (
              <button key={id} onClick={() => place(id)} aria-pressed={values.includes(id)}
                aria-label={name(id) + ', ' + (sides[values.indexOf(id)] || accounts[id][1])}>
                <span>{wrap(id)}</span>
                <small>{sides[values.indexOf(id)] || accounts[id][1]}</small>
              </button>
            ))}
          </div>
          <button className="primary wide ledger-post" ref={postButton} disabled={!complete || !changed} onClick={post}>
            <Stamp size={19} aria-hidden="true" /> {retry ? 'Erneut buchen · 1 XP' : 'Buchen · 3 XP'}
          </button>
          <Rules />
        </>
      )}
    </div>
  )
}

export function Ledger(props) {
  return (
    <OfficeRound {...props} name="Buchungswerkstatt" field={7} build={ledgerRound}>
      {({ round, idx, result, mark }) => (
        <Posting key={idx} item={round.items[idx]} number={idx + 1} result={result} mark={mark} />
      )}
    </OfficeRound>
  )
}
