import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { skelett } from './build/vite.js'

// Skelett is built by the apps that take it. This is for its own Storybook.
export default defineConfig({
  plugins: [react(), skelett()],
})
