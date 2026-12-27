import { skelett } from '@f-one/skelett/vite'
import babel from '@rolldown/plugin-babel'
import { tanstackRouter } from '@tanstack/router-plugin/vite'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Where the backend listens: the pages' /api goes there, while developing and in the preview
// the browser test runs against.
const api = { '/api': process.env.REFERENCE_API ?? 'http://localhost:8011' }

export default defineConfig({
  plugins: [
    // Writes app/routeTree.gen.ts from the files of routes/.
    tanstackRouter({ target: 'react', autoCodeSplitting: true }),
    react(),
    babel({ presets: [reactCompilerPreset()] }),
    skelett(),
  ],
  server: { proxy: api },
  preview: { proxy: api },
})
