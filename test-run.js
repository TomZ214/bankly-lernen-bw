import { chromium } from 'playwright-core'
import { BoxGeometry, Color, InstancedBufferAttribute, InstancedMesh, Matrix4, PerspectiveCamera, Vector3 } from 'three'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { Course, hint, LANE, LEGS, shapes, stages } from './src/run-course.js'
import { deal, factOf, maths, MATHS, recentQuestions, RUN, HISTORY } from './src/run-deck.js'
import { hats } from './src/run-hats.js'
import { Sight } from './src/run-sight.js'
import { canRun, runTarget, claimBonus, unclaimedCoins } from './src/season.js'
import { called, guess, measured, renderRatio, SHARP, Tuner } from './src/run-tune.js'

const read = (name) => JSON.parse(fs.readFileSync('src/' + name + '.json'))
const lessons = ['early', 'late', 'bw', 'extra1', 'extra2', 'extraBW', 'praxis', 'mehr'].flatMap((n) =>
  read(n).flatMap((f) => f.lessons.map((l) => ({ ...l, lf: f.lf }))),
)
const known = new Set(lessons.flatMap((l) => l.q.map(([prompt]) => prompt)))
const blitz = read('blitz')

function content() {
  assert.equal(blitz.length, 559)
  const wiso = blitz.filter((q) => q.lf === 'W')
  assert.equal(wiso.length, 40)
  for (const id of ['W-5', 'W-6', 'W-7']) assert(wiso.filter(q => q.lesson === id).length >= 3)
  const covered = new Set(blitz.map((q) => q.lesson))
  for (const { id, lf } of lessons) {
    if (typeof lf === 'number' || lf === 'W') assert(covered.has(id), id)
  }
  assert.equal(new Set(blitz.map((q) => q.id)).size, blitz.length)
  for (const { id, lf, lesson, q } of blitz) {
    assert.match(id, new RegExp('^b' + lf + '-\\d+$'))
    assert.equal(lessons.find((l) => l.id === lesson)?.lf, lf, id)
    assert.equal(q.length, 5)
    assert(q.every(Boolean), id)
    assert.equal(new Set(q.slice(1, 4)).size, 3, id)
    assert(!known.has(q[0]), q[0])
    known.add(q[0])
    // Everything has to fit on the signs and to be readable while running.
    assert(q[0].length <= 74, q[0])
    for (const answer of q.slice(1, 4)) {
      assert(answer.replaceAll('\u00ad', '').length <= 27, answer)
      assert(answer.split(/[\s\u00ad-]/).every((word) => word.length <= 13), answer)
    }
  }
}

// Questions have to be answered while running, so only a few may ask for sums or percentages.
function balance() {
  const all = blitz.map(({ q, calc, ...rest }) => ({ ...rest, calc, options: q.slice(1, 4) }))
  const gaps = [[1, 2, 3, 4, 5], [6, 7, 8, 9, 10, 11, 12, 13, 'W']]
  for (const lf of new Set(all.map((q) => q.lf))) assert(all.filter((q) => q.lf === lf && q.calc).length <= 2, 'LF ' + lf)
  assert(all.filter(maths).length <= all.length * 0.12)
  const pools = [...gaps.map((g) => all.filter((q) => g.includes(q.lf))), ...gaps.flat().map((lf) => all.filter((q) => q.lf === lf))]
  for (const pool of pools) {
    // Both runs get a spare question. Even if none of the last hand was
    // arithmetic, the next hand must fit within the calculation limit.
    const pair = 2 * (RUN + 1)
    const facts = new Map(pool.map((q) => [q.id, factOf(q)]))
    const distinct = (ids) => new Set(ids.map((id) => facts.get(id))).size
    assert(distinct(pool.map((q) => q.id)) >= pair)
    assert(distinct(pool.filter((q) => !maths(q)).map((q) => q.id)) >= pair - MATHS)
    const fields = new Set(pool.map((q) => q.lf))
    const secure = Object.fromEntries(pool.map((q) => [q.id, 3]))
    const lastNew = pool.find((q) => !maths(q))
    assert(deal(pool, { ...secure, [lastNew.id]: undefined }).slice(0, RUN).includes(lastNew))
    const previous = deal(pool, secure).slice(0, RUN + 1).map((q) => q.id)
    const replay = deal(pool, secure, previous).slice(0, RUN + 1)
    assert(!maths(replay[RUN]))
    assert(replay.every((q) => !previous.includes(q.id)))
    assert.equal(distinct([...previous, ...replay.map((q) => q.id)]), pair)
    if (fields.size > 1) {
      assert.equal(new Set(replay.slice(0, RUN).map((q) => q.lf)).size, fields.size)
    }
    // Even with a full error book, rest all three mixed hands. On a
    // short run the spare can be the very first prompt the player sees.
    let log = []
    const allMissed = Object.fromEntries(pool.map((q) => [q.id, 0]))
    for (const length of [RUN + 1, RUN + 1, RUN + 1, 1, 3, 10, RUN, RUN + 1]) {
      const hand = deal(pool, allMissed, log).slice(0, RUN + 1)
      const protectedIds = fields.size > 1 ? log : log.slice(-(RUN + 1))
      const distinctBefore = distinct(protectedIds)
      assert.equal(distinct([...protectedIds, ...hand.map((q) => q.id)]), distinctBefore + RUN + 1)
      assert(!maths(hand[RUN]))
      const seen = [...hand.slice(0, length - 1), hand[RUN]].map((q) => q.id)
      log = recentQuestions(log, seen)
      assert.deepEqual(log.slice(-length), seen)
      if (fields.size > 1 && length === 1) assert.equal(log.length, 3 * (RUN + 1))
    }
    const manyErrors = Object.fromEntries(pool.filter((q) => !maths(q)).slice(0, 7).map((q) => [q.id, 0]))
    assert.equal(deal(pool, manyErrors).slice(0, RUN).filter((q) => manyErrors[q.id] === 0).length, 4)
    for (let n = 0; n < 60; n++) {
      const flash = Object.fromEntries(pool.filter(() => Math.random() < 0.6).map((q) => [q.id, Math.floor(Math.random() * 4)]))
      const cards = deal(pool, flash)
      assert.equal(new Set(cards).size, pool.length)
      assert(!maths(cards[RUN]))
      const run = cards.slice(0, RUN)
      assert(run.filter(maths).length <= MATHS)
      assert(run.every((q, i) => !maths(q) || !i || !maths(run[i - 1])))
      // Two failed wordings of the same fact (e.g. b4-6 and b4-22)
      // constitute one review. Requiring both would contradict the cooldown.
      const missed = new Set(pool.filter((q) => flash[q.id] === 0 && !maths(q)).map((q) => facts.get(q.id)))
      const reviewed = new Set(run.map((q) => facts.get(q.id)).filter((fact) => missed.has(fact)))
      assert(reviewed.size >= Math.min(2, missed.size))
      const recent = recentQuestions(previous, [cards[0].id, cards[1].id, cards[RUN].id])
      assert.deepEqual(recent.slice(-3), [cards[0].id, cards[1].id, cards[RUN].id])
      assert(recent.length >= RUN + 1 && recent.length <= HISTORY)
      assert.equal(new Set(recent).size, recent.length)
      // Even an entire failed round must not force immediate repetitions.
      for (const id of recent) flash[id] = 0
      const next = deal(pool, flash, recent).slice(0, RUN + 1)
      const protectedIds = fields.size > 1 ? recent : recent.slice(-(RUN + 1))
      assert(next.every((q) => !protectedIds.includes(q.id)))
      assert.equal(distinct([...protectedIds, ...next.map((q) => q.id)]), distinct(protectedIds) + RUN + 1)
      assert.equal(new Set(next).size, RUN + 1)
    }
  }
  // Both versions of the deposit guarantee limit are due. Only one should
  // appear, and the other should wait through the next round as well.
  const savings = all.filter((q) => q.lf === 4)
  const due = { 'b4-6': 0, 'b4-22': 0 }
  const first = deal(savings, due).slice(0, RUN + 1)
  assert.equal(first.filter((q) => q.id in due).length, 1)
  assert(first.slice(0, RUN).some((q) => q.id in due), 'Review the missed fact at a gate, not as the spare')
  const second = deal(savings, due, first.map((q) => q.id)).slice(0, RUN + 1)
  assert(!second.some((q) => q.id in due))

  // Opposite wordings also stay apart when both are due, the last prompt
  // was a rescue or the player switches to a related field immediately.
  for (const [a, b] of [
    ['b11-23', 'b11-38'], ['b3-8', 'b3-33'], ['b8-12', 'b8-39'],
    ['b2-9', 'b4-22'], ['b7-15', 'b11-39'], ['b11-12', 'bW-35'],
    ['b2-16', 'b2-37'], ['b2-19', 'b2-38'],
    ['b5-4', 'b5-3'], ['bW-36', 'b6-37'],
    ['b7-1', 'b7-37'], ['b7-39', 'b11-19'],
    ['bW-39', 'b10-10'], ['b12-21', 'b12-36'],
  ]) {
    const first = all.find((q) => q.id === a)
    const second = all.find((q) => q.id === b)
    assert.equal(factOf(first), factOf(second), a)
    const field = all.filter((q) => q.lf === second.lf)
    const due = { [a]: 0, [b]: 0 }
    const hand = deal(field, due).slice(0, RUN + 1)
    assert.equal(hand.filter((q) => q.id in due).length, 1)
    for (const seen of [a, b]) {
      assert(!deal(field, due, [seen]).slice(0, RUN + 1).some((q) => q.id in due))
    }
  }

  // A future smaller topic can still run by reusing the oldest cards first.
  const small = all.filter((q) => !maths(q)).slice(0, RUN + 4)
  const past = small.slice(0, RUN + 1).map((q) => q.id)
  const retry = deal(small, {}, past).slice(0, RUN + 1)
  assert(retry.every((q) => !past.slice(-3).includes(q.id)))
  assert(retry.slice(0, 4).every((q) => !past.slice(-6).includes(q.id)))
}

// Plays with short sight only: change lanes, jump, slide and answer.
function play(seed, calm, wrong = []) {
  const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
  const next = (id) => ({ id, prompt: 'Welche Frist gilt hier?', options: ['zwei Wochen', 'ein Monat', 'ein Jahr'] })
  const c = new Course({ next, random, calm })
  const solid = (i) => !shapes[i.type].low && !shapes[i.type].high
  const reading = []
  let shown = 0
  while (!['done', 'over'].includes(c.phase) && c.time < 500) {
    if (c.asked) {
      const ok = !wrong.includes(c.asked.leg)
      c.go(ok ? c.asked.right - 1 : ((c.asked.right + 1) % 3) - 1)
    } else {
      const ahead = c.items.filter((i) => i.z + shapes[i.type].length / 2 + 0.3 > c.z)
      const row = ahead.find((i) => !solid(i) || i.z - shapes[i.type].length / 2 > c.z)
      const free = (lane) => !ahead.some((i) => i.lane === lane && solid(i) && i.z - shapes[i.type].length / 2 < c.z + 2.6)
      if (row && row.safe !== c.lane && c.y === 0) {
        const to = c.lane + Math.sign(row.safe - c.lane)
        if (free(to)) c.go(to)
      }
      const own = ahead.find((i) => i.lane === c.lane && !solid(i) && i.z > c.z)
      const time = own && Math.abs(c.x - c.lane * LANE) < 1 ? (own.z - c.z) / c.speed : 9
      if (time < 0.28 && shapes[own.type].low && c.y === 0) c.jump()
      if (time < 0.25 && shapes[own.type].high && c.slide < 0.1) c.duck()
    }
    c.step(1 / 60)
    for (const e of c.events.splice(0)) {
      if (e.type === 'ask') shown = c.time
      if (e.type === 'right' || e.type === 'wrong') reading.push(c.time - shown)
    }
    if (c.phase === 'explain') c.after()
    if (c.phase === 'chance') c.revive(true)
  }
  return { c, reading }
}
// A beginner who only does what the arrows say, "delay" seconds after they appear. Returns the hearts at the first gate.
function follow(seed, delay) {
  const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
  const next = () => ({ prompt: 'Welche Frist gilt hier?', options: ['zwei Wochen', 'ein Monat', 'ein Jahr'] })
  const c = new Course({ next, random })
  const moves = { left: () => c.steer(-1), right: () => c.steer(1), jump: () => c.jump(), duck: () => c.duck() }
  let shown = null
  let at = 0
  while (!c.asked && c.phase === 'run') {
    const now = hint(c)
    if (now !== shown) {
      shown = now
      at = c.time
    }
    if (shown && c.time - at >= delay) {
      moves[shown]()
      at = c.time + 0.4
    }
    c.step(1 / 60)
  }
  return c.hearts
}
function rules() {
  assert.equal(LEGS, 18)
  assert.equal(LEGS, RUN)
  assert.deepEqual(stages, ['Schwarzwald', 'Stuttgart', 'Heidelberg', 'Karlsruhe', 'Ulm', 'Bodensee'])
  let bumps = 0
  for (let seed = 1; seed <= 30; seed++) {
    const { c, reading } = play(seed * 7919, seed % 2 === 0)
    assert.equal(c.phase, 'done', 'seed ' + seed)
    assert.equal(c.right, LEGS)
    assert.equal(c.xp, 21)
    assert.equal(c.stage, stages.length - 1)
    assert.equal(c.gates.length, LEGS)
    assert.deepEqual(c.passages.map((p) => p.kind), ['tunnel', 'bridge', 'gate', 'bridge', 'gate'])
    for (const [i, gate] of c.gates.entries()) {
      const stage = Math.floor(i / 3)
      assert(gate.show > c.starts[stage])
      assert(gate.z < (c.passages[stage]?.from ?? c.finish))
      assert.equal(gate.options[gate.right], gate.q.options[0])
      assert(i < 2 || gate.right !== c.gates[i - 1].right || gate.right !== c.gates[i - 2].right)
    }
    assert(Math.min(...reading) > 3.5)
    bumps += 3 - c.hearts
  }
  assert(bumps < 5, 'Too many collisions on tracks that are meant to be fair')
  // Whoever follows the hints of the first run with a normal reaction time keeps the hearts.
  for (const delay of [0.25, 0.4, 0.55])
    for (let seed = 1; seed <= 12; seed++) assert(follow(seed * 104729, delay) >= 2, 'Hints come at the wrong time: ' + delay)
  // Two failed gates, then the third costs the last heart. The extra life
  // cannot repeat either a previous gate or one of the prepared future ones.
  for (const wrong of [[0, 1, 2], [4, 5, 6], [9, 10, 11], [15, 16, 17]]) {
    const { c } = play(5, false, wrong)
    assert.equal(c.phase, 'done')
    assert.equal(c.right, LEGS - 3)
    assert.equal(c.xp, LEGS)
    assert.equal(c.seen[wrong[2] + 1], LEGS)
    assert.equal(new Set(c.seen).size, LEGS + 1)
    assert.deepEqual(c.answers.map(({ q }) => q.id), Array.from({ length: LEGS }, (_, i) => i))
  }
}

const url = process.env.APP_URL || 'http://127.0.0.1:3000/?lernen'
const start = { started: true, introduced: true, startAnimation: false, days: { '2020-06-30': runTarget } }

async function ticket(browser) {
  const eligible = (days, extra) => canRun({ days, ...extra }, '2026-03')
  assert.equal(runTarget, 60)
  assert(!eligible({}, { runner: { level: 2, mute: true } }))
  assert(!eligible({ '2026-01-03': 35, '2026-02-01': 35 }))
  assert(!eligible({ '2026-02-28': 15, '2026-03-01': 54 }))
  assert(eligible({ '2026-02-28': 15, '2026-03-01': 55 }))
  assert(eligible({ '2024-02-29': 60 }))
  assert(eligible({}, { arcade: { 'run-2': { count: 1, best: 0 } } }))
  assert(eligible({}, { runner: { best: 500 } }))
  const p = await browser.newPage({ viewport: { width: 360, height: 780 }, reducedMotion: 'reduce' })
  p.setDefaultTimeout(15000)
  p.errors = []
  p.on('pageerror', (err) => p.errors.push(err.message))
  const assets = []
  p.on('request', (r) => {
    if (/\/assets\/run-|\.glb$/.test(new URL(r.url()).pathname)) assets.push(r.url())
  })
  await p.addInitScript(() => {
    const key = 'bankly.de.v1'
    if (!localStorage.getItem(key)) {
      const today = new Date().toLocaleDateString('sv-SE')
      localStorage.setItem(key, JSON.stringify({
        days: { [today]: 55 }, started: true, introduced: true, hints: false, runner: { level: 0 },
      }))
    }
  })
  await p.goto(url)
  assert.doesNotMatch(await p.locator('.activity-pick.game').innerText(), /Fino Run/)
  await p.locator('.mobileNav').getByText('Üben').click()
  await p.locator('.run-promo').getByText(/Noch 5 Saisonpunkte/).click()
  const progress = () => p.locator('.season-score progress').evaluate((bar) => [bar.value, bar.max])
  assert.deepEqual(await progress(), [55, 60])
  await p.locator('.run-ticket').getByText('Noch 5 Punkte').click()
  const answers = new Map(lessons.flatMap((l) => l.q.map(([prompt, answer]) => [prompt, answer])))
  for (let i = 0; i < 5; i++) {
    const answer = answers.get(await p.locator('.session h2').innerText())
    assert(answer)
    await p.locator('.choice').filter(i === 0 ? { hasText: answer } : { hasNotText: answer }).first().click()
    await p.locator('.next').click()
    await p.locator('.feedback').waitFor()
    await p.locator('.next').click()
  }
  const prize = p.locator('.unlocked-prize')
  assert.match(await prize.innerText(), /Fino Run/)
  await prize.click()
  await p.locator('.run-ticket').getByText('Fino Run starten').waitFor()
  assert.deepEqual(await progress(), [60, 120])
  assert.deepEqual(assets, [], 'The locked game must not load before an explicit launch')
  await p.reload()
  await p.locator('.metrics').click()
  await p.locator('.run-ticket').click()
  await p.locator('.lauf.menu').waitFor()
  return p
}
async function rewards(browser) {
  const days = { '2025-11-30': 199, '2025-12-01': 445 }
  const runner = { level: 0, coins: 3, best: 103 }
  const profile = { ...start, runner, days }
  for (const id of ['2025-11-3', '2025-12-2', '2025-13-3', '2025-12-6'])
    assert.equal(claimBonus(profile, id), runner)
  const first = claimBonus(profile, '2025-12-3')
  assert.equal(unclaimedCoins(profile, '2025-11'), 0)
  assert.equal(unclaimedCoins(profile, '2025-12'), 2500)
  assert.equal(unclaimedCoins({ days, runner: first }, '2026-01'), 1700)
  assert.equal(first.coins, 803)
  assert.equal(claimBonus({ days, runner: first }, '2025-12-3'), first)

  const p = await browser.newPage({
    viewport: { width: 320, height: 740 },
    colorScheme: 'dark',
    reducedMotion: 'reduce',
  })
  p.setDefaultTimeout(20000)
  p.errors = []
  p.on('pageerror', (err) => p.errors.push(err.message))
  const state = () => p.evaluate(() => JSON.parse(localStorage.getItem('bankly.de.v1')))
  await p.addInitScript((data) => {
    if (!localStorage.getItem('bankly.de.v1')) localStorage.setItem('bankly.de.v1', JSON.stringify(data))
  }, profile)
  await p.goto(url)
  await p.locator('.home-pass').getByText(/2\.500 Münzen abholen/).click()
  await p.locator('.season-wallet .collect-all').waitFor()
  await p.getByText('Stufen', { exact: true }).click()
  await p.getByLabel('Saison wählen').selectOption('2025-12')
  await p.locator('.tier-rail button').nth(3).click()
  assert(await p.locator('#tier-3').evaluate((li) => document.activeElement === li))
  await p.locator('#tier-3 .tier-bonus button').dblclick()
  assert.deepEqual((await state()).runner, first)
  await p.getByText('Sammlung', { exact: true }).click()
  await p.locator('.season-wallet .collect-all').click()
  assert.equal((await state()).runner.coins, 2503)
  assert.equal(await p.locator('.tier-bonus button').count(), 0)
  await p.reload()
  assert.doesNotMatch(await p.locator('.home-pass').innerText(), /Münzen abholen/)
  await p.locator('.metrics').click()
  await p.getByText('Sammlung', { exact: true }).click()
  await p.locator('.season-wallet').getByRole('button', { name: 'Kleiderschrank' }).click()
  await p.locator('.lauf.shop').waitFor()
  await p.getByText('Kopfhörer', { exact: true }).click()
  await p.getByText('Kopfhörer kaufen', { exact: true }).click()
  const after = await state()
  assert.deepEqual(after.days, days)
  assert.deepEqual(after.runner, {
    ...runner,
    bonuses: ['2025-12-3', '2025-12-5'],
    hats: ['hoerer'],
    hat: 'hoerer',
  })
  await p.reload()
  await p.locator('.metrics').click()
  await p.getByText('Sammlung', { exact: true }).click()
  assert.equal(await p.locator('.tier-bonus button').count(), 0)
  assert.equal(await p.locator('.tier-bonus span').count(), 2)
  await p.locator('.profile').click()
  const restore = async (data) =>
    p.locator('input[type=file]').setInputFiles({
      name: 'pass.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify({ version: 2, profile: data })),
    })
  await restore({ ...after, runner: { ...after.runner, bonuses: ['2025-11-3'] } })
  await p.getByText(/keine gültige Bankly-Sicherung/).waitFor()
  await restore({ ...after, runner: { ...after.runner, bonuses: ['2025-12-3', '2025-12-3'] } })
  await p.getByText(/keine gültige Bankly-Sicherung/).waitFor()
  const runs = {
    ...after,
    arcade: { 'run-1': { count: 2, best: 15 }, 'run-2': { count: 1, best: 21 } },
    runner: { ...after.runner, recent: blitz.slice(-HISTORY).map((q) => q.id) },
  }
  await restore({ ...runs, arcade: { 'run-1': { count: 1, best: 22 } } })
  await p.getByText(/keine gültige Bankly-Sicherung/).waitFor()
  await restore({ ...runs, arcade: { 'inbox-1': { count: 1, best: 16 } } })
  await p.getByText(/keine gültige Bankly-Sicherung/).waitFor()
  await restore(runs)
  await p.getByText('Lernstand übernehmen', { exact: true }).click()
  await p.getByText('Lernstand übernommen.').waitFor()
  assert.deepEqual((await state()).runner, runs.runner)
  assert.deepEqual((await state()).arcade, runs.arcade)
  return p
}

async function open(browser, profile = {}, size = { width: 390, height: 844 }) {
  const context = await browser.newContext({ viewport: size, reducedMotion: 'reduce' })
  const p = await context.newPage()
  p.setDefaultTimeout(25000)
  p.errors = []
  p.on('pageerror', (e) => p.errors.push(e.message))
  p.on('console', (m) => m.type() === 'error' && p.errors.push(m.text()))
  p.state = () => p.evaluate(() => JSON.parse(localStorage.getItem('bankly.de.v1')))
  p.text = (s) => p.getByText(s, { exact: true }).filter({ visible: true }).first().click()
  // Runs through the given number of gates in fast motion.
  p.gates = (n, ok = true) =>
    p.evaluate(
      ([n, ok]) => {
        const { course: c } = document.querySelector('.lauf canvas')
        const goal = c.passed + n
        while (c.phase === 'run' && c.passed < goal) {
          c.safeUntil = c.time + 1
          if (c.asked) c.go((ok ? c.asked.right : (c.asked.right + 1) % 3) - 1)
          c.step(1 / 60)
        }
      },
      [n, ok],
    )
  await p.addInitScript((data) => {
    if (!localStorage.getItem('bankly.de.v1')) localStorage.setItem('bankly.de.v1', JSON.stringify(data))
  }, { ...start, ...profile })
  // The game does not ask for shader errors, because every question takes time. So the test does it.
  await p.addInitScript(() => {
    const all = (window.shaders = [])
    const link = WebGL2RenderingContext.prototype.linkProgram
    WebGL2RenderingContext.prototype.linkProgram = function (program) {
      link.call(this, program)
      all.push([this, program])
    }
  })
  await p.goto(url)
  await p.text('Üben')
  await p.locator('.run-promo').click()
  await p.locator('.lauf.menu').waitFor()
  return p
}
const begin = async (p) => {
  await p.getByRole('button', { name: 'Loslaufen' }).click()
  await p.locator('.lauf.run').waitFor()
}

async function darkCard(p, selector) {
  await p.waitForFunction(() => document.documentElement.dataset.theme === 'dark')
  const [background, foreground] = await p.locator(selector).first().evaluate((panel) => {
    const style = getComputedStyle(panel)
    return [style.backgroundColor, style.color].map((c) => c.match(/\d+/g).slice(0, 3).map(Number))
  })
  assert(Math.max(...background) < 110 && Math.min(...foreground) > 180, selector)
}

async function win(browser) {
  const p = await open(browser, {}, { width: 320, height: 680 })
  await p.getByRole('heading', { name: 'Fino Run' }).waitFor()
  await p.emulateMedia({ colorScheme: 'dark' })
  await darkCard(p, '.run-start')
  await begin(p)
  await p.gates(3)
  await p.locator('.run-way .good').nth(2).waitFor({ state: 'attached' })
  await p.waitForTimeout(1400)
  assert.equal(await p.locator('.run-toast').count(), 0)
  await p.evaluate(() => {
    const { course: c } = document.querySelector('.lauf canvas')
    while (!c.asked) {
      c.safeUntil = c.time + 1
      c.step(1 / 60)
    }
  })
  await p.locator('.run-ask').waitFor()
  await darkCard(p, '.run-ask')
  // The keyboard steers, the button of a lane as well.
  const lane = () => p.evaluate(() => document.querySelector('.lauf canvas').course.lane)
  await p.locator('.run-ask button').nth(0).click()
  assert.equal(await lane(), -1)
  await p.locator('.run-ask .lane0[aria-pressed=true]').waitFor()
  await p.keyboard.press('ArrowRight')
  assert.equal(await lane(), 0)
  await p.locator('.run-ask .lane1[aria-pressed=true]').waitFor()
  assert.equal(await p.locator('.run-ask [aria-pressed=true]').count(), 1)
  // Follow the same run through both added towns and on to the old finale.
  for (const [stop, models] of [
    [2, ['brueckentor', 'heidelbergerSchloss']],
    [3, ['pyramide', 'karlsruherSchloss']],
    [4, ['muenster']],
    [5, ['leuchtturm', 'loewe']],
  ]) {
    await p.gates(3)
    await p.evaluate((stop) => {
      const { course: c } = document.querySelector('.lauf canvas')
      if (c.passed !== stop * 3 || !c.starts[stop]) throw Error('Missing gate before stage ' + stop)
      while (c.z < c.starts[stop] - 6 && c.phase === 'run') c.step(1 / 60)
    }, stop)
    await p.waitForFunction((names) => {
      const { stage } = document.querySelector('.lauf canvas')
      return names.every((key) => stage.town.props[key]?.visible)
    }, models)
    await p.locator('.run-way[aria-label="Tor ' + stop * 3 + ' von 18"]').waitFor({ state: 'attached' })
  }
  await p.gates(2)
  await p.locator('.run-way[aria-label="Tor 17 von 18"]').waitFor()
  // Two-digit gate counts must fit next to the coin balance on narrow phones.
  assert(await p.locator('.run-bar').evaluate((bar) => {
    const text = bar.querySelector('.run-way b')
    const coins = bar.querySelector('.run-money')
    const range = document.createRange()
    range.selectNodeContents(text)
    if (text.textContent !== '17/18' || range.getBoundingClientRect().height > 30) return false
    range.selectNodeContents([...coins.childNodes].find((n) => n.nodeType === Node.TEXT_NODE))
    return range.getBoundingClientRect().height < 30 &&
      text.getBoundingClientRect().right < coins.getBoundingClientRect().left &&
      coins.getBoundingClientRect().right <= innerWidth
  }))
  await p.gates(1)
  await p.evaluate(() => {
    const { course: c } = document.querySelector('.lauf canvas')
    while (c.phase === 'run') {
      c.safeUntil = c.time + 1
      c.step(1 / 60)
    }
  })
  await p.locator('.lauf.end').waitFor()
  await darkCard(p, '.run-end .run-start')
  const data = await p.state()
  assert.deepEqual(data.arcade, { 'run-1': { count: 1, best: 21 } })
  assert.equal(Object.values(data.days).reduce((a, b) => a + b, 0), runTarget + 21)
  assert.equal(Object.keys(data.flash).length, LEGS)
  assert.equal(new Set(data.runner.recent).size, LEGS)
  assert(Object.values(data.flash).every((n) => n === 1))
  assert(data.runner.coins > 300)
  assert.equal(data.runner.coins, data.runner.best)
  await p.text('Fertig')
  await p.locator('.run-promo').getByText('Rekord').waitFor()
  await p.locator('.profile').first().click()
  await p.locator('input[type=file]').setInputFiles({
    name: 'lauf.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ version: 2, profile: data })),
  })
  await p.text('Lernstand übernehmen')
  await p.getByText('Lernstand übernommen.').waitFor()
  assert.deepEqual((await p.state()).flash, data.flash)
  assert.deepEqual((await p.state()).runner.recent, data.runner.recent)
  return p
}

// Slow devices get a simpler level and stay sharp as long as possible. Nothing changes while somebody reads a sign.
function tuning() {
  globalThis.matchMedia = () => ({ matches: true })
  const gl = (name) => ({ getExtension: () => ({}), getParameter: () => name })
  const chip = (name) => guess(gl(name))
  assert.equal(chip('ANGLE (Qualcomm, Adreno (TM) 650, OpenGL ES 3.2 V@0502.0 (GIT@c1af4d2))'), chip('Apple GPU'))
  assert.equal(chip('ANGLE (Qualcomm, Adreno (TM) 619, OpenGL ES 3.2 V@0502.0)'), 1)
  assert.equal(chip('Adreno (TM) 506'), 0)
  assert.equal(chip('Apple GPU'), 1)
  assert.equal(chip('Adreno (TM) 750'), 2)
  const phone = 390 * 844
  assert.deepEqual([0, 1, 2, 3].map((level) => renderRatio(level, 0, 3, phone)), [2, 2.25, 2.25, 3])
  assert.equal(renderRatio(0, 1, 3, phone), 1.6)
  assert.equal(renderRatio(0, 2, 3, phone), 1.25)
  assert.equal(renderRatio(0, 3, 3, phone), 1.25 * Math.sqrt(0.6))
  assert.equal(renderRatio(0, 1, 3, phone, false), 1.6)
  assert.equal(renderRatio(1, 1, 3, phone, false), 1.875)
  assert.equal(renderRatio(0, 2, 3, phone, false), 1.25)
  assert.equal(renderRatio(1, 2, 3, phone, false), 1.5)
  assert.equal(renderRatio(0, 1, 1, phone, false), 1)
  assert.equal(renderRatio(1, 1, 1, phone, false), 1)
  assert.equal(renderRatio(0, 0, 1, phone), 1)
  assert.equal(renderRatio(1, 0, 1, phone), 1)
  assert(renderRatio(0, 0, 2, 3840 * 2160) ** 2 * 3840 * 2160 <= 1400001)
  assert(renderRatio(1, 0, 2, 3840 * 2160) ** 2 * 3840 * 2160 <= 1900001)
  assert.equal(called(gl('ANGLE (Apple, ANGLE Metal Renderer: Apple M1, Unspecified Version)')), 'Apple M1')
  assert.equal(called(gl('ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 (0x00002504) Direct3D11 vs_5_0 ps_5_0, D3D11)')), 'NVIDIA GeForce RTX 3060')
  assert.equal(called(gl('ANGLE (Qualcomm, Adreno (TM) 650, OpenGL ES 3.2 V@0502.0 (GIT@c1af4d2))')), 'Adreno (TM) 650')
  assert.equal(called(gl('Apple GPU')), 'Apple GPU')
  // cost: milliseconds for one picture of each level with all of its pixels
  const watch = (level, cost, { fixed, cap = 16, asked = 0, busy = 0, odd = 0 } = {}) => {
    const steps = []
    let [soft, time, n] = [0, 0, 0]
    const tuner = new Tuner((...next) => {
      steps.push({ time, next })
      ;[level, soft] = next
    }, level, fixed)
    // Every device starts anew here.
    tuner.soft = 0
    while (time < 40000 && !tuner.settled) {
      // Preparing something takes time, and now and then one picture is late for no reason.
      const ms = time < busy ? 60 : odd && ++n % 10 === 0 ? odd : Math.max(cap, cost[level] * SHARP[soft])
      time += ms
      tuner.frame(ms, time > asked, time < busy)
    }
    steps.forEach((s, i) => assert(!i || s.time - steps[i - 1].time > 2000, 'Grafik wechselt zu oft'))
    return { steps: steps.map((s) => s.next), first: steps[0]?.time }
  }
  assert.deepEqual(watch(2, [5, 8, 15, 30]).steps, [])
  // Loading for a long time or a few late pictures do not make a good device a bad one.
  assert.deepEqual(watch(2, [5, 8, 15, 30], { busy: 12000 }).steps, [])
  assert.deepEqual(watch(2, [5, 8, 15, 30], { odd: 180 }).steps, [])
  assert.deepEqual(watch(2, [6, 10, 24, 50]).steps, [[1, 0]])
  assert.deepEqual(watch(3, [6, 10, 20, 31]).steps, [[2, 0]])
  assert.deepEqual(watch(3, [6, 10, 30, 80]).steps, [[1, 0]])
  assert.deepEqual(watch(2, [24, 38, 60, 80]).steps, [[1, 0], [0, 0], [0, 1]])
  assert.deepEqual(watch(2, [16, 55, 100, 160]).steps, [[0, 0]])
  // Intermittent uploads must not keep starting a new measurement window.
  const drops = []
  const tuner = new Tuner((level) => drops.push(level), 1)
  for (let i = 0; i < 50; i++) tuner.frame(90, true, i % 4 === 0)
  assert.deepEqual(drops, [0])
  assert(watch(2, [6, 10, 24, 50], { asked: 7000 }).first > 7000)
  // Without any gain the good picture comes back.
  assert.deepEqual(watch(1, [5, 8, 15, 20], { cap: 33 }).steps, [[0, 0], [1, 0]])
  assert.deepEqual(watch(2, [10, 15, 55], { cap: 33 }).steps, [[1, 0], [0, 0], [1, 0]])
  // The cap may end while Auto is still comparing two levels. Only retry
  // a level that previously sustained 60 fps, and never retry it in a loop.
  const interrupted = () => {
    const steps = []
    const tuner = new Tuner((level) => steps.push(level), 1)
    for (let i = 0; i < 240; i++) tuner.frame(1000 / 60)
    for (let i = 0; i < 45; i++) tuner.frame(1000 / 30)
    assert.deepEqual(steps, [0])
    return { tuner, steps }
  }
  const brief = interrupted()
  for (let i = 0; i < 700; i++) brief.tuner.frame(1000 / 60, false)
  assert.equal(measured(), 1, 'Do not persist the temporary comparison level')
  for (let i = 0; i < 50; i++) brief.tuner.frame(90, true, true)
  brief.tuner.frame(120000)
  assert.deepEqual(brief.steps, [0], 'No retry during a question or shader work')
  for (let i = 0; i < 900; i++) brief.tuner.frame(1000 / 60)
  assert.deepEqual(brief.steps, [0, 1])
  assert.equal(measured(), 1)
  // Even a later slowdown after a successful recovery gets no second retry.
  for (let i = 0; i < 3600; i++) brief.tuner.frame(1000 / (brief.tuner.level ? 30 : 60))
  assert.deepEqual(brief.steps, [0, 1, 0])
  const heavy = interrupted()
  for (let i = 0; i < 7200; i++) heavy.tuner.frame(1000 / (heavy.tuner.level ? 30 : 60))
  assert.deepEqual(heavy.steps, [0, 1, 0])
  assert.equal(measured(), 0)
  assert.deepEqual(watch(1, [10, 33]).steps, [[0, 0]], 'No retry without a fast window on the higher level')
  const lifted = new Tuner(() => {}, 2)
  for (let i = 0; i < 500; i++) lifted.frame(33)
  for (let i = 0; i < 250; i++) lifted.frame(lifted.level === 2 ? 25 : 16)
  assert.equal(lifted.level, 1, 'Tune for 60 fps again when the cap lifts')
  // A phone can cap at 30 fps and still struggle in a later town.
  const changes = []
  const limited = new Tuner((level) => changes.push(level), 2)
  for (let i = 0; i < 500; i++) limited.frame(i % 12 ? 33 : 140)
  for (let i = 0; i < 100; i++) limited.frame(95, true, true)
  assert.deepEqual(changes, [1, 2])
  for (let i = 0; i < 80; i++) limited.frame(55, false)
  assert.deepEqual(changes, [1, 2], 'Wait for the question to close')
  for (let i = 0; i < 200; i++) limited.frame(33)
  assert.deepEqual(changes, [1, 2, 1], 'Keep the sharpest level that sustains the cap')
  for (let i = 0; i < 180; i++) limited.frame(90)
  assert.equal(limited.level, 0)
  assert.equal(limited.soft, 3)
  // Even the emergency setting can regain resolution. Never sharpen during a question.
  for (let i = 0; i < 900; i++) limited.frame(16, false)
  assert.equal(limited.soft, 3)
  for (let i = 0; i < 1500; i++) limited.frame(16)
  assert.equal(limited.soft, 0)
  assert.equal(limited.level, 0)
  const fixed = new Tuner(() => {}, 1, true)
  for (let i = 0; i < 150; i++) fixed.frame(52)
  assert.equal(fixed.soft, 2)
  for (let i = 0; i < 550; i++) fixed.frame(33)
  assert.equal(fixed.soft, 2)
  for (let i = 0; i < 950; i++) fixed.frame(16)
  assert.equal(fixed.soft, 0)
  assert.equal(fixed.level, 1)
  // What a player chose stays.
  assert.deepEqual(watch(3, [6, 10, 25, 60], { fixed: true }).steps, [])
  assert.deepEqual(watch(1, [6, 10], { fixed: true, cap: 33, odd: 180 }).steps, [])
  assert.deepEqual(watch(1, [33, 55], { fixed: true }).steps, [[1, 1], [1, 2]])
  const slow = watch(0, [48], { fixed: true, asked: 14000 })
  assert.deepEqual(slow.steps, [[0, 1]])
  assert(slow.first > 14000)
}

// A lane change or wider lens may uncover a copy before the next layout.
// Its colour, seed and matrix must stay together, even on the mirrored side.
function sight() {
  const shape = new BoxGeometry(1, 2, 1)
  const seed = new InstancedBufferAttribute(new Float32Array([1, 2, 3]), 1)
  shape.setAttribute('_seed', seed)
  const row = new InstancedMesh(shape, undefined, 3)
  row.scale.x = -1
  const camera = new PerspectiveCamera(60, 0.5, 0.3, 420)
  const xs = [-7, 0, 7]
  xs.forEach((x, i) => {
    row.setMatrixAt(i, new Matrix4().makeTranslation(x, 0, -12))
    row.setColorAt(i, new Color(i + 1, 0, 0))
  })
  const batch = new Sight(row)
  batch.layout()
  const check = (x, expected, bend = 0) => {
    camera.position.x = x
    camera.updateMatrixWorld()
    batch.frame(camera, bend)
    assert.equal(row.count, expected.length)
    assert.equal(row.visible, !!expected.length)
    assert.deepEqual([...seed.array.slice(0, row.count)], expected)
    expected.forEach((value, i) => {
      assert.equal(row.instanceColor.getX(i), value)
      assert.equal(row.instanceMatrix.array[i * 16 + 12], xs[value - 1])
    })
  }
  check(0, [2])
  const sent = row.instanceMatrix.version
  check(0.1, [2])
  assert.equal(row.instanceMatrix.version, sent)
  check(3.5, [1, 2])
  check(-3.5, [2, 3])
  check(18, [])
  // At a bend a distant building can enter the picture beyond a straight frustum.
  camera.position.z = 85
  check(37, [])
  check(37, [1], 0.00055)
  camera.position.z = 0
  camera.aspect = 2
  camera.updateProjectionMatrix()
  check(0, [1, 2, 3])
  const fade = (row.fade = { uSwap: { value: new Vector3(12, 8, 0) }, uWay: { value: 1 } })
  check(0, [1, 2, 3])
  fade.uSwap.value.x = 11
  check(0, [])
  fade.uWay.value = -1
  check(0, [1, 2, 3])
  fade.uSwap.value.x = 21
  check(0, [])
  row.dispose()
  shape.dispose()
  row.material.dispose()
}

// Every shader has to work at every quality level.
async function shaders(browser) {
  const p = await open(browser, { runner: { level: 0 } })
  // A slow frame defers optional uploads. A non-empty queue alone must not
  // block adaptation forever, even when frames keep taking over 70 ms.
  const skipped = await p.evaluate(() => {
    const { stage } = document.querySelector('.lauf canvas')
    const warm = new stage.warm.constructor(stage)
    warm.queue = [{}]
    warm.last = performance.now() - 150
    warm.step()
    return [warm.queue.length, !!warm.busy, stage.renderer.shadowMap.enabled, stage.post.main === null]
  })
  assert.deepEqual(skipped, [1, false, false, true])
  for (const level of [0, 1, 2, 3]) {
    const broken = await p.evaluate(async (level) => {
      const { stage } = document.querySelector('.lauf canvas')
      stage.setLevel(level)
      await stage.building
      const bad = window.shaders.filter(([gl, program]) => gl.isProgram(program) && !gl.getProgramParameter(program, gl.LINK_STATUS))
      return bad.map(([gl, program]) => gl.getAttachedShaders(program)?.map((s) => gl.getShaderInfoLog(s)).join(' ') || gl.getProgramInfoLog(program))
    }, level)
    assert.deepEqual(broken, [], 'Shader der Stufe ' + level)
  }
  assert(await p.evaluate(() => window.shaders.length > 60))
  // Fewer pixels need no new shaders and keep the level.
  const soft = await p.evaluate(async () => {
    const canvas = document.querySelector('.lauf canvas')
    const { stage } = canvas
    stage.frame(1 / 60)
    const before = [canvas.width, window.shaders.length]
    stage.setLevel(3, 2)
    stage.frame(1 / 60)
    return { share: (canvas.width / before[0]) ** 2, more: window.shaders.length - before[1], level: stage.level, building: !!stage.building, error: stage.renderer.getContext().getError() }
  })
  assert(Math.abs(soft.share - SHARP[2]) < 0.02, 'Anteil ' + soft.share)
  assert.deepEqual({ ...soft, share: 0 }, { share: 0, more: 0, level: 3, building: false, error: 0 })
  const lower = await p.evaluate(async () => {
    const { stage } = document.querySelector('.lauf canvas')
    stage.setLevel(1)
    await stage.building
    const target = stage.post.main
    stage.resize()
    const stable = target === stage.post.main && !target.samples && stage.renderer.shadowMap.enabled
    stage.setLevel(0)
    await stage.building
    stage.frame(0)
    return [stable, stage.renderer.shadowMap.enabled, stage.post.main === null, stage.renderer.getContext().getError()]
  })
  assert.deepEqual(lower, [true, false, true, 0])
  return p
}

async function lose(browser) {
  const p = await open(browser, { gap: 2, theme: 'dark' }, { width: 844, height: 390 })
  await p.getByRole('combobox', { name: 'Thema' }).selectOption({ label: 'WiSo BW' })
  await p.getByText('0 von ' + blitz.filter(q => q.lf === 'W').length + ' Fragen sicher', { exact: false }).waitFor()
  await begin(p)
  const prompts = new Set()
  for (let i = 0; i < 3; i++) {
    await p.gates(1, false)
    await p.locator('.lauf.explain').waitFor()
    await darkCard(p, '.run-card')
    const prompt = await p.locator('#run-why').textContent()
    prompts.add(prompt.replaceAll('\u00a0', ' '))
    const q = blitz.find(({ q }) => q[0].replace(/ (?=[€%])/g, '\u00a0') === prompt)
    assert.equal((await p.locator('.run-pair b').textContent()).trim().replace(/\u00a0/g, ' '), 'Richtig: ' + q.q[1])
    await p.waitForTimeout(750)
    await p.locator('.run-card .primary').click()
  }
  await p.locator('.lauf.chance').waitFor()
  await darkCard(p, '.run-card')
  await p.waitForTimeout(450)
  const asked = (await p.locator('#run-chance').textContent()).replace(/\u00a0/g, ' ')
  assert.equal(prompts.size, 3)
  assert(!prompts.has(asked))
  prompts.add(asked)
  const answer = blitz.find(({ q }) => q[0] === asked).q[1].replaceAll('\u00ad', '')
  // The whole text, because "150 €" also contains "50 €"
  const plain = (s) => s.replaceAll('\u00ad', '').replaceAll('\u00a0', ' ').trim()
  const texts = await p.locator('.run-options button').allTextContents()
  await p.locator('.run-options button').nth(texts.findIndex((s) => plain(s) === plain(answer))).click()
  await p.locator('.lauf.run').waitFor()
  // The fourth leg can carry a random bonus heart. Take another lane so
  // missing this gate actually costs the last heart on every track.
  const lives = await p.locator('.lauf canvas').evaluate(({ course: c }) => {
    const heart = c.money.find((m) => m.power === 'heart' && m.z > c.z && m.z < c.gates[c.passed].z)
    if (heart) c.go(heart.lane === 0 ? 1 : 0)
    return c.hearts
  })
  assert.equal(lives, 1)
  await p.gates(1, false)
  await p.locator('.lauf.explain').waitFor()
  assert(!prompts.has((await p.locator('#run-why').textContent()).replaceAll('\u00a0', ' ')))
  await p.waitForTimeout(750)
  // Two quick clicks must not count the run twice.
  await p.locator('.run-card .primary').dblclick()
  await p.locator('.lauf.end').waitFor()
  assert((await p.locator('.run-missed article').count()) >= 3)
  const data = await p.state()
  assert.equal(data.arcade['run-2'].count, 1)
  assert.equal(new Set(data.runner.recent).size, 5)
  assert.equal(data.runner.recent[3], blitz.find(({ q }) => q[0] === asked).id)
  assert(Object.keys(data.flash).length >= 3 && Object.keys(data.flash).every((id) => id.startsWith('bW-')))
  assert(Object.values(data.flash).every((n) => n === 0))
  // From the result straight to the matching lesson
  await p.locator('.run-missed article button').first().click()
  await p.locator('dialog').waitFor()
  assert.equal(await p.locator('.gate-review').count(), 0)
  return p
}

async function firstPrompt(p, chance) {
  const shown = await p.locator('.lauf canvas').evaluate(({ course: c }, chance) => {
    if (!chance) c.safeUntil = 100
    for (let i = 0; i < 1800 && !c.asked && c.phase === 'run'; i++) c.step(1 / 60)
    return c.seen[0]
  }, chance)
  const prompt = await p.locator(chance ? '#run-chance' : '.run-ask h2').innerText()
  assert.equal(prompt.replaceAll('\u00a0', ' '), blitz.find((q) => q.id === shown).q[0])
  return shown
}

const handIds = (p) => p.locator('.lauf canvas').evaluate(
  ({ course: c }, size) => Array.from({ length: size }, (_, i) => c.next(i).id), LEGS + 1,
)

// An interrupted question rests too, but looking at it is not a scored run.
async function restart(browser) {
  const p = await open(browser, { gap: 2, runner: { coins: 135, level: 0, mute: true } })
  await p.getByRole('combobox', { name: 'Thema' }).selectOption({ label: 'WiSo BW' })
  const initial = await p.state()
  const seen = []
  for (const chance of [true, false]) {
    await begin(p)
    const shown = await firstPrompt(p, chance)
    assert(!seen.includes(shown))
    seen.push(shown)
    if (chance) {
      await p.waitForTimeout(650)
      await p.goBack()
    } else {
      await p.evaluate(() => window.dispatchEvent(new Event('blur')))
      await p.locator('.lauf.pause').waitFor()
      assert.deepEqual((await p.state()).runner.recent, seen)
      await p.getByRole('button', { name: 'Lauf beenden' }).click()
    }
    await p.locator('.lauf.menu').waitFor()
    const after = await p.state()
    assert.deepEqual(after.runner, { ...initial.runner, recent: seen })
    for (const key of ['arcade', 'days', 'flash']) assert.deepEqual(after[key], initial[key])
  }
  await begin(p)
  const hand = await handIds(p)
  assert(hand.every((id) => !seen.includes(id)))
  return p
}

async function leave(browser) {
  const p = await open(browser, { runner: { coins: 1600 } })
  await p.getByRole('button', { name: /Kleiderschrank/ }).click()
  await p.text('Krone')
  assert(await p.locator('.run-shop .primary').isDisabled())
  await p.text(hats.brille[0])
  await p.text('Sonnenbrille kaufen')
  assert.deepEqual((await p.state()).runner, { coins: 100, hats: ['brille'], hat: 'brille' })
  await p.text('Fertig')
  // Leaving before the first gate does not count as a run.
  await p.getByRole('button', { name: 'Loslaufen' }).click()
  await p.locator('.lauf.count, .lauf.run').waitFor()
  await p.keyboard.press('Escape')
  await p.getByRole('button', { name: 'Lauf beenden' }).click()
  await p.locator('.lauf.menu').waitFor()
  assert.deepEqual((await p.state()).arcade, {})
  await begin(p)
  await p.keyboard.press('Escape')
  await p.locator('.lauf.pause').waitFor()
  await p.getByRole('button', { name: 'Einfach' }).click()
  assert.equal((await p.state()).runner.level, 0)
  await p.getByRole('button', { name: 'Auto' }).click()
  assert.equal((await p.state()).runner.level, undefined)
  await p.keyboard.press('Escape')
  await p.locator('.lauf.count, .lauf.run').waitFor()
  await p.keyboard.press('Escape')
  await p.locator('.lauf.pause').waitFor()
  const z = () => p.evaluate(() => document.querySelector('.lauf canvas').course.z)
  const before = await z()
  await p.waitForTimeout(300)
  assert.equal(await z(), before)
  await p.getByRole('button', { name: 'Weiterlaufen' }).click()
  await p.locator('.lauf.run').waitFor()
  await p.gates(2)
  // The back button pauses, ends the run and then leaves the game.
  await p.goBack()
  await p.locator('.lauf.pause').waitFor()
  // A double press must not end the run.
  await p.goBack()
  await p.locator('.lauf.pause').waitFor()
  await p.waitForTimeout(650)
  await p.goBack()
  await p.locator('.lauf.end').waitFor()
  assert.equal((await p.state()).arcade['run-1'].best, 2)
  await p.goBack()
  await p.locator('.run-promo').waitFor()
  await p.locator('.run-promo').click()
  await p.locator('.lauf.menu').waitFor()
  await p.keyboard.press('Escape')
  await p.locator('.run-promo').waitFor()
  assert.equal(await p.evaluate(() => document.documentElement.classList.contains('running')), false)
  return p
}

async function lost(browser) {
  const p = await open(browser)
  const lose = () => p.evaluate(() => {
    window.lose = document.querySelector('.lauf canvas').stage.renderer.getContext().getExtension('WEBGL_lose_context')
    window.lose.loseContext()
  })
  // Stay in the foreground. A blur would save the prompt before the graphics timeout.
  await begin(p)
  const shown = await firstPrompt(p, true)
  const before = await p.state()
  assert(!before.runner.recent?.includes(shown))
  await lose()
  await p.locator('.lauf.fail').waitFor()
  await p.waitForFunction((id) => JSON.parse(localStorage.getItem('bankly.de.v1')).runner.recent?.includes(id), shown)
  const after = await p.state()
  assert.deepEqual(after.runner, { ...before.runner, recent: [shown] })
  for (const key of ['arcade', 'days', 'flash']) assert.deepEqual(after[key], before[key])
  await p.text('Zurück')
  await p.locator('.run-promo').click()
  await begin(p)
  assert(!(await handIds(p)).includes(shown))

  // A restored context keeps the same run alive.
  await p.gates(2)
  await lose()
  await p.locator('.lauf.pause').waitFor()
  await p.evaluate(() => window.lose.restoreContext())
  await p.waitForFunction(() => !document.querySelector('.lauf canvas').stage.stopped)
  assert.deepEqual((await p.state()).arcade, after.arcade)
  await p.setViewportSize({ width: 844, height: 390 })
  await p.getByRole('button', { name: 'Weiterlaufen' }).click()
  await p.locator('.lauf.run').waitFor()
  assert.equal(await p.evaluate(() => document.querySelector('.lauf canvas').course.passed), 2)
  // A permanent loss after answering counts both gates exactly once.
  await lose()
  await p.locator('.lauf.pause').waitFor()
  const { seen, coins } = await p.locator('.lauf canvas').evaluate(({ course: c }) => ({ seen: c.seen, coins: c.coins }))
  await p.locator('.lauf.fail').waitFor()
  await p.waitForFunction(() => JSON.parse(localStorage.getItem('bankly.de.v1')).arcade['run-1'])
  const saved = await p.state()
  assert.deepEqual(saved.arcade, { 'run-1': { count: 1, best: 2 } })
  assert.deepEqual(saved.runner.recent, [shown, ...seen])
  assert.deepEqual(saved.flash, Object.fromEntries(seen.map((id) => [id, 1])))
  assert.equal(saved.runner.coins, coins)
  assert.equal(Object.values(saved.days).reduce((a, b) => a + b, 0), runTarget + 2)
  p.errors = p.errors.filter((e) => !/context lost/i.test(e))
  return p
}
// Leaving with one picture still decoding and the others in flight releases the unfinished scene.
async function abandoned(browser) {
  const p = await browser.newPage({ viewport: { width: 320, height: 680 }, reducedMotion: 'reduce' })
  p.errors = []
  p.on('pageerror', (e) => p.errors.push(e.message))
  await p.addInitScript((data) => {
    localStorage.setItem('bankly.de.v1', JSON.stringify(data))
    const fetch = window.fetch
    const decode = window.createImageBitmap
    window.pending = []
    let first = true
    window.fetch = (url, options) => {
      if (!/\/lauf\/.*\.webp/.test(url)) return fetch(url, options)
      if (first) {
        first = false
        return fetch(url, options)
      }
      const { signal } = options
      window.pending.push(signal)
      return new Promise((_, reject) => signal.addEventListener('abort', () => reject(signal.reason), { once: true }))
    }
    window.createImageBitmap = async (...args) => {
      const image = (window.decoded = await decode(...args))
      await new Promise((resolve) => (window.release = resolve))
      return image
    }
  }, { ...start, runner: { level: 0 } })
  await p.goto(url)
  await p.getByText('Üben', { exact: true }).filter({ visible: true }).first().click()
  await p.locator('.run-promo').click()
  await p.waitForFunction(() => window.release && window.pending.length)
  await p.evaluate(() => {
    const renderer = document.querySelector('.lauf.load canvas').stage.renderer
    const dispose = renderer.dispose.bind(renderer)
    window.disposals = 0
    renderer.dispose = () => {
      window.disposals++
      dispose()
    }
  })
  await p.keyboard.press('Escape')
  await p.locator('.run-promo').waitFor()
  await p.evaluate(() => window.release())
  await p.waitForFunction(() => window.decoded.width === 0)
  assert.equal(await p.evaluate(() => window.disposals), 1)
  assert(await p.evaluate(() => window.pending.every((signal) => signal.aborted)))
  return p
}
// The menu is there before the 3D picture. Who is quick starts as soon as everything is ready.
async function early(browser) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })
  const p = await context.newPage()
  p.setDefaultTimeout(25000)
  p.errors = []
  p.on('pageerror', (e) => p.errors.push(e.message))
  await p.addInitScript((data) => localStorage.setItem('bankly.de.v1', JSON.stringify(data)), start)
  let release
  const held = new Promise((resolve) => (release = resolve))
  const gameFiles = []
  p.on('request', (r) => {
    const path = new URL(r.url()).pathname
    if (/^\/assets\/run-|\.glb$/.test(path)) gameFiles.push(path)
  })
  await p.route('**/lauf/*.glb*', async (route) => (await held, route.continue()))
  await p.goto(url)
  await p.getByText('Üben', { exact: true }).filter({ visible: true }).first().click()
  await p.locator('.run-promo').waitFor()
  // The old timer used to fetch the entire runner after 700 ms on the practice page.
  await p.waitForTimeout(1000)
  assert.deepEqual(gameFiles, [], 'Üben lädt keine 3D-Dateien auf Vorrat')
  await p.locator('.run-promo').click()
  await p.locator('.lauf.load').getByRole('button', { name: 'Loslaufen' }).click()
  await p.getByRole('button', { name: 'Gleich geht’s los' }).waitFor()
  assert(await p.locator('.run-menubar .run-money').isDisabled())
  release()
  await p.locator('.lauf.run').waitFor()
  assert.equal(gameFiles.filter((file) => file.endsWith('.glb')).length, 4)
  await p.keyboard.press('Escape')
  await p.locator('.lauf.pause .run-quality small').getByText(/Bildpunkte/).waitFor()
  return p
}
async function code(browser) {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 812 }, hasTouch: true, isMobile: true, colorScheme: 'dark' })
  const p = await ctx.newPage()
  p.setDefaultTimeout(45000)
  p.errors = []
  p.on('pageerror', (err) => p.errors.push(err.message))
  await p.addInitScript(() => {
    if (!localStorage.getItem('bankly.de.v1')) localStorage.setItem('bankly.de.v1',
      JSON.stringify({ started: true, introduced: true, startAnimation: false, days: {}, runner: { level: 0 } }))
  })
  await p.goto(url)
  await p.locator('.profile').click()
  const profile = () => p.evaluate(() => JSON.parse(localStorage.getItem('bankly.de.v1')))
  const before = await profile()
  const input = p.getByLabel('Dev-Code für Fino Run', { exact: true })
  await input.waitFor()
  assert(await input.isVisible())
  // This device setting should propagate even if neither profile changed.
  const second = await ctx.newPage()
  second.setDefaultTimeout(9000)
  second.on('pageerror', (err) => p.errors.push(err.message))
  await second.goto(url)
  await second.locator('.profile').click()
  const otherInput = second.locator('#run-dev-code')
  await otherInput.waitFor()
  await input.fill('70940')
  await p.locator('.run-code .primary').click()
  await p.locator('.run-code [role=alert]').waitFor()
  assert.equal(await p.locator('.lauf').count(), 0)
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
  assert(await otherInput.isVisible())
  await input.fill('7094')
  await input.press('Enter')
  await otherInput.waitFor({ state: 'detached' })
  await second.locator('.mobileNav').getByText('Üben', { exact: true }).click()
  await second.locator('.run-promo').getByText('Loslaufen').waitFor()
  assert.equal(await second.locator('.lauf').count(), 0)
  await second.close()
  await p.locator('.lauf.menu').waitFor()
  assert.deepEqual(await profile(), before)
  await p.reload()
  const practice = () => p.locator('.mobileNav').getByText('Üben').click()
  await practice()
  await p.locator('.run-promo').getByText('Loslaufen').waitFor()
  await p.locator('.profile').click()
  await p.getByRole('group', { name: 'Grafik in „Fino Run“' }).waitFor()
  assert.equal(await p.locator('.run-code').count(), 0)
  assert.deepEqual(await profile(), before)
  return p
}

// The choice in the settings of the app is the one the game starts with.
async function choice(browser) {
  const p = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, serviceWorkers: 'block' })
  p.setDefaultTimeout(45000)
  p.errors = []
  p.on('pageerror', (e) => p.errors.push(e))
  await p.addInitScript((data) => localStorage.setItem('bankly.de.v1', JSON.stringify(data)), start)
  await p.goto(url)
  const level = () => p.evaluate(() => JSON.parse(localStorage.getItem('bankly.de.v1')).runner.level)
  const box = p.getByRole('group', { name: 'Grafik in „Fino Run“' })
  await p.locator('.profile').click()
  assert.equal(await box.getByRole('button', { name: 'Auto' }).getAttribute('aria-pressed'), 'true')
  assert.equal(await p.locator('.run-code').count(), 0)
  for (const [i, name] of ['Einfach', 'Mittel', 'Hoch', 'Ultra'].entries()) {
    await box.getByRole('button', { name }).click()
    assert.equal(await box.locator('[aria-pressed=true]').innerText(), name)
    assert.equal(await level(), i)
  }
  await box.getByRole('button', { name: 'Auto' }).click()
  assert.equal(await level(), undefined)
  // Ultra and Auto are still springing back by up to 2px after the clicks.
  // Measure the rendered rows once those button transitions have finished.
  await box.evaluate((el) =>
    Promise.allSettled(el.getAnimations({ subtree: true }).map((animation) => animation.finished)),
  )
  for (const width of [320, 360, 768, 1280]) {
    await p.setViewportSize({ width, height: 844 })
    const rows = await box.locator('button').evaluateAll((all) => all.map((b) => Math.round(b.getBoundingClientRect().top)))
    assert.equal(new Set(rows).size, 2, 'Grafikwahl bei ' + width)
    assert(rows[0] < rows[1] && rows.slice(1).every((top) => top === rows[1]))
  }
  await p.setViewportSize({ width: 390, height: 844 })
  await box.getByRole('button', { name: 'Mittel' }).click()
  await p.getByText('Üben', { exact: true }).filter({ visible: true }).first().click()
  // Turn the phone between creating the renderer and finishing the first scene.
  await p.setViewportSize({ width: 844, height: 390 })
  const held = Promise.withResolvers()
  await p.route('**/lauf/himmel-berge.webp*', async (route) => {
    await held.promise
    return route.continue()
  })
  const picture = p.waitForRequest('**/lauf/himmel-berge.webp*')
  await p.locator('.run-promo').click()
  await picture
  await p.waitForFunction(() => document.querySelector('.lauf.load canvas')?.stage?.level === 1)
  assert.equal(await p.locator('.lauf canvas').evaluate((c) => c.width), 1899)
  await p.setViewportSize({ width: 390, height: 844 })
  await p.waitForFunction(() => document.querySelector('.lauf.load canvas')?.clientWidth === 390)
  held.resolve()
  await p.locator('.lauf.menu').waitFor()
  const pixels = async () => {
    const { width, height, viewport, error } = await p.locator('.lauf canvas').evaluate((c) => {
      const gl = c.stage.renderer.getContext()
      return { width: c.width, height: c.height, viewport: [...gl.getParameter(gl.VIEWPORT)], error: gl.getError() }
    })
    assert.deepEqual(viewport, [0, 0, width, height])
    return [width, height, error]
  }
  assert.deepEqual(await pixels(), [877, 1899, 0])
  await begin(p)
  await p.keyboard.press('Escape')
  const quality = p.locator('.lauf.pause .run-quality')
  await quality.getByRole('button', { name: 'Auto' }).click()
  await quality.getByRole('button', { name: 'Einfach' }).click()
  assert.deepEqual(await pixels(), [780, 1688, 0])
  await p.setViewportSize({ width: 844, height: 390 })
  await p.waitForFunction(() => document.querySelector('.lauf canvas').height === 780)
  assert.deepEqual(await pixels(), [1688, 780, 0])
  await quality.getByRole('button', { name: 'Mittel' }).click()
  assert.deepEqual(await pixels(), [1899, 877, 0])
  assert.equal(await level(), 1)
  return p
}
// Trees and houses must not jump from light to dark when the street is laid out again every 5.4 m. The same place is drawn
// 0.1 mm before and after.
async function steady(browser) {
  const p = await open(browser)
  await p.evaluate(() => {
    window.requestAnimationFrame = () => 0
  })
  const jumps = await p.evaluate(async () => {
    const canvas = document.querySelector('.lauf canvas')
    const { stage, course } = canvas
    stage.setLevel(1)
    await stage.building
    stage.town.soft = true
    const draw = stage.post.render
    const set = (z, seen) => {
      course.z = z
      stage.swing = 1
      stage.post.render = seen ? draw : () => {}
      stage.frame(seen ? 1e-5 : 1 / 30)
    }
    stage.view = 'run'
    for (let i = 0; i < 20; i++) set(30, false)
    const [w, h] = [96, 208]
    const pen = Object.assign(document.createElement('canvas'), { width: w, height: h }).getContext('2d', { willReadFrequently: true })
    const look = (z) => {
      set(z, true)
      pen.drawImage(canvas, 0, 0, w, h)
      return pen.getImageData(0, 0, w, h).data
    }
    const list = []
    for (let n = 5; n < 10; n++) {
      const z = 16 + n * 5.4
      // Check three coins crossing the detail boundary at the same instant.
      if (n === 9) course.money = [-1, 0, 1].map(lane => ({ lane, y: 2, z: z + 32 }))
      for (let i = 0; i < 6; i++) set(z - 0.5 + i * 0.09, false)
      const [a, b] = [look(z - 1e-4), look(z + 1e-4)]
      // Largest change of a block of 8 x 8 points
      let most = 0
      for (let y = 0; y < h; y += 8) for (let x = 0; x < w; x += 8) {
        let sum = 0
        for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) sum += b[((y + j) * w + x + i) * 4 + 1] - a[((y + j) * w + x + i) * 4 + 1]
        most = Math.max(most, Math.abs(sum) / 64)
      }
      list.push(Math.round(most * 10) / 10)
    }
    // Replay the very same frame with and without camera clipping. Keep
    // lighting, animation, the road and the shadow pass identical.
    const { renderer, town, nature } = stage
    const gl = renderer.getContext()
    const rows = [town, nature]
    const trim = town.trim
    renderer.info.autoReset = false
    const capture = () => {
      renderer.info.reset()
      stage.town.hidden.visible = false
      stage.post.render(stage.scene, stage.camera)
      const rgba = new Uint8Array(canvas.width * canvas.height * 4)
      gl.readPixels(0, 0, canvas.width, canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, rgba)
      return { rgba, triangles: renderer.info.render.triangles }
    }
    for (const row of rows) {
      row.trim = () => {}
      row.slot = null
    }
    set(75, true)
    const full = capture()
    for (const row of rows) trim.call(row)
    const clipped = capture()
    return {
      list,
      saved: full.triangles - clipped.triangles,
      same: full.rgba.every((c, i) => c === clipped.rgba[i]),
      error: gl.getError(),
    }
  })
  assert(jumps.list.every((v) => v < 9), 'Springt beim Laufen: ' + jumps.list)
  assert(jumps.saved > 0, 'Unsichtbare Pflanzen und Gebäude bleiben auf der CPU')
  assert(jumps.same, 'Das Bild bleibt gleich')
  assert.equal(jumps.error, 0)
  const budget = await p.evaluate(() => {
    const { stage, course } = document.querySelector('.lauf canvas')
    const { track, effects: { bits } } = stage
    // Both sides of the detail boundary, the last visible coin and the first invisible one.
    course.money = [1, 32, 32.01, 95, 96].map(d => ({ lane: 0, y: 0.75, z: course.z + d }))
    const coins = (loose, level) => {
      track.level = level
      track.ctx.loose = loose
      track.frame(0, 0, false, false)
      return [track.coins.count, track.farCoins.count]
    }
    const batches = [coins(false, 0), coins(false, 1), coins(false, 2), coins(true, 1)]
    bits.clear()
    const size = bits.parts[0].count
    const add = (life, delay = 0) => bits.add(0, 0, 1, 0, 0, 0, 0, { r: 1, g: 1, b: 1 }, 0.1, life, { delay })
    const frame = dt => {
      bits.frame(dt)
      return bits.mesh.geometry.instanceCount
    }
    add(0.1)
    const counts = [frame(0.01)]
    for (let i = 1; i < size - 1; i++) add(0.1)
    add(0.4, 0.5)
    counts.push(frame(0.2))
    add(2)
    add(2)
    counts.push(frame(0.1), frame(0.8), frame(2))
    add(2)
    counts.push(frame(0.01))
    bits.clear()
    counts.push(frame(0))
    for (let i = 0; i < size + 8; i++) add(0.5)
    counts.push(frame(0.01))
    return { batches, counts, size, range: bits.parts[0].updateRanges }
  })
  assert.deepEqual(budget.batches, [[2, 2], [2, 2], [4, 0], [4, 0]])
  assert.deepEqual(budget.counts, [1, budget.size, budget.size, 2, 0, 1, 0, budget.size])
  assert.deepEqual(budget.range, [{ start: 0, count: budget.size * 4 }])
  return p
}
// No connection: the game says so and offers another try.
async function offline(browser) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })
  const p = await context.newPage()
  p.setDefaultTimeout(25000)
  p.errors = []
  await p.addInitScript((data) => localStorage.setItem('bankly.de.v1', JSON.stringify(data)), start)
  await p.route('**/lauf/*.glb*', (route) => route.abort())
  await p.goto(url)
  await p.getByText('Üben', { exact: true }).filter({ visible: true }).first().click()
  await p.locator('.run-promo').click()
  await p.getByText('Das Spiel lädt nicht').waitFor()
  await p.unroute('**/lauf/*.glb*')
  await p.getByRole('button', { name: 'Nochmal versuchen' }).click()
  await p.locator('.lauf.menu').waitFor()
  await p.route('**/assets/run-*.js', (route) => route.abort())
  await p.reload()
  await p.getByText('Üben', { exact: true }).filter({ visible: true }).first().click()
  await p.locator('.run-promo').click()
  await p.getByRole('alert').getByText('Das Spiel lädt nicht').waitFor()
  await p.getByRole('button', { name: 'Zurück' }).click()
  await p.locator('.run-promo').waitFor()
  return p
}

content()
balance()
rules()
tuning()
sight()
const launch = () =>
  chromium.launch({
    executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
    args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  })
// Two games at a time: without a graphics chip the processor draws them. Each has a browser of its own, because pages of
// one browser share the drawing process, and a test that draws without a break would hold up the other one.
const browsers = await Promise.all([launch(), launch()])
try {
  const all = { ticket, code, win, lose, leave, restart, lost, abandoned, early, steady, offline, shaders, choice, rewards }
  // node test-run.js lose offline: only these
  const names = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(all)
  const done = []
  const line = async (browser) => {
    for (let i = done.length; names[i]; i = done.length) {
      done.push(null)
      done[i] = (await Promise.allSettled([all[names[i]](browser)]))[0]
      // Finished rounds must not keep drawing while the next WebGL scene loads.
      for (const context of browser.contexts()) await context.close()
    }
  }
  await Promise.all(browsers.map(line))
  done.forEach((r, i) => r.status === 'rejected' && console.error(names[i], r.reason))
  assert(done.every((r) => r.status === 'fulfilled'))
  for (const { value: p } of done) assert.deepEqual(p.errors, [])
  console.log('Fino Run OK:', blitz.length, 'Blitzfragen, 30 Strecken und', names.join(', '))
} finally {
  await Promise.all(browsers.map((b) => b.close()))
}
