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

// Keep the runtime and lesson data reusable across UI releases. The engine
// stays behind the game import, with a run- prefix for the offline cache.
export default defineConfig(({ command }) => ({
  define: { __RUN_REVISIONS__: JSON.stringify(command === 'build' ? runRevisions() : {}) },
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
