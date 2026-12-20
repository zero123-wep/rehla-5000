import { build } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
import fs from 'node:fs'

const BUILD_ID = Date.now().toString(36)

await build({
  configFile: false,
  base: './',
  plugins: [(await import('@vitejs/plugin-react')).default(), (await import('@tailwindcss/vite')).default(), viteSingleFile()],
  define: { __SINGLE__: 'true', __APP_VERSION__: JSON.stringify(JSON.parse(fs.readFileSync('package.json','utf8')).version), __BUILD_ID__: JSON.stringify(BUILD_ID) },
  build: { outDir: 'dist-single', cssCodeSplit: false, assetsInlineLimit: 100000000, chunkSizeWarningLimit: 4000 },
})

// ملفات PWA: مانيفست + service worker + أيقونات
const KEEP = ['index.html', 'sw.js', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png']
for (const f of KEEP) {
  if (f === 'index.html') continue
  fs.copyFileSync('public/' + f, 'dist-single/' + f)
}

// نسخة الكاش بتتغير مع كل بناء، فأي نشر بيمسح كاش النسخة القديمة
const buildId = BUILD_ID
const swPath = 'dist-single/sw.js'
fs.writeFileSync(swPath, fs.readFileSync(swPath, 'utf8').replaceAll('__BUILD__', buildId))

const p = 'dist-single/index.html'
let html = fs.readFileSync(p, 'utf8')
html = html.replace(/<link rel="apple-touch-icon"[^>]*>/, '<link rel="apple-touch-icon" href="./icon-192.png" />')
fs.writeFileSync(p, html)

for (const f of fs.readdirSync('dist-single')) {
  if (!KEEP.includes(f)) fs.rmSync('dist-single/' + f, { recursive: true, force: true })
}

console.log('files:', fs.readdirSync('dist-single').join(', '), '| html bytes:', fs.statSync(p).size, '| cache:', buildId)
