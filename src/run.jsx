import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  ArrowUp,
  BookOpen,
  Check,
  Heart,
  Magnet,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Shirt,
  Sparkles,
  Star,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import { deck, learned, pool, recall, runFields } from './blitz'
import { recentQuestions } from './run-deck'
import { runAsset } from './run-assets'
import { COIN_STAR, Course, hint, LANE, LEGS, powers, VAULT } from './run-course'
import { route, RUN_XP } from './run-route'
import { loadModels, Stage } from './run-scene'
import { hats } from './run-hats'
import { inside, play, quiet } from './run-sound'
import { grades } from './run-grades'
import { called, guess, Tuner } from './run-tune'
import { GapSwitch } from './home'
import { day, findField, label, lessons, plural, sample } from './model'
import { Earned } from './pass'
import { Bolt } from './art'
import { useBack } from './back'
import './run.css'

const calm = matchMedia('(prefers-reduced-motion: reduce)')
const number = new Intl.NumberFormat('de-DE')
const soft = (text) => text.replaceAll('\u00ad', '')
let models = null
const places = route.map(({ at, name }) => at + ' ' + name)
const powerIcons = { shield: ShieldCheck, magnet: Magnet }

const hints = {
  jump: [ArrowUp, 'Spring!'],
  duck: [ArrowDown, 'Rutsch!'],
  left: [ArrowLeft, 'Nach links!'],
  right: [ArrowRight, 'Nach rechts!'],
}
function snapshot(c, first, previous) {
  const { hearts, coins, multiplier: times, passed, asked: gate, mayRush: rush, fast } = c
  const lane = Math.round(c.x / LANE) + 1
  const shield = !!c.active.shield
  const left = (name) => (c.active[name] > c.time ? Math.ceil(c.active[name] - c.time) : 0)
  const magnet = left('magnet')
  const double = left('double')
  const arrow = first ? hint(c) : null
  // Answers are appended once at each gate. Avoid allocating the HUD and its
  // list of marks on every animation frame between two visible changes.
  if (
    previous && previous.hearts === hearts && previous.coins === coins && previous.times === times &&
    previous.passed === passed && previous.marks.length === c.answers.length && previous.lane === lane &&
    previous.gate === gate && previous.rush === rush && previous.fast === fast && previous.shield === shield &&
    previous.magnet === magnet && previous.double === double && previous.hint === arrow
  ) return previous
  return {
    hearts, coins, times, passed,
    marks: c.answers.map((a) => (a.ok ? 'good' : 'bad')),
    lane, gate, rush, fast, shield, magnet, double, hint: arrow,
  }
}
function Coin({ size = 22 }) {
  return (
    <svg className="run-coin" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="13" r="10.5" fill="#d98a06" />
      <circle cx="12" cy="11.5" r="10.5" fill="#ffc928" />
      <path
        d="M15.8 7.7a5 5 0 1 0 0 7.6M6.8 10.3h6m-6 2.7h5.2"
        stroke="#9a5b00"
        strokeWidth="1.9"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  )
}
function Hearts({ n }) {
  return (
    <span className="run-hearts" role="img" aria-label={plural(n, 'Herz', 'Herzen')}>
      {[0, 1, 2].map((i) => (
        <Heart key={i} className={i < n ? '' : 'lost'} fill="currentColor" />
      ))}
    </span>
  )
}

export default function Run({ data, update, exit, go, setModal, session }) {
  const canvas = useRef(null)
  const stage = useRef(null)
  const course = useRef(null)
  const mode = useRef('load')
  const [view, setView] = useState('load')
  const [hud, setHud] = useState(null)
  const [count, setCount] = useState(3)
  const [toast, setToast] = useState(null)
  const [card, setCard] = useState(null)
  const [result, setResult] = useState(null)
  const [lf, setLf] = useState(session.lf || 0)
  const [reason, setReason] = useState('')
  const [attempt, setAttempt] = useState(0)
  // "Loslaufen" was pressed while the game was still loading.
  const [wish, setWish] = useState(false)
  const wished = useRef(0)
  const settings = data.runner
  const { gap } = data
  const sound = !settings.mute
  const fields = useMemo(() => runFields(gap), [gap])
  const chosen = fields.includes(lf) ? lf : 0
  const live = useRef({})
  const change = (to) => {
    if (to !== mode.current) since.current = performance.now()
    mode.current = to
    setView(to)
  }
  const later = useRef([])
  const wait = (fn, ms) => later.current.push(setTimeout(fn, ms))
  const say = (text, kind, more) => {
    const key = Math.random()
    setToast({ text, kind, more, key })
    wait(() => setToast((t) => (t?.key === key ? null : t)), more ? 2300 : 1250)
  }
  const since = useRef(0)
  // Ignores a second tap that was still meant for the previous screen.
  const tooSoon = (ms) => performance.now() - since.current < ms
  const setting = (more) => update({ runner: { ...settings, ...more } })
  function quality(level) {
    const { level: _, ...rest } = settings
    update({ runner: level === undefined ? rest : { ...rest, level } })
    live.current.tune(level)
  }

  function finish() {
    const c = course.current
    if (c.saved) return
    c.saved = true
    const key = day()
    const record = 'run-' + gap
    const old = data.arcade[record]
    const xp = c.xp
    const top = settings.best > 0 && c.coins > settings.best
    update({
      arcade: { ...data.arcade, [record]: { count: (old?.count || 0) + 1, best: Math.max(xp, old?.best || 0) } },
      days: xp ? { ...data.days, [key]: (data.days[key] || 0) + xp } : data.days,
      flash: recall(data.flash, c.answers),
      runner: {
        ...settings,
        recent: recentQuestions(settings.recent, c.seen),
        best: Math.max(c.coins, settings.best || 0),
        coins: (settings.coins || 0) + c.coins,
      },
    })
    const missed = c.answers.filter((a) => !a.ok).map((a) => a.q)
    setResult({
      done: c.phase === 'done',
      stars: c.stars,
      coins: c.coins,
      right: c.right,
      asked: c.passed,
      stage: places[c.stage],
      left: LEGS - c.passed,
      top,
      xp,
      missed,
    })
  }
  const saved = useRef(null)
  saved.current = settings
  const first = ![1, 2].some((n) => data.arcade['run-' + n])
  Object.assign(live.current, { finish, sound, first })

  function handle(e) {
    const c = course.current
    const { sound } = live.current
    stage.current?.react(e)
    // Both stone bridges are open to the sky.
    inside(c.passages.some((p) => p.kind !== 'bridge' && c.z > p.from && c.z < p.to))
    if (e.type === 'hurt' || e.type === 'block') play({ van: 'horn', tram: 'bell' }[e.item.type] || 'crash', sound)
    if (e.type === 'ask') setToast(null)
    if (e.type === 'right') {
      play('right', sound)
      say(e.heart ? 'Richtig! Ein Herz zurück' : ['Richtig!', 'Genau!', 'Stark!', 'Sitzt!'][c.right % 4], 'right')
      return
    }
    if (e.type === 'wrong') {
      play('wrong', sound)
      setCard({ gate: e.gate })
      wait(() => change('explain'), calm.matches ? 0 : 500)
      return
    }
    if (e.type === 'chance') {
      const options = sample([0, 1, 2])
      setCard({ q: e.q, options, picked: null })
      wait(() => change('chance'), mode.current === 'explain' ? 0 : 650)
      return
    }
    if (e.type === 'done' || e.type === 'over') {
      play(e.type, sound)
      live.current.finish()
      wait(() => change('end'), e.type === 'done' && !calm.matches ? 3000 : 250)
      return
    }
    if (e.type === 'power') e.power === 'heart' ? say('Ein Herz zurück', 'power') : say(powers[e.power][0], 'power', powers[e.power][1])
    if (e.type === 'block') say('Einlagensicherung hat gehalten', 'power')
    if (e.type === 'revive') say('Weiter geht’s!', 'right')
    play(e.type === 'land' ? '' : e.type, sound)
  }

  // Load the models once, then draw until the game is left.
  useEffect(() => {
    let gone = false
    let frame = 0
    let last = 0
    let shown = null
    let tuner = null
    let dark = 0
    let shape = null
    let slow = 0
    // The renderer belongs to this attempt even while open() is still waiting for pictures.
    let owned = null
    function close() {
      if (gone) return
      gone = true
      cancelAnimationFrame(frame)
      clearTimeout(slow)
      box.removeEventListener('webglcontextrestored', restored)
      later.current.forEach(clearTimeout)
      removeEventListener('resize', onResize)
      owned?.dispose()
      owned = stage.current = null
      live.current.info = live.current.tune = null
      quiet()
    }
    const fail = (why) => {
      if (gone || mode.current === 'fail') return
      // The first prompt may be visible before any gate counts. A later
      // failure can also preempt the frame that saves an 'over' event.
      const c = course.current
      if (!c?.answers.length) live.current.remember()
      else if (!c.saved) {
        if (c.phase !== 'done') c.phase = 'over'
        live.current.finish()
      }
      close()
      setReason(why)
      change('fail')
    }
    const onResize = () => {
      if (stage.current !== owned) return
      stage.current?.resize()
      if (mode.current === 'pause') stage.current?.frame(0)
    }
    const setLevel = (...how) => stage.current?.setLevel(...how)
    // Builds the picture. This happens again if the browser took the graphics away in the meantime.
    let work = null
    async function build() {
      const old = stage.current
      if (!old) fresh()
      const s = new Stage(canvas.current, shape, { calm: calm.matches, level: saved.current.level })
      owned = s
      const auto = saved.current.level === undefined
      tuner = new Tuner(setLevel, s.level, !auto)
      s.setLevel(s.level, tuner.soft)
      // Query the chip once per context. A synchronous WebGL query during a pause
      // can block the menu while the renderer finishes pending frames.
      const gl = s.renderer.getContext()
      const device = s.software ? 'ohne Grafikchip' : called(gl)
      live.current.info = () => {
        return [
          grades[s.level + 1][1],
          `${s.canvas.width} × ${s.canvas.height} Bildpunkte`,
          tuner.rate && `${Math.round(1000 / tuner.rate)} Bilder/s`,
          device,
        ].filter(Boolean).join(' · ')
      }
      live.current.tune = (level) => {
        tuner = new Tuner(setLevel, level ?? guess(s.renderer.getContext()), level !== undefined)
        setLevel(tuner.level, tuner.soft, level === undefined)
        if (mode.current === 'pause') s.frame(0)
      }
      try {
        await s.open(course.current)
      } catch (error) {
        if (gone) return
        if (s !== owned) return work
        console.error(error)
        throw Object.assign(new Error('Bilder fehlen'), { why: 'net' })
      }
      // The browser took the graphics away while loading: the next attempt is already on its way.
      if (gone) return
      if (s !== owned) return work
      // A phone can turn while the first scene or a restored one is loading.
      s.resize()
      if (old) s.view = old.view
      s.wear(saved.current.hat)
      stage.current = s
    }
    function restored() {
      // The graphics are back, so the limit of five seconds in tick() ends. Building may take longer on a busy device.
      dark = Infinity
      owned?.dispose()
      owned = null
      work = build()
      work.then(() => {
        if (gone) return
        dark = 0
        if (mode.current === 'pause') stage.current?.frame(0)
      }, (error) => fail(error.why || '3d'))
    }
    function tick(now) {
      frame = requestAnimationFrame(tick)
      const s = stage.current
      const c = course.current
      const ms = now - last
      // The menu and results need less work once their entrance has finished.
      // Keep input, countdown and the entire run at the display's own cadence.
      const idle = mode.current !== 'run' && mode.current !== 'count' && !wished.current &&
        !s.stopped && s.complete && now - since.current > 2400
      if (idle && ms < 32) return
      last = now
      const dt = Math.min(0.05, ms / 1000)
      if (s.stopped) {
        // Without graphics the run waits. If they do not come back, it is at least counted.
        if (!dark) {
          dark = now
          live.current.pause()
        }
        if (now - dark > 5000 && mode.current !== 'fail') {
          fail('3d')
        }
        return
      }
      if (mode.current === 'run') {
        for (let left = dt * s.pace; left > 0 && c.phase === 'run'; left -= 1 / 90) c.step(Math.min(left, 1 / 90))
        if (!s.building && c.phase === 'run') tuner.frame(ms, s.calmly, s.busy)
        const next = snapshot(c, live.current.first, shown)
        if (next !== shown) {
          shown = next
          setHud(next)
        }
      }
      if (mode.current !== 'pause' && c.phase !== 'run' && c.y > 0) c.fall(dt)
      if (c.events.length) for (const e of c.events.splice(0)) handle(e)
      // A deliberately throttled menu is not evidence that the game runs slowly.
      if (mode.current === 'menu' && !idle && s.auto && !s.painted && !s.building) tuner.frame(ms, true, s.busy)
      // The last shaders are only waited for as long as somebody has patience.
      if (mode.current === 'menu' && wished.current && (s.complete || now - wished.current > 9000)) live.current.start()
      if (mode.current !== 'pause') s.frame(dt)
    }
    const box = canvas.current
    box.addEventListener('webglcontextrestored', restored)
    slow = setTimeout(() => mode.current === 'load' && fail('net'), 25000)
    const request = (models ??= loadModels())
    Promise.all([
      request,
      document.fonts.load('900 40px "Nunito"', 'Äß€').catch(() => null),
    ])
      .then(
        ([loaded]) => {
          shape = loaded
          return gone || build()
        },
        (error) => {
          if (models === request) models = null
          if (gone) return
          console.error(error)
          fail('net')
        },
      )
      .then(() => {
        clearTimeout(slow)
        if (gone || !stage.current || mode.current === 'fail') return
        addEventListener('resize', onResize)
        frame = requestAnimationFrame((now) => {
          last = now
          tick(now)
          // A run requested during loading still takes precedence.
          if (session.wardrobe && !wished.current) {
            stage.current.view = 'shop'
            change('shop')
          } else change('menu')
        })
      })
      .catch((error) => {
        console.error(error)
        fail(error.why || '3d')
      })
    return close
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt])

  function fresh(recent = settings.recent) {
    course.current = new Course({ next: deck(gap, chosen, data.flash, recent), calm: !!settings.calm })
    canvas.current.course = course.current
  }
  function prepare(recent) {
    fresh(recent)
    stage.current.attach(course.current)
    inside(false)
    stage.current.view = 'menu'
    stage.current.snap = true
    setResult(null)
    setHud(null)
    setCard(null)
    setToast(null)
  }
  function countdown() {
    change('count')
    setCount(3)
    play('count', sound)
    stage.current.view = 'run'
    wait(() => (setCount(2), play('count', sound)), 600)
    wait(() => (setCount(1), play('count', sound)), 1200)
    wait(() => {
      play('go', sound)
      setHud(snapshot(course.current, live.current.first))
      change('run')
    }, 1800)
  }
  function start() {
    if (mode.current === 'load' || (mode.current === 'menu' && !wished.current && !stage.current.complete)) {
      wished.current = performance.now()
      return setWish(true)
    }
    wished.current = 0
    setWish(false)
    prepare()
    stage.current.snap = false
    countdown()
    if (!data.introduced) update({ introduced: true })
  }
  live.current.start = start
  function leaveShop() {
    stage.current.wear(settings.hat)
    stage.current.view = 'menu'
    change('menu')
  }
  const pause = () => {
    if (mode.current === 'count') {
      later.current.forEach(clearTimeout)
      change('pause')
    } else if (mode.current === 'run' && course.current.phase === 'run') change('pause')
  }
  live.current.pause = pause
  live.current.remember = () => {
    // Keep displayed prompts if the tab or renderer is lost, without
    // scoring an unfinished run.
    const c = course.current
    if (c && !c.saved && c.seen.length && c.seen.at(-1) !== settings.recent?.at(-1)) {
      setting({ recent: recentQuestions(settings.recent, c.seen) })
    }
  }
  function toMenu() {
    const c = course.current
    // A gate prompt or the rescue question can be visible before the first
    // answer. Only those prompts should rest, with no score for an early exit.
    let recent = settings.recent
    if (!c.passed && !c.saved && c.seen.length) {
      recent = recentQuestions(recent, c.seen)
      setting({ recent })
    }
    prepare(recent)
    change('menu')
  }
  function stop() {
    // A run without a single gate does not count.
    if (!course.current.passed) return toMenu()
    course.current.stop('over')
    change('run')
  }
  function onward() {
    if (tooSoon(700)) return
    const c = course.current
    c.after()
    if (c.phase === 'run') change('run')
  }
  function rescue(i) {
    if (card.picked !== null || tooSoon(400)) return
    setCard({ ...card, picked: i })
    const ok = card.options[i] === 0
    play(ok ? 'right' : 'wrong', sound)
    if (ok)
      wait(() => {
        if (course.current.phase !== 'chance') return
        course.current.revive(true)
        change(document.hidden || !document.hasFocus() ? 'pause' : 'run')
      }, 900)
  }

  useEffect(() => {
    const keys = {
      ArrowLeft: (c) => c.steer(-1),
      KeyA: (c) => c.steer(-1),
      ArrowRight: (c) => c.steer(1),
      KeyD: (c) => c.steer(1),
      ArrowUp: (c) => c.jump(),
      KeyW: (c) => c.jump(),
      Space: (c) => c.jump(),
      ArrowDown: (c) => c.duck(),
      KeyS: (c) => c.duck(),
      Digit1: (c) => c.go(-1),
      Digit2: (c) => c.go(0),
      Digit3: (c) => c.go(1),
    }
    function press(e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (e.code === 'Escape') {
        e.preventDefault()
        return e.repeat || live.current.escape()
      }
      if (e.code === 'KeyP') return e.repeat || (mode.current === 'pause' ? live.current.escape() : live.current.pause())
      if (mode.current !== 'run' || !keys[e.code]) return
      // The space bar presses the button that has the focus.
      if (e.code === 'Space' && e.target.closest?.('button')) return
      e.preventDefault()
      if (!e.repeat) keys[e.code](course.current)
    }
    const leave = () => {
      live.current.pause()
      live.current.remember()
    }
    const hide = () => document.hidden && leave()
    addEventListener('keydown', press)
    addEventListener('blur', leave)
    document.addEventListener('visibilitychange', hide)
    return () => {
      removeEventListener('keydown', press)
      removeEventListener('blur', leave)
      document.removeEventListener('visibilitychange', hide)
    }
  }, [])
  // The page behind the game must not scroll or react.
  useEffect(() => {
    document.documentElement.classList.add('running')
    return () => document.documentElement.classList.remove('running')
  }, [])
  // Escape and the browser's back button always go one step back.
  function back() {
    const at = mode.current
    if (['run', 'count'].includes(at)) pause()
    else if (at === 'explain') onward()
    else if (at === 'shop') leaveShop()
    else if (at === 'pause' || at === 'chance') tooSoon(600) || stop()
    else exit()
  }
  // On the keyboard Escape opens and closes the break.
  live.current.escape = () => (mode.current === 'pause' ? countdown() : back())
  useBack(true, back)

  const touch = useRef(null)
  const down = (e) => {
    if (mode.current !== 'run') return
    e.currentTarget.setPointerCapture(e.pointerId)
    touch.current = { id: e.pointerId, x: e.clientX, y: e.clientY, far: 22, used: false }
  }
  const moved = (e) => {
    const t = touch.current
    if (!t || e.pointerId !== t.id) return
    const dx = e.clientX - t.x
    const dy = e.clientY - t.y
    if (Math.max(Math.abs(dx), Math.abs(dy)) < t.far) return
    const c = course.current
    if (Math.abs(dx) > Math.abs(dy)) c.steer(Math.sign(dx))
    else if (dy < 0) c.jump()
    else c.duck()
    // One long swipe may contain a second move, but only after a clearly longer way.
    Object.assign(t, { x: e.clientX, y: e.clientY, far: 70, used: true })
  }
  const up = (e) => {
    const t = touch.current
    touch.current = null
    if (!t || t.used || e.type === 'pointercancel' || mode.current !== 'run') return
    // A tap points at a gate while a question is open and at a direction otherwise.
    const c = course.current
    const third = Math.min(2, Math.floor((e.clientX / innerWidth) * 3)) - 1
    if (c.asked) c.go(third)
    else if (third) c.steer(third)
    else if (hud?.hint === 'duck' || e.clientY > innerHeight * 0.8) c.duck()
    else c.jump()
  }

  const gate = hud?.gate
  const record = data.arcade['run-' + gap]
  const playing = ['run', 'count', 'explain', 'chance', 'pause'].includes(view)
  return (
    <main className={'lauf ' + view}>
      <canvas
        ref={canvas}
        aria-label="3D-Laufspiel. Steuere Fino mit den Pfeiltasten oder durch Wischen."
        role="img"
        onPointerDown={down}
        onPointerMove={moved}
        onPointerUp={up}
        onPointerCancel={up}
        onContextMenu={(e) => e.preventDefault()}
      />
      {view === 'load' && <div className="run-load" />}
      {playing && hud && (
        <div className="run-hud" inert={view !== 'run'}>
          <div className="run-bar">
            <button className="run-round" aria-label="Pause" onClick={pause}>
              <Pause fill="currentColor" />
            </button>
            <Hearts n={hud.hearts} />
            <span className="run-way" role="img" aria-label={'Tor ' + hud.passed + ' von ' + LEGS}>
              {Array.from({ length: LEGS }, (_, i) => (
                <i key={i} className={hud.marks[i] ?? ''} />
              ))}
              <b key={hud.passed} className={hud.passed ? 'counted' : ''}>
                {hud.passed}/{LEGS}
              </b>
            </span>
            <span className="run-money">
              <Coin />
              {number.format(hud.coins)}
              {hud.times > 1 && <b key={hud.times}>×{hud.times}</b>}
            </span>
          </div>
          <div className="run-powers">
            {['shield', 'magnet', 'double'].map((name) => {
              const Icon = powerIcons[name]
              return (
                !!hud[name] && (
                  <span key={name} className={name}>
                    {Icon ? <Icon /> : <b>×2</b>}
                    {name !== 'shield' && hud[name] + ' s'}
                  </span>
                )
              )
            })}
          </div>
          {gate && !gate.done && (
            <section className="run-ask" key={gate.z} aria-live="polite">
              <h2>{gate.q.prompt}</h2>
              <div style={{ '--long': Math.max(6, ...gate.options.flatMap((o) => o.split(/[ \u00ad-]/).map((w) => w.length))) }}>
                {gate.options.map((text, i) => (
                  <button
                    key={text}
                    className={'lane' + i + (i === hud.lane ? ' here' : '')}
                    aria-pressed={i === hud.lane}
                    onPointerDown={() => course.current.go(i - 1)}
                    onClick={() => course.current.go(i - 1)}
                  >
                    {text}
                  </button>
                ))}
              </div>
              <button className={'run-rush' + (hud.fast ? ' fast' : '')} disabled={!hud.rush} onClick={() => course.current.sprint(true)}>
                <ArrowUp strokeWidth={3.5} /> {hud.fast ? 'Sprint! 15 statt 10 Münzen' : 'Schon sicher? Sprint!'}
              </button>
            </section>
          )}
        </div>
      )}
      {view === 'run' && hud?.hint && !toast && <Hint {...{ hint: hud.hint }} key={hud.hint} />}
      {toast && view === 'run' && (
        <strong key={toast.key} className={'run-toast ' + toast.kind} role="status">
          {toast.text}
          {toast.more && <small>{toast.more}</small>}
        </strong>
      )}
      {view === 'count' && (
        <strong key={count} className="run-count" aria-hidden="true">
          {count}
        </strong>
      )}
      {(view === 'load' || view === 'menu') && (
        <Menu
          {...{ data, update, gap, fields, chosen, setLf, start, exit, setting, sound, record, wish, loading: view === 'load' }}
          shop={() => ((stage.current.view = 'shop'), change('shop'))}
        />
      )}
      {view === 'shop' && (
        <Shop
          {...{ settings, setting, sound }}
          tryOn={(name) => stage.current.wear(name)}
          close={leaveShop}
        />
      )}
      {view === 'explain' && card?.gate && (
        <div className="run-sheet">
          <section
            className="run-card"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="run-why"
            aria-describedby="run-no run-pair run-because"
          >
            <small className="run-no" id="run-no">
              <X strokeWidth={3} /> Leider falsch
            </small>
            <h2 id="run-why">{card.gate.q.prompt}</h2>
            <p className="run-pair" id="run-pair">
              <s>
                <span className="run-quiet">Deine Antwort: </span>
                {card.gate.options[card.gate.chosen]}
              </s>
              <b>
                <Check strokeWidth={3} /> <span className="run-quiet">Richtig: </span>
                {card.gate.options[card.gate.right]}
              </b>
            </p>
            <p id="run-because">{card.gate.q.explanation}</p>
            <button className="primary wide" autoFocus onClick={onward}>
              {course.current.hearts > 0 ? 'Weiterlaufen' : 'Weiter'} <ArrowRight size={19} />
            </button>
          </section>
        </div>
      )}
      {view === 'chance' && card?.q && (
        <div className="run-sheet">
          <section className="run-card" role="alertdialog" aria-modal="true" aria-labelledby="run-again run-chance">
            <small className="run-again" id="run-again">
              <Heart fill="currentColor" /> Zweite Chance
            </small>
            <h2 id="run-chance" tabIndex={-1} ref={focus}>
              {card.q.prompt}
            </h2>
            <div className="run-options">
              {card.options.map((o, i) => (
                <button
                  key={o}
                  disabled={card.picked !== null}
                  className={card.picked === null ? '' : o === 0 ? 'right' : i === card.picked ? 'wrong' : ''}
                  onClick={() => rescue(i)}
                >
                  {soft(card.q.options[o])}
                </button>
              ))}
            </div>
            {card.picked === null ? (
              <p>Eine neue Frage für ein Herz. Sie zählt nicht als Tor.</p>
            ) : card.options[card.picked] === 0 ? (
              <p role="status">Richtig! Fino rappelt sich auf.</p>
            ) : (
              <>
                <p role="status">{card.q.explanation}</p>
                <button
                  className="primary wide"
                  autoFocus
                  onClick={() => {
                    course.current.revive(false)
                    change('run')
                  }}
                >
                  Zur Auswertung <ArrowRight size={19} />
                </button>
              </>
            )}
          </section>
        </div>
      )}
      {view === 'pause' && (
        <div className="run-sheet">
          <section className="run-card" role="dialog" aria-label="Pause">
            <h2>Pause</h2>
            <div className="run-keys">
              <Keys />
            </div>
            <button className="primary wide" autoFocus onClick={countdown}>
              <Play size={19} fill="currentColor" /> Weiterlaufen
            </button>
            <button className="secondary wide" onClick={() => setting({ mute: sound })}>
              {sound ? <Volume2 size={19} /> : <VolumeX size={19} />} Ton {sound ? 'an' : 'aus'}
            </button>
            <Quality {...{ level: settings.level, choose: quality, info: live.current.info?.() }} />
            <button className="secondary wide" onClick={stop}>
              Lauf beenden
            </button>
          </section>
        </div>
      )}
      {view === 'end' && result && (
        <Result {...{ data, go, result, start, exit, setModal }} menu={toMenu} />
      )}
      {view === 'fail' && (
        <div className="run-sheet">
          <section className="run-card" role="alert">
            <h2>{reason === 'net' ? 'Das Spiel lädt nicht' : 'Die 3D-Grafik startet nicht'}</h2>
            <p>
              {reason === 'net'
                ? 'Prüfe deine Internetverbindung und versuche es noch einmal.'
                : 'Lade die Seite neu oder öffne Bankly in einem anderen Browser. Die übrigen Spiele laufen auch ohne 3D-Grafik.'}
            </p>
            {reason === 'net' && (
              <button
                className="primary wide"
                autoFocus
                onClick={() => {
                  wished.current = 0
                  setWish(false)
                  models = null
                  change('load')
                  setAttempt(attempt + 1)
                }}
              >
                <RotateCcw size={19} /> Nochmal versuchen
              </button>
            )}
            <button className={(reason === 'net' ? 'secondary' : 'primary') + ' wide'} autoFocus={reason !== 'net'} onClick={() => exit()}>
              Zurück
            </button>
          </section>
        </div>
      )}
    </main>
  )
}

function Hint({ hint }) {
  const [Icon, text] = hints[hint]
  return (
    <strong className={'run-hint ' + hint} role="status">
      <Icon strokeWidth={3.5} /> {text}
    </strong>
  )
}
const focus = (node) => node?.focus({ preventScroll: true })
function Quality({ level, choose, info }) {
  return (
    <div className="run-quality">
      <span id="run-quality">
        <Sparkles size={18} /> Grafik
      </span>
      <div className="switch" role="group" aria-labelledby="run-quality">
        {grades.map(([n, name]) => (
          <button key={name} aria-pressed={level === n} onClick={() => choose(n)}>
            {name}
          </button>
        ))}
      </div>
      <small>{info}</small>
    </div>
  )
}
const coarse = matchMedia('(pointer: coarse)')
function Keys() {
  return (
    <>
      <b>{coarse.matches ? 'Wisch über den Bildschirm:' : 'Pfeiltasten:'}</b>
      <span>
        <ArrowLeftRight /> Lenken
      </span>
      <span>
        <ArrowUp /> Springen
      </span>
      <span>
        <ArrowDown /> Rutschen
      </span>
    </>
  )
}

function Menu({ data, update, gap, fields, chosen, setLf, start, exit, setting, sound, record, shop, wish, loading }) {
  const all = pool(gap, chosen).length
  const safe = learned(gap, data.flash, chosen)
  return (
    <div className="run-menu">
      <div className="run-menubar">
        <button className="run-round" aria-label="Spiel verlassen" onClick={() => exit()}>
          <X strokeWidth={3} />
        </button>
        <button className="run-money" onClick={shop} disabled={loading} aria-label={'Kleiderschrank, ' + number.format(data.runner.coins || 0) + ' Münzen'}>
          <Shirt size={21} fill="#8d6af0" stroke="#5b36bd" />
          <Coin />
          {number.format(data.runner.coins || 0)}
        </button>
        <button
          className="run-round"
          aria-label="Ton"
          aria-pressed={sound}
          onClick={() => setting({ mute: sound })}
        >
          {sound ? <Volume2 /> : <VolumeX />}
        </button>
      </div>
      <section className="run-start">
        <h1>Fino Run</h1>
        <p>Lauf durch das Tor mit der richtigen Antwort. Nach {LEGS} Toren bist du am Tresor.</p>
        <div className="run-set">
          <GapSwitch gap={gap} change={(n) => update({ gap: n })} />
          <div className="switch" role="group" aria-label="Tempo">
            {[
              [true, 'Ruhig'],
              [false, 'Normal'],
            ].map(([slow, name]) => (
              <button key={name} aria-pressed={!!data.runner.calm === slow} onClick={() => setting({ calm: slow })}>
                {name}
              </button>
            ))}
          </div>
        </div>
        <label className="run-field">
          <span>Thema</span>
          <select value={chosen} onChange={(e) => setLf(fields.find((id) => String(id) === e.target.value) ?? 0)}>
            <option value="0">Alles aus GAP {gap}</option>
            {fields.map((lf) => (
              <option key={lf} value={lf}>
                {lf === 'W' ? label(lf) : 'LF ' + lf + ' · ' + findField(lf).title}
              </option>
            ))}
          </select>
        </label>
        <button className="primary wide" autoFocus onClick={start} aria-disabled={wish}>
          {wish ? <i className="run-wait-ring" /> : <Play size={20} fill="currentColor" />} {wish ? 'Gleich geht’s los …' : 'Loslaufen'}
        </button>
        <p className="run-quiet" role="status">
          {wish ? 'Das Spiel lädt noch und startet dann von selbst.' : ''}
        </p>
        <div className="run-keys">
          <Keys />
        </div>
        <p className="run-stand">
          {record ? 'Rekord ' + number.format(data.runner.best || 0) + ' Münzen · ' : 'Bis ' + RUN_XP + ' XP · '}
          {safe} von {all} Fragen sicher
        </p>
      </section>
    </div>
  )
}

function Shop({ settings, setting, sound, tryOn, close }) {
  const owned = settings.hats || []
  const money = settings.coins || 0
  const [look, choose] = useState(settings.hat || '')
  const [name, price] = hats[look] || []
  const has = !look || owned.includes(look)
  const worn = (settings.hat || '') === look
  const pick = (id) => {
    choose(id)
    tryOn(id)
    play('steer', sound)
    // What Fino already owns is worn right away.
    if (!id || owned.includes(id)) setting({ hat: id })
  }
  return (
    <div className="run-menu">
      <div className="run-menubar">
        <button className="run-round" aria-label="Zurück" onClick={close}>
          <ArrowLeft strokeWidth={3} />
        </button>
        <span className="run-money">
          <Coin />
          {number.format(money)}
        </span>
      </div>
      <section className="run-start run-shop">
        <h1>Kleiderschrank</h1>
        <div>
          {Object.entries(hats).map(([id, [title, cost]]) => (
            <button
              key={id}
              aria-pressed={look === id}
              className={owned.includes(id) ? 'owned' : ''}
              onClick={() => pick(look === id && owned.includes(id) ? '' : id)}
            >
              <img src={runAsset(id + '.webp')} alt="" />
              <strong>{title}</strong>
              <span>
                {owned.includes(id) ? (
                  settings.hat === id ? (
                    <>
                      <Check size={15} strokeWidth={3.5} /> Trägt Fino
                    </>
                  ) : (
                    'Gehört dir'
                  )
                ) : (
                  <>
                    <Coin size={16} /> {number.format(cost)}
                  </>
                )}
              </span>
            </button>
          ))}
        </div>
        {has || worn ? (
          <button className="primary wide" onClick={close}>
            Fertig
          </button>
        ) : (
          <button
            className="primary wide"
            disabled={money < price}
            onClick={() => {
              setting({ coins: money - price, hats: [...owned, look], hat: look })
              play('power', sound)
            }}
          >
            {money < price ? 'Noch ' + number.format(price - money) + ' Münzen' : name + ' kaufen'}
          </button>
        )}
      </section>
    </div>
  )
}

function Result({ data, go, result: r, start, exit, menu, setModal }) {
  const title = r.done ? (r.right >= VAULT ? 'Tresor geknackt!' : 'Im Ziel!') : 'Schluss ' + r.stage
  return (
    <div className="run-menu run-end">
      <section className="run-start">
        <div className="run-stars" role="img" aria-label={r.stars + ' von 3 Sternen'}>
          {[1, 2, 3].map((n) => (
            <Star key={n} className={n <= r.stars ? 'on' : ''} fill="currentColor" />
          ))}
        </div>
        <h1>{title}</h1>
        <div className="run-sums">
          <span>
            <b>
              {r.right} / {r.asked}
            </b>
            Tore richtig
          </span>
          <span>
            <b>
              <Coin size={20} /> {number.format(r.coins)}
            </b>
            {r.top ? 'Neuer Rekord' : 'Münzen'}
          </span>
          <span>
            <b>
              <Bolt size={20} /> +{r.xp}
            </b>
            XP
          </span>
        </div>
        <Earned {...{ data, go, xp: r.xp }} />
        <p className="run-goal">
          {!r.done
            ? r.left
              ? 'Bis zum Tresor ' + (r.left === 1 ? 'fehlt noch ein Tor.' : 'fehlen noch ' + r.left + ' Tore.')
              : 'Alle Tore geschafft. Nur das letzte Stück bis zum Tresor hat gefehlt.'
            : r.stars === 3
              ? 'Drei Sterne. Mehr geht nicht.'
              : r.right < VAULT
                ? 'Für den nächsten Stern brauchst du ' + VAULT + ' richtige Tore.'
                : 'Sammle für den nächsten Stern ' + number.format(COIN_STAR) + ' Münzen. In einer Serie zählt jede Münze mehrfach.'}
        </p>
        <button className="primary wide" autoFocus onClick={start}>
          <RotateCcw size={19} /> Nochmal laufen
        </button>
        <div className="run-pairbtn">
          <button className="secondary" onClick={menu}>
            Thema ändern
          </button>
          <button className="secondary" onClick={() => exit()}>
            Fertig
          </button>
        </div>
        {r.missed.length > 0 && (
          <div className="run-missed">
            <h2>Verpasste Tore</h2>
            <button
              className="secondary wide run-train"
              onClick={() => {
                exit()
                setModal({ gateReview: r.missed.map((q) => q.id) })
              }}
            >
              <RotateCcw size={17} /> Ohne Zeitdruck üben
            </button>
            {r.missed.map((q) => {
              const lesson = lessons.find((l) => l.id === q.lesson)
              return (
                <article key={q.id}>
                  <strong>{q.prompt}</strong>
                  <b>
                    <Check size={17} strokeWidth={3} /> {soft(q.options[0])}
                  </b>
                  <p>{q.explanation}</p>
                  {lesson && (
                    <button
                      onClick={() => {
                        exit()
                        setModal(lesson)
                      }}
                    >
                      <BookOpen size={17} /> {label(lesson.lf)}: {lesson.title}
                    </button>
                  )}
                </article>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
