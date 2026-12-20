import fs from 'node:fs'

const read = (name) => JSON.parse(fs.readFileSync(new URL('../src/' + name + '.json', import.meta.url)))
const linked = new Set(Object.values(read('films')).flatMap((f) => f.lessons))
const byField = new Map()
// Preserve src/model.js ordering so each lesson keeps its permanent ID.
for (const file of ['early', 'late', 'bw', 'extra1', 'extra2', 'extraBW', 'praxis']) {
  for (const { lf, lessons } of read(file)) {
    if (!byField.has(lf)) byField.set(lf, [])
    byField.get(lf).push(...lessons)
  }
}
let count = 0
for (const [lf, items] of byField) {
  items.forEach((lesson, i) => {
    const id = lf + '-' + i
    count++
    if (!linked.has(id)) console.log(id, lesson.title)
  })
}
console.log(linked.size + ' von ' + count + ' Lektionen mit einem zugeordneten Video')
