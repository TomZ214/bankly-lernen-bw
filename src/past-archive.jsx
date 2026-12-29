import React, { useRef } from 'react'
import { ArrowRight, BookOpen, ChevronDown, ChevronRight, Clock3, ExternalLink, FilePenLine, FileSearch, GraduationCap } from 'lucide-react'
import { questions } from './model'
import { useKept } from './view'
import { pastExams, pastSources, relatedPractice } from './past-exams'
import { pastResults } from './past-results'
import { PaperWork } from './paper-work'
import { PastSheets } from './past-sheets'
import './past-archive.css'

const subjects = {
  konten: 'Konten und Kredite', vermoegen: 'Vermögen und Risiken', finanzierung: 'Finanzierung',
  wiso: 'WiSo · KB I–III', deutsch: 'Deutsch', gk: 'Gemeinschaftskunde',
}

function Source({ href, children }) {
  return (
    <a className="past-link" href={href} target="_blank" rel="noopener noreferrer">
      {children} <ExternalLink size={15} aria-hidden="true" />
    </a>
  )
}

// The native select handles the picker and keyboard. Its visible value can
// wrap at larger text sizes instead of cutting the year off after "20…".
function Picker({ caption, label, children, ...props }) {
  return (
    <label>
      {caption}
      <span className="past-value">
        <span aria-hidden="true">{label}</span>
        <ChevronDown size={17} aria-hidden="true" />
        <select {...props}>{children}</select>
      </span>
    </label>
  )
}

function BookSource({ edition, gap }) {
  if (edition === 2024)
    return <Source href={pastSources.catalog2024}>GRIPS 2024 · Webarchiv</Source>
  if (edition === 2025)
    return <Source href={pastSources.catalog2025}>GRIPS-Katalog · 25-BS-012 (PDF)</Source>
  return <Source href={pastSources[gap].url}>Originalheft bei GRIPS · {pastSources[gap].number}</Source>
}

function Results({ term, subject }) {
  // The regional report groups part 1 by the *later* final examination.
  // Show only matching written part 2 scores, never a fictional part 1 average.
  const cohort = pastResults[term.id]
  if (!cohort?.[subject.id]) return null
  return (
    <section className="past-panel past-results">
      <div className="past-row">
        <h3>Landesvergleich BW</h3>
        <Source href={cohort.bericht}>IHK-Statistik</Source>
      </div>
      <p>Im {term.label} bestanden {cohort.bestanden} von {cohort.teilgenommen} die gesamte Abschlussprüfung.</p>
      <dl>
        {[[subjects[subject.id], cohort[subject.id]], ['Gesamtprüfung', cohort.gesamt]].map(([label, points]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>
              <span aria-hidden="true"><i style={{ width: points + '%' }} /></span>
              <b>Ø {points} Punkte</b>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

function Corrections({ term, subject, begin }) {
  const hints = subject.hints
  if (!hints.length) return null
  const practice = relatedPractice[term.id + '.' + subject.id]
  // These public publisher pages group several sittings under the same URL.
  const season = term.label.replace(/\/(\d\d)$/, '/20$1')
  const correctionUrl = hints[0].url + '#:~:text=' + encodeURIComponent('Prüfung ' + season)
  function train() {
    const [name, ids] = practice
    // Keep multi-step cases in order. Never mark a whole lesson completed here.
    begin({ title: 'Bankly · ' + name, qs: ids.map(id => questions.find(q => q.id === id)) })
  }
  return (
    <section className="past-panel past-corrections">
      <div className="past-row">
        <h3>{hints.length === 1 ? 'Korrektur' : 'Korrekturen'} · {term.label}</h3>
        <Source href={correctionUrl}>GRIPS</Source>
      </div>
      {hints.map(({ ref, topic, revealsAnswer }) => revealsAnswer ? (
        <details key={term.id + subject.id + ref} className="past-solution">
          <summary><strong>{ref}</strong> Lösungshinweis <ChevronDown size={16} aria-hidden="true" /></summary>
          <p>{topic}</p>
        </details>
      ) : (
        <p key={ref}><strong>{ref}</strong>{topic}</p>
      ))}
      {practice && (
        <button className="past-practice" onClick={train}>
          <BookOpen size={22} />
          <span>
            <b>{practice[0]}</b>
            <small>{practice[1].length} eigene Bankly-Fragen zum Thema</small>
          </span>
          <ArrowRight size={18} />
        </button>
      )}
    </section>
  )
}

function Archive({ gap, view, openPaper, begin }) {
  const terms = pastExams[gap]
  const references = terms.flatMap(term => term.subjects
    .filter(subject => subject.hints.length).map(subject => ({ term, subject })))
  // Start with a verifiable question reference and something to practise even without the booklet.
  const first = references.find(({ term, subject }) => relatedPractice[term.id + '.' + subject.id])
  const [picked, pick] = useKept(view, 'exam-selection-' + gap, {
    term: first.term.id, subject: first.subject.id,
  })
  const term = terms.find(t => t.id === picked.term)
  const subject = term.subjects.find(s => s.id === picked.subject)
  const picker = useRef(null)
  const select = (next, id = subject.id) => {
    pick({ term: next.id, subject: next.subjects.find(s => s.id === id)?.id ?? next.subjects[0].id })
  }
  function jump({ term, subject }) {
    select(term, subject.id)
    picker.current.focus({ preventScroll: true })
    picker.current.scrollIntoView({ block: 'center' })
  }
  const others = references.filter(item => item.subject !== subject)
  const sampleTerm = terms.find(t => t.subjects.some(s => s.sample))
  return (
    <div className="past-archive">
      <section className="past-panel past-term">
        <div className="past-row">
          <h2>Originalprüfungen BW</h2>
          <span>{terms.length} Termine</span>
        </div>
        <p>Übe mit deinem Heft, einer PDF oder Fotos. Die vollständigen Bögen und Lösungen sind kostenpflichtig und hier nicht enthalten.</p>
        <div className="past-pickers">
          <Picker caption="Prüfungstermin" label={term.label} ref={picker}
            value={term.id} onChange={e => select(terms.find(t => t.id === e.target.value))}>
            {terms.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
          </Picker>
          {gap === 2 && (
            <Picker caption="Fach" label={subjects[subject.id]} value={subject.id} onChange={e => select(term, e.target.value)}>
              <optgroup label="Schriftliche GAP 2">
                {term.subjects.filter(s => s.minutes).map(s =>
                  <option key={s.id} value={s.id}>{subjects[s.id]}</option>)}
              </optgroup>
              <optgroup label="Berufsschulabschluss">
                {term.subjects.filter(s => !s.minutes).map(s =>
                  <option key={s.id} value={s.id}>{s.title}</option>)}
              </optgroup>
            </Picker>
          )}
        </div>
        {subject.edition && (
          <p className="past-coverage">Diesen Termin findest du für das Fach in der Ausgabe {subject.edition}. Im Heft von 2026 fehlt er.</p>
        )}
        <div className="past-subject" aria-live="polite" aria-atomic="true">
          <h3>{subject.title}</h3>
          {subject.minutes
            ? <p><Clock3 size={16} /> GAP {gap} · schriftlich · {subject.minutes} Min.</p>
            : <p><GraduationCap size={18} /> Berufsschulabschluss · ohne GAP-Wertung</p>}
        </div>
        {subject.sample && (
          <div className="past-sample">
            <FileSearch size={23} aria-hidden="true" />
            <div>
              <Source href={subject.sample.url}>Originalauszug ansehen</Source>
              <small>GRIPS · Sommer 2024 · PDF-Seite {subject.sample.page}</small>
              <small>Nur zur Ansicht. Das Webarchiv ist zeitweise nicht erreichbar.</small>
            </div>
          </div>
        )}
        <button className="primary past-open" onClick={() => openPaper({ gap, term, subject })} aria-haspopup="dialog">
          <FilePenLine size={19} /> {subject.sample ? 'Antwortbogen öffnen' : 'Eigenen Bogen bearbeiten'}
        </button>
        <BookSource edition={subject.edition} gap={gap} />
      </section>
      <Corrections {...{ term, subject, begin }} />
      {sampleTerm && !subject.sample && (
        <button className="past-panel past-jump" onClick={() => jump({
          term: sampleTerm, subject: sampleTerm.subjects.find(s => s.id === subject.id),
        })}>
          <FileSearch size={23} aria-hidden="true" />
          <span>
            <b>Originalauszüge · {sampleTerm.label}</b>
            <small>Fünf Fächer in der GRIPS-Leseprobe</small>
          </span>
          <ChevronRight size={18} />
        </button>
      )}
      <PastSheets openPaper={openPaper} />
      <Results {...{ term, subject }} />
      <section className="past-panel past-more">
        <h3>{subject.hints.length ? 'Weitere Termine mit Korrekturen' : 'Termine mit Korrekturen'}</h3>
        {others.map(item => (
          <button key={item.term.id + item.subject.id} onClick={() => jump(item)}>
            <span>
              <small>{item.term.label} · {gap === 2 && subjects[item.subject.id] + ' · '}{item.subject.hints.map(h => h.ref).join(', ')}</small>
              <b>{relatedPractice[item.term.id + '.' + item.subject.id]?.[0] || 'Erreichbare Punkte'}</b>
            </span>
            <ChevronRight size={18} />
          </button>
        ))}
      </section>
      <details className="past-sources">
        <summary>Quellen und Jahrgänge</summary>
        <p>
          Die Termine und Fächer stammen aus den BW-Heften von GRIPS für Bankkaufleute.
          {gap === 2 && ' Für WiSo, Deutsch und Gemeinschaftskunde zählen auch die Ausgaben von 2024 und 2025.'}
          Die Korrekturen sind kurz zusammengefasst. Für heutige Prüfungen kann ein anderer Rechtsstand gelten.
        </p>
        <Source href={pastSources.catalog}>GRIPS 2026 · Seite 3 (PDF)</Source>
        {gap === 2 && <>
          <Source href={pastSources.catalog2025}>GRIPS 2025 · Seite 3 (PDF)</Source>
          <Source href={pastSources.catalog2024}>GRIPS 2024 · Webarchiv</Source>
        </>}
        <Source href={pastSources.ihk}>IHK Stuttgart · Alte Prüfungen</Source>
        <Source href={pastSources.times}>IHK Ulm · Prüfungszeiten</Source>
        {gap === 2 && (
          <p>
            Die Landeswerte stammen aus der IHK-Prüfungsstatistik für Bankkaufleute nach der Verordnung von 2020.
            Fehlt die Zeile Baden-Württemberg, wähle das Land unter „Bundesländer“ aus.
            Die Gesamtnote umfasst auch Teil 1 und die Beratung.
          </p>
        )}
      </details>
    </div>
  )
}

export default function PastArchive({ paper, close, detached, ...page }) {
  return paper ? <PaperWork {...paper} close={close} detached={detached} /> : <Archive {...page} />
}
