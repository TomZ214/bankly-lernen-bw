import React, { useEffect, useState, useLayoutEffect, useInsertionEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { preload } from 'react-dom'
import { modelUrl, runModels } from './run-assets'
import {
  House,
  Map,
  Award,
  BookOpen,
  Dumbbell,
  ClipboardCheck,
  ChartNoAxesColumn,
  Settings,
  CircleHelp,
  ArrowDown,
  ChevronDown,
  GraduationCap,
  ChevronRight,
  Zap,
  Vault as VaultIcon,
  Check,
  Star,
  Trophy,
  List,
  Menu,
  X,
  Play,
} from 'lucide-react'
import { bannerSky, Flame, Bolt, Scenery, Coins } from './art'
import { Covered, LiveFino } from './fino-live'
import { questionsByGap, paths, findField, label, sample, day, streak, sum, defaults, readProfile, key, score, plural } from './model'
import { Practice } from './practice'
import { CatalogHeading, Pages, SettingsPage, Help, Exam, Stats, Modal } from './pages'
import { Session } from './session'
import { PastExams } from './exam'
import { School } from './school'
import './style.css'
import './theme.css'
import './extras.css'
import { Profile, PassLink, Pass, RewardContext } from './pass'
import { canRun, equipment, runCodeActive, watchRunCode } from './season'
import { Game } from './games.jsx'
import { Film } from './films'
import films from './films.json'
import { Welcome } from './fino'
import { BrandLaunch, shouldLaunch, syncThemeColor } from './launch'
import './play.css'
import { Vault } from './vault'

import { SyncOffer, useAccount } from './account'
import { useProgressSync } from './use-progress-sync'
import { useBack } from './back'
import { prepareOffline } from './offline'
import { dropRound, keptRound } from './round'
import { Rescue, DamagedProgress } from './rescue'
import { Landing, shouldWelcome } from './landing'
import './account.css'
import './season.css'
import { Home, DailyGoal, Week, GapSwitch } from './home'
import { BranchArt } from './home-art'
import './depth.css'
import './reward.css'
import { arrive, celebrateStep, followTrail, interactive, panorama, reducedMotion, useGlide } from './motion'
import { pathTitle } from './path-text'
import './motion.css'
import './wardrobe.css'

const tabs = [
  ['Lernpfad', Map],
  ['Lernfelder', BookOpen],
  ['Üben', Dumbbell],
  ['Prüfung', ClipboardCheck],
  ['Statistik', ChartNoAxesColumn],
  ['Einstellungen', Settings],
  ['Hilfe & Quellen', CircleHelp],
  ['Klassenarbeit', GraduationCap],
  ['Saisonpass', Award],
  ['Start', House],
]
const HOME = 9
const currentHour = () => day() + '-' + new Date().getHours()
function Sidebar({ page, go, menu, setMenu }) {
  const aside = React.useRef(null)
  const previous = React.useRef(false)
  const desktopNav = useGlide(page)
  const mobileNav = useGlide(page)
  useEffect(() => {
    const narrow = matchMedia('(max-width: 1130px)')
    if (!menu) {
      if (previous.current && narrow.matches) document.querySelector('.hamburger')?.focus({ preventScroll: true })
      previous.current = false
      return
    }
    previous.current = true
    aside.current.querySelector('nav [aria-current]')?.focus()
    // The full navigation replaces the drawer at desktop width. Release the inert page as well.
    const resize = () => { if (!narrow.matches) setMenu(false) }
    resize()
    narrow.addEventListener('change', resize)
    return () => narrow.removeEventListener('change', resize)
  }, [menu, setMenu])
  return (
    <>
      {menu && <button className="backdrop" aria-hidden="true" tabIndex={-1} onClick={() => setMenu(false)} />}
      <aside id="main-menu" ref={aside} className={menu ? 'open' : ''}>
        <button className="brand" onClick={() => go(HOME)}>
          <img src="/mark.svg" alt="" />
          Bankly
        </button>
        {menu && (
          <button className="menu-close" aria-label="Menü schließen" onClick={() => setMenu(false)}>
            <X size={20} />
          </button>
        )}
        <nav ref={desktopNav} aria-label="Hauptmenü">
          {[HOME, 0, 1, 7, 2, 3, 8, 4, 5, 6].map((i) => {
            const [title, Icon] = tabs[i]
            return (
              <React.Fragment key={i}>
                {i === 8 && <span className="nav-divider" aria-hidden="true" />}
                <button onClick={() => go(i)} aria-current={page === i ? 'page' : undefined}>
                  <Icon aria-hidden="true" />
                  {title}
                </button>
              </React.Fragment>
            )
          })}
        </nav>
      </aside>
      <div className="mobileNav" ref={mobileNav} role="navigation" aria-label="Schnellnavigation" inert={menu}>
        {[HOME, 0, 1, 7, 2, 3].map((i) => {
          const [title, Icon] = tabs[i]
          return (
            <button key={i} onClick={() => go(i)} aria-current={page === i ? 'page' : undefined}>
              <Icon />
              {i === 7 ? 'Schule' : title}
            </button>
          )
        })}
      </div>
    </>
  )
}
function Top({ data, go, menu, setMenu }) {
  return (
    <header>
      <div className="top">
        <button className="hamburger" aria-label="Menü" aria-controls="main-menu" aria-expanded={menu} onClick={() => setMenu(true)}>
          <Menu />
        </button>
        <button className="brand compact" onClick={() => go(HOME)}>
          <img src="/mark.svg" alt="" />
          Bankly
        </button>
        <button className="course" title="Hilfe und Quellen zur Ausbildung" onClick={() => go(6)}>
          <GraduationCap size={24} />
          Bankkaufleute
          <span />
          <i /> Baden-Württemberg
        </button>
        <button
          className="metrics"
          title="Saisonpass öffnen"
          onClick={() => go(8)}
          aria-label={'Saisonpass, ' + plural(streak(data.days), 'Tag', 'Tage') + ' in Folge, ' + sum(data.days) + ' XP'}
        >
          <Flame />
          {streak(data.days)}
          <Bolt />
          {sum(data.days)} XP
        </button>
        <button className="profile" aria-label="Profil und Einstellungen" onClick={() => go(5)}>
          <Profile data={data} />
          <ChevronDown size={17} />
        </button>
      </div>
    </header>
  )
}
function Right({ data, setModal, quick, go, begin, page }) {
  return (
    <section className="rail" aria-label="Dein Fortschritt">
      <div className="box rail-progress">
        <DailyGoal data={data} setModal={setModal} />
        <Week data={data} go={go} />
      </div>
      {page !== 8 && page !== 4 && <PassLink data={data} go={go} />}
      {page !== 7 && (
        <div className="rail-actions">
          <button onClick={quick}>
            <Zap size={19} />
            <span>Schnellübung<small>5 Fragen aus GAP {data.gap}</small></span>
            <ChevronRight size={17} />
          </button>
          {page !== 2 && (
            <button onClick={() => begin({ vault: true })}>
              <VaultIcon size={19} />
              <span>Tresor-Challenge<small>3 Runden · GAP {data.gap}</small></span>
              <ChevronRight size={17} />
            </button>
          )}
        </div>
      )}
    </section>
  )
}
function MapPath({ f, data, go, show, lesson, setModal, update, justOpened, begin, pathReturn }) {
  // A clip has one stop per field, even when it is useful for several lessons.
  const seen = new Set()
  const stops = f.lessons.flatMap((l, i) => {
    const before = Object.entries(films).filter(([id, film]) => !seen.has(id) && film.lessons.includes(l.id))
    for (const [id] of before) seen.add(id)
    return [...before.map(([id, film]) => ({ id, film, l })), { l, i }]
  })
  const length = stops.length
  const path = React.useRef(null)
  useLayoutEffect(() => {
    if (!pathReturn.current) return
    const { clip, completed } = pathReturn.current
    const node = path.current.querySelector(clip ? '[data-clip="' + clip + '"]' : '.step.now, .step.final.won')
    pathReturn.current = null
    node?.scrollIntoView({ block: 'center' })
    node?.focus({ preventScroll: true })
    if (node && completed) {
      const row = stops.findIndex((s) => !s.film && s.l.id === completed)
      const target = currentStop < 0 ? length : currentStop
      if (row >= 0 && target > row) return celebrateStep(path.current, node, row / length, target / length)
    }
  }, [pathReturn, f])
  useLayoutEffect(() => {
    // Move a decoration down the path until no text or stop is in its way. The title boxes are wider than their text.
    const root = path.current
    const clear = () => {
      if (root !== path.current) return
      // Reset all decorations before measuring so the browser lays out the path once.
      const art = [...root.querySelectorAll('.bank, .coins')]
      for (const el of art) el.style.translate = el.style.visibility = ''
      const range = document.createRange()
      const taken = [...root.querySelectorAll('.disc, .now .caption')].map((e) =>
        e.getBoundingClientRect(),
      )
      for (const box of root.querySelectorAll('.step:not(.now) .caption')) {
        const words = document.createTreeWalker(box, NodeFilter.SHOW_TEXT)
        while (words.nextNode()) {
          range.selectNodeContents(words.currentNode)
          taken.push(...range.getClientRects())
        }
      }
      const end = root.getBoundingClientRect().bottom
      const bounds = art.map((el) => el.getBoundingClientRect())
      for (const [i, a] of bounds.entries()) {
        // Both pictures have a transparent edge.
        const x = a.width * 0.07,
          y = a.height * 0.04
        const free = (down) =>
          a.bottom + down < end &&
          !taken.some(
            (t) =>
              t.left < a.right - x &&
              t.right > a.left + x &&
              t.top < a.bottom + down - y &&
              t.bottom > a.top + down + y,
          )
        let down = 0
        while (down < 600 && !free(down)) down += 10
        if (down < 600) art[i].style.translate = '0 ' + down + 'px'
        else art[i].style.visibility = 'hidden'
      }
    }
    // ResizeObserver also supplies the initial measurement before painting.
    if (document.fonts?.status === 'loading') document.fonts.ready.then(clear)
    const size = new ResizeObserver(clear)
    size.observe(root)
    return () => size.disconnect()
  }, [f, data.done, data.clips])
  const { scene, trail, avatar, title } = equipment(data)
  const total = f.lessons.length,
    count = score(f, data)
  const next = paths[data.gap]
    .map(findField)
    .find((field) => field !== f && score(field, data) < field.lessons.length)
  const current = f.lessons.findIndex((l) => !data.done[l.id])
  const currentStop = stops.findIndex((s) => s.i === current)
  const jump = () => {
    const target = path.current?.querySelector('.step.now, .step.final.won')
    if (!target) return
    target.focus({ preventScroll: true })
    target.scrollIntoView({ block: 'center', behavior: reducedMotion.matches ? 'instant' : 'smooth' })
  }
  const coords = Array.from({ length: length + 1 }, (_, i) => [42, 26, 34, 52, 65, 58][i % 6])
  const spaced = 128
  const walked = currentStop < 0 ? length : currentStop
  // The curve from the first stop down to stop n
  const route = (n) =>
    'M ' +
    coords[0] +
    ' 0 ' +
    stops
      .slice(0, n)
      .map((_, i) => {
        const y = i * spaced,
          x = coords[i],
          x2 = coords[i + 1]
        return [
          'C',
          x + (x2 - (coords[i - 1] ?? x)) / 5,
          y + 48,
          x2 - ((coords[i + 2] ?? x2) - x) / 5,
          y + spaced - 48,
          x2,
          y + spaced,
        ].join(' ')
      })
      .join(' ')
  return (
    <>
      <div
        ref={panorama}
        {...interactive}
        className={'hero ' + (scene ? 'prize-scene ' + scene.style : '')}
        data-sky={bannerSky(scene)}
        style={scene ? { '--badge': scene.color } : undefined}
      >
        <Scenery scene={scene} />
        <LiveFino className="fox" avatar={avatar} title={title} />
        <div className="fieldtools">
          <button className="fieldselect" onClick={() => setModal('fields')}>
            {label(f.lf)} <ChevronDown size={16} strokeWidth={3} />
          </button>
          {typeof f.lf === 'number' && (
            <button className="learn-link" onClick={() => setModal({ guide: f.lf })}>
              <BookOpen size={16} />
              Lernzettel
            </button>
          )}
        </div>
        <h2>{f.lf === 2 ? 'Konten & Zahlungsverkehr' : f.title}</h2>
        <div className="amount">
          <progress value={count} max={total} aria-label="Abgeschlossene Lektionen" />
          <span>
            {count} von {total} Lektionen
          </span>
        </div>
        {count > 0 && (
          <button type="button" className="step-jump" onClick={jump}>
            <ArrowDown size={16} aria-hidden="true" />
            {current < 0
              ? 'Zum Lernfeldziel'
              : f.lessons[current].advanced
                ? 'Zu Vertiefung ' + f.lessons[current].advanced
                : 'Zu Lektion ' + (current + 1)}
          </button>
        )}
      </div>
      <Welcome {...{ data, update, go, justOpened, field: f }} key={f.lf} />
      <div
        ref={path}
        className={'path current' + currentStop + (trail ? ' star-path' : '')}
        style={{ height: length * spaced + 165, '--track': trail?.color }}
      >
        <svg
          key={f.lf}
          ref={followTrail}
          className="trail"
          preserveAspectRatio="none"
          viewBox={'0 0 100 ' + spaced * length}
          style={{ height: spaced * length }}
          aria-hidden="true"
        >
          <path d={route(length)} stroke="#dce4ea" />
          {!trail && <path className="walked" d={route(walked)} />}
        </svg>
        <div className="trail path-light" aria-hidden="true">
          <i />
          <i />
          <i />
        </div>
        {trail && (
          <div className="trail track-stars" aria-hidden="true">
            {stops.map(({ l, id }, i) => (
              <Star
                fill="#ffda54"
                key={id || l.id}
                size={21}
                style={{ top: i * spaced + spaced / 2, left: (coords[i] + coords[i + 1]) / 2 + '%' }}
              />
            ))}
          </div>
        )}
        <BranchArt className="bank" />
        {total >= 4 && <Coins />}
        {stops.map(({ l, i, id, film }, row) => {
          const position = { top: row * spaced + 79, '--pos': coords[row] + '%' }
          const side = row % 6 >= 3 ? ' left' : ''
          if (film) {
            const solved = data.clips[id]
            return (
              <button
                key={id}
                ref={arrive}
                data-clip={id}
                style={position}
                className={'step clip-step' + side + (solved ? ' solved' : '')}
                aria-label={
                  'Video · ' +
                  film.title +
                  ' · ' +
                  film.duration +
                  (solved ? ' · Aufgabe gelöst' : ' · 10 XP')
                }
                onClick={() => begin({ film: id, pathLesson: l })}
              >
                <span className="disc">
                  <Play fill="currentColor" size={29} />
                  {solved && (
                    <b>
                      <Check size={15} strokeWidth={4} />
                    </b>
                  )}
                </span>
                <span className="caption">
                  <small>
                    Video · {film.duration} · {solved ? 'Gelöst' : '10 XP'}
                  </small>
                  <strong>{pathTitle(film.title)}</strong>
                </span>
              </button>
            )
          }
          const done = data.done[l.id],
            now = i === current
          return (
            <button
              key={l.id}
              ref={arrive}
              style={position}
              className={'step ' + (now ? 'now' : done ? 'done' : 'later') + side}
              onClick={() => lesson(l)}
              aria-current={now ? 'step' : undefined}
              aria-label={
                'Lektion ' +
                (i + 1) +
                ' ' +
                l.title +
                (done ? ', geschafft' : now ? ', starten' : ', direkt üben')
              }
            >
              <span className="disc">
                {now ? (
                  <Star size={36} fill="white" strokeWidth={2.6} />
                ) : done ? (
                  <Check size={34} strokeWidth={4} />
                ) : (
                  <BookOpen size={27} strokeWidth={2.6} />
                )}
              </span>
              <span className="caption">
                <span>
                  <small>{l.advanced ? 'Vertiefung ' + l.advanced : 'Lektion ' + (i + 1)}</small>
                  <strong>{pathTitle(l.title)}</strong>
                </span>
                {now && (
                  <span className="play">
                    <Play size={16} fill="white" />
                  </span>
                )}
              </span>
            </button>
          )
        })}
        <button
          ref={arrive}
          className={'step final ' + (count === total ? 'won' : '')}
          onClick={() => (count === total ? (next ? show(next) : go(4)) : setModal('trophy'))}
          style={{ top: length * spaced + 79, '--pos': coords[length] + '%' }}
          aria-label="Lernfeldziel"
        >
          <span className="disc">
            <Trophy size={30} />
          </span>
          <span className="caption">
            {count === total ? (next ? 'Weiterlernen →' : 'Zur Statistik') : 'Lernfeldziel'}
          </span>
        </button>
      </div>
      <button className="secondary wide" onClick={() => go(1)}>
        <List size={20} />
        Alle Lernfelder
      </button>
    </>
  )
}
function App({ account, openPaper, paperOpen }) {
  React.useSyncExternalStore(watchRunCode, runCodeActive)
  const storageKey = account.user ? key + ':account:' + account.user.id : key
  const [{ data, prior, damaged }, setProfile] = useState(() => ({
    data: defaults,
    prior: {},
    damaged: null,
    ...readProfile(storageKey),
  }))
  const [startInArchive] = useState(() => !account.open && !account.error &&
    new URLSearchParams(location.search).get('pruefung') === 'bw')
  // A shared excerpt opens part 2 without changing the learner's saved GAP.
  // Keep the switch local to this visit, even when returning from practice.
  const [archivePart, setArchivePart] = useState(() => startInArchive &&
    new URLSearchParams(location.search).get('auszug') === 's2024' ? 2 : null)
  const displayGap = archivePart ?? data.gap
  const [page, setPage] = useState(account.open ? 5 : startInArchive ? 3 : HOME),
    [session, start] = useState(null),
    [passPanel, setPanel] = useState(0),
    [menu, setMenu] = useState(false),
    [modal, setModal] = useState(null),
    [warning, warn] = useState(false)
  // A round that was cut off when the app was closed
  const [kept, setKept] = useState(null)
  useLayoutEffect(() => {
    if (!session) setKept(keptRound(account.user))
  }, [session])
  const pathReturn = React.useRef(null)
  const videoView = React.useRef(null)
  const view = React.useRef({
    'exam-archive': startInArchive,
    'exam-selection-2': archivePart ? { term: 's2024', subject: 'finanzierung' } : undefined,
  })
  // Where the page was when a round began
  const place = React.useRef(0)
  const back = React.useRef(null)
  useLayoutEffect(() => {
    if (session || back.current === null) return
    window.scrollTo(0, back.current)
    back.current = null
  }, [session])
  const [justOpened, setJustOpened] = useState(!account.open)
  const [launching, setLaunching] = useState(() => shouldLaunch(data, account))
  const [landing, showLanding] = useState(() => !startInArchive && damaged === null && shouldWelcome(data, account))
  const leaveLanding = () => {
    showLanding(false)
    // Fino has already said hello.
    setJustOpened(false)
  }
  const closeLaunch = React.useCallback(() => setLaunching(false), [])
  const [, setDate] = useState(currentHour)
  // Install the launch styles before the dialog's layout effect measures
  // the header. Otherwise the entire moving scene starts and is then stopped.
  useInsertionEffect(() => {
    const root = document.documentElement
    root.classList.remove('starting')
    root.classList.toggle('launching', launching)
    return () => root.classList.remove('launching')
  }, [launching])
  useLayoutEffect(() => {
    const device = window.matchMedia('(prefers-color-scheme: dark)')
    const sync = () => {
      const current = data.theme === 'system' ? (device.matches ? 'dark' : 'light') : data.theme
      document.documentElement.dataset.theme = current
      syncThemeColor(launching)
    }
    sync()
    device.addEventListener('change', sync)
    return () => device.removeEventListener('change', sync)
  }, [data.theme, launching])
  const failed = React.useRef(false)
  useEffect(() => {
    if (damaged !== null) return
    try {
      localStorage.setItem(storageKey, JSON.stringify(data))
      failed.current = false
      warn(false)
    } catch {
      failed.current = true
      warn(true)
    }
  }, [data, storageKey, damaged])
  useEffect(() => {
    // Another tab may have saved progress. Adopt it, or the next change here would overwrite it.
    const adopt = () => {
      if (failed.current) return
      const saved = readProfile(storageKey)
      if (!saved) return
      setProfile((p) => {
        if (saved.damaged !== null)
          return p.damaged === saved.damaged ? p : { ...p, damaged: saved.damaged }
        return p.damaged === null && JSON.stringify(p.data) === JSON.stringify(saved.data)
          ? p
          : { ...saved, prior: p.prior }
      })
    }
    const changed = (e) => {
      if (e.key === storageKey) adopt()
    }
    // Suspended tabs can miss storage events.
    const visible = () => {
      if (document.hidden) return
      adopt()
    }
    window.addEventListener('storage', changed)
    window.addEventListener('pageshow', visible)
    document.addEventListener('visibilitychange', visible)
    return () => {
      window.removeEventListener('storage', changed)
      window.removeEventListener('pageshow', visible)
      document.removeEventListener('visibilitychange', visible)
    }
  }, [storageKey])
  useEffect(() => {
    // Align the existing date check with the wall clock, including when returning from standby.
    let tick
    const sync = () => {
      clearTimeout(tick)
      if (document.hidden) return
      setDate(currentHour())
      tick = setTimeout(sync, 60000 - Date.now() % 60000)
    }
    sync()
    window.addEventListener('pageshow', sync)
    document.addEventListener('visibilitychange', sync)
    const close = (e) => {
      if (e.key === 'Escape') setMenu(false)
    }
    window.addEventListener('keydown', close)
    return () => {
      clearTimeout(tick)
      window.removeEventListener('pageshow', sync)
      document.removeEventListener('visibilitychange', sync)
      window.removeEventListener('keydown', close)
    }
  }, [])
  const sync = useProgressSync({
    account, data, profileKey: storageKey,
    busy: paperOpen || !!modal || (!!session && !session.finished), damaged: damaged !== null || warning, setProfile,
  })
  const update = (values) => {
    // The result screen is already safe to reconcile, even if the learner closes the phone here.
    if (session && values.results) start((current) => current === session ? { ...current, finished: true } : current)
    setProfile((p) => ({ ...p, data: { ...p.data, ...values }, prior: values.days ? p.data.days : p.prior }))
  }
  // Only a confirmed restore or reset may replace an unreadable local profile.
  const replaceProfile = (data, origin) => {
    // A restore or reset is local. Never replace another device's work with an old file.
    if (sync?.mode === 'on' && origin === 'guest') sync.importGuest()
    else if (sync?.mode === 'on' || sync?.mode === 'off') sync.stop?.(true)
    dropRound(account.user)
    setKept(null)
    setProfile({ data, prior: {}, damaged: null })
  }
  const go = (i, panel = 0) => {
    setJustOpened(false)
    if (i === 8) setPanel(panel)
    if (i !== page) {
      view.current = {}
      setArchivePart(null)
    }
    if (i === 2 && (panel === 'films' || panel === 'games')) view.current['practice-mode'] = panel
    setPage(i)
    setMenu(false)
    setModal(null)
    start(null)
    window.scrollTo(0, 0)
  }
  useBack(page !== HOME, () => go(HOME), true)
  useBack(menu, () => setMenu(false))
  // Opened from the help page
  useBack(landing && page !== HOME, () => showLanding(false))
  const f = findField(data.view[data.gap])
  const show = (field, completed) => {
    if (session) pathReturn.current = { completed }
    update({ gap: field.gap, view: { ...data.view, [field.gap]: field.lf } })
    go(0)
  }
  const begin = (cfg) => {
    if (cfg.game === 'run') {
      if (!canRun(data, day().slice(0, 7))) return go(8)
      for (const name of runModels) preload(modelUrl(name), { as: 'fetch', crossOrigin: 'anonymous' })
    }
    setJustOpened(false)
    if (!data.introduced) update({ introduced: true })
    setModal(null)
    if (!session) place.current = window.scrollY
    // Keep the initiating panel on a retry. The saved round only contains learning data.
    start((prev) => ({ ...cfg, returnPanel: cfg.returnPanel ?? prev?.returnPanel, seq: (prev?.seq || 0) + 1 }))
    window.scrollTo(0, 0)
  }
  // Another tab may have finished it.
  const resume = () => {
    const round = keptRound(account.user)
    if (round) begin(round)
    else setKept(null)
  }
  const lesson = (l) => setModal(l)
  const quick = () =>
    begin({
      title: 'Schnellübung · GAP ' + data.gap,
      qs: sample(questionsByGap[data.gap], 5),
    })
  const ctx = {
    account: sync ? { ...account, sync } : account,
    justOpened,
    videoView,
    view,
    pathReturn,
    openPaper,
    paperOpen,
    setLaunching,
    showLanding,
    passPanel,
    go,
    data,
    f,
    show,
    lesson,
    quick,
    update,
    replaceProfile,
    kept,
    resume,
    hasDamage: damaged !== null,
    begin,
    modal,
    setModal,
  }
  const Page = [MapPath, Pages, Practice, Exam, Stats, SettingsPage, Help, School, Pass, Home][page]
  const onHome = page === HOME
  if (session) {
    const Activity = session.game ? Game : session.film ? Film : session.vault ? Vault : Session
    return (
      <RewardContext.Provider value={{ prior, update }}>
        <Activity
          key={session.seq}
          {...ctx}
          session={session}
          exit={(next) => {
            if (next === 'resume-later') return go(HOME)
            // School sessions (and their error rounds) can be resumed from Home.
            if (next === 'school' && page !== 7) return go(7)
            if (session.pathLesson) pathReturn.current = { clip: session.film }
            go(page)
            // Videos find their own way back.
            if (!session.film) back.current = place.current
            if (session.pathLesson && next === 'lesson') setModal(session.pathLesson)
            if (session.returnPanel) setModal(session.returnPanel)
          }}
        />
        {modal?.coach && <Modal {...ctx} />}
      </RewardContext.Provider>
    )
  }
  if (landing)
    return (
      <Covered value={launching}>
        {launching && <BrandLaunch close={closeLaunch} />}
        <Landing {...{ data, update, go, show, setModal }} close={leaveLanding} />
      </Covered>
    )
  return (
    <Covered value={launching}>
      {launching && <BrandLaunch close={closeLaunch} />}
      <Sidebar {...{ page, go, menu, setMenu }} />
      <div className="shell" inert={menu}>
        <Top {...{ data, go, menu, setMenu }} />
        {warning && (
          <div role="alert">
            Speichern im Browser nicht möglich. Dein Fortschritt gilt nur für diese Sitzung.
          </div>
        )}
        <div className="layout">
          <main key={page} className="page-enter">
            {damaged !== null && <DamagedProgress raw={damaged} settings={page === 5 ? null : () => go(5)} />}
            {onHome && sync?.mode === 'ask' && <SyncOffer sync={sync} />}
            {!onHome && (
              <div className="heading between">
                {page === 1 ? <CatalogHeading data={data} /> : <h1>{page === 0 ? 'Dein Lernpfad' : tabs[page][0]}</h1>}
                {[0, 2, 3].includes(page) && (
                  <GapSwitch
                    gap={displayGap}
                    change={(gap) => {
                      setJustOpened(false)
                      if (archivePart) setArchivePart(gap)
                      else update({ gap })
                    }}
                  />
                )}
              </div>
            )}
            <RewardContext.Provider value={{ prior, update }}>
              <Page
                key={Page === Pass ? 'pass-' + passPanel : onHome || Page === SettingsPage ? page : displayGap}
                {...ctx}
                {...(Page === Exam && { gap: displayGap, onLeaveArchive: () => setArchivePart(null) })}
              />
            </RewardContext.Provider>
          </main>
          {!onHome && <Right {...ctx} page={page} />}
        </div>
      </div>
      {modal && (
        <RewardContext.Provider value={{ prior, update }}>
          <Modal {...ctx} />
        </RewardContext.Provider>
      )}
    </Covered>
  )
}
function Bankly() {
  const account = useAccount()
  // Keep the private desk outside the keyed profile. An expired login must
  // immediately hide the old profile, but needn't destroy an open local exam.
  const [paper, setPaper] = useState(null)
  const owner = account.user?.id ?? null
  const detached = !!(paper?.owner && !owner && account.expired)
  const changed = !!paper && paper.owner !== owner && !detached
  useEffect(() => {
    if (changed) setPaper(null)
  }, [changed])
  if (!account.ready)
    return (
      <div className="account-loading" role="status">
        <img src="/mark.svg" width="48" alt="" />
        Bankly lädt …
      </div>
    )
  return (
    <>
      {!detached && (
        <App key={owner ?? 'guest'} account={account} paperOpen={!!paper}
          openPaper={exam => setPaper({ owner, exam })} />
      )}
      {paper && !changed && (
        <PastExams paper={paper.exam} detached={detached} close={() => setPaper(null)} />
      )}
    </>
  )
}
prepareOffline()
createRoot(document.getElementById('root')).render(
  <Rescue>
    <Bankly />
  </Rescue>,
)
