import { defineConfig } from 'vite'
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'

// The 3D tools write into public/, outside Vite's normal asset pipeline.
// Changing one model should not invalidate the entire world.
function runRevisions() {
  const dir = new URL('./public/lauf/', import.meta.url)
  return Object.fromEntries(readdirSync(dir).filter((file) => /\.(glb|webp)$/.test(file)).sort().map((file) => {
    const bytes = readFileSync(new URL(file, dir))
    return [file, createHash('sha256').update(bytes).digest('hex').slice(0, 16)]
  }))
}

// A clip is one download. Its four parts must be from the same release, even
// if a deployment happens between opening the player and saving the film.
function filmRevisions() {
  const films = JSON.parse(readFileSync(new URL('./src/films.json', import.meta.url)))
  return Object.fromEntries(Object.keys(films).map((id) => {
    const hash = createHash('sha256')
    let bytes = 0
    for (const ext of ['.mp4', '.vtt', '.jpg', '-klein.webp']) {
      const file = readFileSync(new URL('./public/filme/' + id + ext, import.meta.url))
      bytes += file.byteLength
      hash.update(file)
    }
    return [id, { bytes, version: hash.digest('hex') }]
  }))
}

// Keep the runtime and lesson data reusable across UI releases. The engine
// stays behind the game import, with a run- prefix for the offline cache.
export default defineConfig(({ command }) => ({
  define: {
    __RUN_REVISIONS__: JSON.stringify(command === 'build' ? runRevisions() : {}),
    __FILM_REVISIONS__: JSON.stringify(command === 'build' ? filmRevisions() : {}),
  },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'run-engine', test: /[\\/]node_modules[\\/]three[\\/]/ },
            { name: 'lessons', test: /[\\/]src[\\/](early|late|bw|extra1|extra2|extraBW|praxis|mehr)\.json$/ },
            { name: 'react', test: /[\\/]node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
          ],
        },
      },
    },
  },
}))
