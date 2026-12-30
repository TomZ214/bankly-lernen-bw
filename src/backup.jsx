import React, { useRef, useState } from 'react'
import { Download, Upload } from 'lucide-react'
import { day, defaults, isDay, lessons, paths, questions, sum } from './model'
import films from './films.json'
import { challenges } from './challenge'
import { hats } from './run-hats'
import { HISTORY, isBlitzId } from './run-deck'
import { RUN_XP } from './run-route'
import { isNote } from './memory'
import { canClaimBonus } from './season'
import { validAwardDays } from './awards'
import { Dialog } from './session'

const count = (n) => Number.isSafeInteger(n) && n >= 0
const record = (obj, validate) =>
  obj !== null &&
  typeof obj === 'object' &&
  !Array.isArray(obj) &&
  Object.entries(obj).every(([k, v]) => validate(k, v))
const ids = (list, pool) =>
  Array.isArray(list) &&
  new Set(list).size === list.length &&
  list.every((id) => pool.has(id))

const known = new Set(questions.map((q) => q.id))
const lessonIds = new Set(lessons.map((l) => l.id))
const owns = (id) => Object.hasOwn(hats, id)
const validRunner = (k, v) => {
  if (k === 'bonuses') return Array.isArray(v) && new Set(v).size === v.length
  if (k === 'recent')
    return Array.isArray(v) && v.length <= HISTORY && new Set(v).size === v.length && v.every(isBlitzId)
  return ['mute', 'calm'].includes(k)
    ? typeof v === 'boolean'
    : ['best', 'coins'].includes(k)
      ? count(v)
      : k === 'hats'
        ? Array.isArray(v) && new Set(v).size === v.length && v.every(owns)
        : k === 'level'
          ? [0, 1, 2, 3].includes(v)
          : k === 'hat' && (v === '' || owns(v))
}

export function decode(raw) {
  const { version, profile } = JSON.parse(raw)
  const p = {
    startAnimation: true,
    started: true,
    cases: {},
    worn: {},
    hints: true,
    introduced: false,
    arcade: {},
    clips: {},
    flash: {},
    runner: {},
    memo: {},
    ...profile,
  }
  // Only appointments: a damaged one is no reason to refuse the rest.
  p.memo = Object.fromEntries(Object.entries(p.memo || {}).filter(([id, note]) => known.has(id) && isNote(note)))
  if (
    ![1, 2].includes(version) ||
    typeof p.hints !== 'boolean' ||
    typeof p.startAnimation !== 'boolean' ||
    typeof p.introduced !== 'boolean' ||
    typeof p.started !== 'boolean' ||
    !record(
      p.worn,
      (kind, id) =>
        ['avatar', 'title', 'scene', 'trail', 'celebration'].includes(kind) &&
        (id === null || (typeof id === 'string' && /^\d{4}-(0[1-9]|1[0-2])-[0-8]$/.test(id))),
    ) ||
    !record(p.cases, (k, v) => /^\d{4}-(0[1-9]|1[0-2])$/.test(k) && v === true) ||
    !record(p.clips, (k, v) => Object.hasOwn(films, k) && v === true) ||
    !record(
      p.arcade,
      (k, v) =>
        (k === 'ledger-7' || /^(check|order|inbox|counter|run)-[12]$/.test(k)) &&
        count(v.count) && count(v.best) && v.best <= (k.startsWith('run-') ? RUN_XP : 15),
    ) ||
    !record(p.flash, (id, n) => isBlitzId(id) && count(n) && n <= 3) ||
    !record(p.runner, validRunner) ||
    !profile ||
    ![1, 2].includes(p.gap) ||
    ![1, 2].every((n) => paths[n].includes(p.view?.[n])) ||
    !['system', 'dark', 'light'].includes(p.theme) ||
    ![15, 30, 50, 100].includes(p.goal) ||
    !(p.date === '' || isDay(p.date)) ||
    !count(p.total) ||
    !count(p.correct) ||
    p.correct > p.total ||
    typeof p.study !== 'boolean' ||
    !ids(p.subjects, lessonIds) ||
    !ids(p.mistakes, known) ||
    !record(p.done, (id, n) => lessonIds.has(id) && [4, 5].includes(n)) ||
    !record(p.days, (d, n) => isDay(d) && count(n)) ||
    p.runner.bonuses?.some((id) => !canClaimBonus(p.days, id)) ||
    !record(p.solved, (id, v) => Object.hasOwn(challenges, id) && v === true) ||
    !record(p.vault, (gap, v) => ['1', '2'].includes(gap) && count(v.count) && count(v.best)) ||
    !Array.isArray(p.results) ||
    p.results.length > 40 ||
    !p.results.every(
      (r) =>
        isDay(r.day) &&
        count(r.correct) &&
        count(r.total) &&
        r.correct <= r.total &&
        typeof r.title === 'string' &&
        typeof r.exam === 'boolean',
    )
  )
    throw new Error('Ungültiger Lernstand')
  p.awardDays = validAwardDays(p)
  return Object.fromEntries(Object.keys(defaults).map((k) => [k, p[k]]))
}

export function Backup({ data, update, synced }) {
  const input = useRef(null)
  const [imported, preview] = useState(null)
  const [notice, notify] = useState('')
  function download() {
    const link = document.createElement('a')
    link.href = URL.createObjectURL(
      new Blob([JSON.stringify({ version: 2, profile: data })], { type: 'application/json' }),
    )
    link.download = 'Bankly-' + day() + '.json'
    document.body.append(link)
    link.click()
    link.remove()
    setTimeout(() => URL.revokeObjectURL(link.href), 60000)
  }
  async function load(e) {
    const file = e.target.files[0]
    if (!file) return
    e.target.value = ''
    notify('')
    try {
      if (file.size > 1024 * 1024) throw new Error('Datei zu groß')
      preview(decode(await file.text()))
    } catch {
      notify('Diese Datei ist keine gültige Bankly-Sicherung. Dein Lernstand bleibt erhalten.')
    }
  }
  return (
    <>
      <div className="backup-actions">
        <button className="secondary" onClick={download}>
          <Download size={18} />
          Lernstand sichern
        </button>
        <input type="file" accept=".json,application/json" hidden ref={input} onChange={load} />
        <button className="secondary" onClick={() => input.current.click()}>
          <Upload size={18} />
          Sicherung laden
        </button>
      </div>
      {notice && <p role="status">{notice}</p>}
      {imported && (
        <Dialog close={() => preview(null)}>
          <h2 id="dialogtitle">Lernstand übernehmen?</h2>
          <p>
            Die Sicherung enthält {sum(imported.days)} XP und{' '}
            {Object.keys(imported.done).length === 1
              ? 'eine abgeschlossene Lektion'
              : Object.keys(imported.done).length + ' abgeschlossene Lektionen'}
            . Sie ersetzt die bisherigen {sum(data.days)} XP, deinen Fortschritt und deine Einstellungen in
            diesem Browser.
            {synced && ' Der automatische Abgleich pausiert danach auf diesem Gerät.'}
          </p>
          <button
            className="primary wide"
            onClick={() => {
              update(imported)
              preview(null)
              notify('Lernstand übernommen.')
            }}
          >
            Lernstand übernehmen
          </button>
          <button className="secondary wide" onClick={() => preview(null)}>
            Abbrechen
          </button>
        </Dialog>
      )}
    </>
  )
}
