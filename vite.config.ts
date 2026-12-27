import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  // Relative paths so the build works on GitHub Pages (/weekblocks/) and locally.
  base: './',
  plugins: [react(), tailwindcss()],
})
