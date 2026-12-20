import { defineConfig } from 'vite'
import { readFileSync } from 'node:fs'
const VERSION = JSON.parse(readFileSync('package.json','utf8')).version
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  define: { __SINGLE__: 'false', __APP_VERSION__: JSON.stringify(VERSION), __BUILD_ID__: JSON.stringify(Date.now().toString(36)) },
  base: './',
  plugins: [react(), tailwindcss()],
  build: {
    outDir: 'dist',
    chunkSizeWarningLimit: 1200,
  },
})
