import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

// Exercise the built worker against local files. Count JS bodies consumed by
// text(), separately from bytes that must still be stored for offline use.
const html = readFileSync('dist/index.html', 'utf8')
const scripts = html.match(/\/assets\/[\w-]+\.js/g)
const assets = readdirSync('dist/assets', { recursive: true }).map((name) => '/assets/' + name)
const sheets = assets.filter((path) => /^\/assets\/(?:usd|valuta|wiso)-[\w-]{8}\.pdf$/.test(path))
assert.deepEqual(sheets.map(path => path.split('/').pop().split('-')[0]).sort(), ['usd', 'valuta', 'wiso'])
const sheet = sheets.find(path => path.startsWith('/assets/wiso-'))
const game = assets.filter((path) => path.startsWith('/assets/run-'))
const bank = game.find((path) => path.startsWith('/assets/run-questions-'))
const files = new Map([['/', html]])
const saved = new Map()
const reads = []
function response(path, bytes) {
  const res = new Response(bytes)
  res.text = () => {
    if (/\.(?:m?js|pdf)$/.test(path)) reads.push(path)
    return Response.prototype.text.call(res)
  }
  return res
}
const store = {
  keys: () => [...saved.keys()].map((path) => ({ url: 'https://bankly.test' + path })),
  match: (path) => saved.has(path) ? response(path, saved.get(path)) : undefined,
  put: async (path, res) => saved.set(path, await res.arrayBuffer()),
  delete: (request) => saved.delete(new URL(request.url).pathname),
}
const handlers = {}
const worker = {
  URL, Response, setTimeout, clearTimeout, location: { origin: 'https://bankly.test' },
  self: { addEventListener(name, fn) { handlers[name] = fn } }, caches: { open: async () => store },
  fetch: async (path) => response(path, files.get(path) ?? readFileSync('dist' + path)),
}
runInNewContext(readFileSync('dist/sw.js', 'utf8'), worker)
await worker.fill()
assert(!game.some((path) => saved.has(path)))
assert(!sheets.some(path => saved.has(path)))
for (const path of ['/assets/private.pdf', sheet + '?file=private.pdf']) {
  const request = new Request('https://bankly.test' + path)
  handlers.fetch({ request, respondWith: () => assert.fail('Unexpected PDF cache access') })
}
assert.deepEqual(reads, [])
const independent = scripts.filter((path) => /^\/assets\/(lessons|react|rolldown-runtime)-[\w-]{8}\.js$/.test(path))
assert(independent.length, 'Expected a separate runtime or lesson chunk')
for (const path of independent)
  assert.doesNotMatch(readFileSync('dist' + path, 'utf8'), /\brun-[\w-]+\.(js|css)/)
const bytes = (paths) => paths.reduce((sum, path) => sum + saved.get(path).byteLength, 0)
for (const used of [bank, game.find((path) => path.endsWith('.css'))]) {
  await store.put(used, await worker.fetch(used))
  reads.length = 0
  await worker.fill()
  assert(scripts.every((path) => saved.has(path)))
  assert.deepEqual(game.filter((path) => saved.has(path)), used === bank ? [bank] : game)
  console.log(used, bytes(reads), 'von', bytes(scripts), 'JS-Bytes als Text gelesen')
  assert.deepEqual(reads.sort(), scripts.filter((path) => !independent.includes(path)).sort())
}

// Evicted chunks still need to be restored, even on an unchanged launch.
for (const path of independent) assert(saved.delete(path))
await worker.fill()
assert(independent.every((path) => saved.has(path)))

// A new, unfamiliar chunk can introduce game files. Keep those, and remove
// them again with the chunk when the following version drops the reference.
const extra = '/assets/react-tools-NextVer1.js'
const dependency = '/assets/run-extra-NextVer1.js'
files.set('/', html + '<script src="' + extra + '"></script>')
files.set(extra, "import('" + dependency + "')")
await assert.rejects(worker.fill(), { code: 'ENOENT' })
assert.equal(await store.match('/').text(), html)
files.set(dependency, 'export default 1')
await worker.fill()
assert(saved.has(extra) && saved.has(dependency))
files.set('/', html)
await worker.fill()
assert(!saved.has(extra) && !saved.has(dependency))

// An old refresh is still waiting for a missing picture when a new release
// arrives. It must not restore the old HTML after the new code replaced it.
// Simulate a device without the game, which also imports the old entry.
for (const path of game) saved.delete(path)
const main = scripts.find((path) => path.startsWith('/assets/index-'))
const replacement = '/assets/index-NextVer2.js'
const picture = '/fino/kopf.webp'
assert(saved.delete(picture))
const started = Promise.withResolvers()
const resume = Promise.withResolvers()
const original = worker.fetch
worker.fetch = async (path) => {
  if (path === picture) {
    worker.fetch = original
    started.resolve()
    await resume.promise
  }
  return original(path)
}
const previous = worker.fill()
await started.promise
files.set('/', html.replaceAll(main, replacement))
files.set(replacement, readFileSync('dist' + main))
const update = worker.fill()
await new Promise(setImmediate)
resume.resolve()
await Promise.all([previous, update])
assert.equal(await store.match('/').text(), files.get('/'))
assert(!saved.has(main))
assert(files.get('/').match(/\/assets\/[\w.-]+/g).every((path) => saved.has(path)))

// Another tab finishes updating while the navigation itself is in flight.
// The fallback must point at the files still present when the request fails.
const navigation = Promise.withResolvers()
worker.fetch = (path) => path === '/?lernen' ? navigation.promise : original(path)
const opening = worker.open({ request: '/?lernen', waitUntil() {} })
files.set('/', html)
await worker.fill()
assert(!saved.has(replacement))
navigation.reject(Error('offline'))
assert.equal(await (await opening).text(), html)

// Traverse actual nested Vite imports, retaining only visited assets.
const archive = assets.find((path) => /\/past-archive-.*\.js$/.test(path))
const style = assets.find((path) => /\/past-archive-.*\.css$/.test(path))
const reader = assets.find((path) => /\/paper-pdf-.*\.js$/.test(path))
const pdfWorker = assets.find((path) => /\/pdf\.worker\.min-.*\.mjs$/.test(path))
const decoder = assets.find((path) => path.endsWith('/openjpeg_nowasm_fallback.js'))
const visited = [archive, style, reader, pdfWorker, decoder, sheet]
assert(visited.every((path) => path && !saved.has(path)))
async function visit(path) {
  let write
  await worker.fixed({ request: path, waitUntil(promise) { write = promise } })
  assert(write)
  await write
}
async function checkModules(scripts, paths) {
  const requests = []
  worker.fetch = (path) => {
    requests.push(path)
    return original(path)
  }
  reads.length = 0
  await worker.fill()
  worker.fetch = original
  assert.deepEqual(requests, ['/'])
  assert.deepEqual(reads, scripts)
  for (const path of paths) assert(saved.has(path), path)
}
await checkModules([], [main])
await visit(archive)
await visit(style)
await checkModules([main], [archive, style])
// Only the selected public PDF survives cleanup. Never read a PDF as JS,
// fetch a sibling, or retain an older version with the same sheet ID.
const oldSheet = '/assets/wiso-Previous.pdf'
await store.put(oldSheet, new Response('old sheet'))
await visit(sheet)
await checkModules([main, archive], [archive, style, sheet])
assert(!saved.has(oldSheet))
assert.deepEqual(sheets.filter(path => saved.has(path)), [sheet])
await visit(reader)
await visit(pdfWorker)
await visit(decoder)
await visit(bank) // Shared entry must still be read just once.
const old = '/assets/pdfjs-0.1.0/openjpeg_nowasm_fallback.js'
await store.put(old, new Response(''))
await checkModules([main, archive, reader], [...visited, bank])
assert(!saved.has(old))
assert(!saved.has(decoder.replace('openjpeg', 'jbig2')))

// A changed archive is downloaded only on demand. A navigation leaves the
// previous version usable until the next idle refresh.
files.set('/', html.replaceAll(main, replacement))
files.set(replacement, "import('./past-archive-NextVer3.js')")
await worker.fill(false)
assert(visited.every((path) => saved.has(path)))
await checkModules([replacement], [replacement])
assert(visited.every((path) => !saved.has(path)))
