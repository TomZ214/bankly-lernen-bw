import { defineConfig } from 'vite'

// Keep the runtime and lesson data reusable across UI releases. The engine
// stays behind the game import, with a run- prefix for the offline cache.
export default defineConfig({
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
})
