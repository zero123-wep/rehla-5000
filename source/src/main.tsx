import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import './index.css'
import { AppProvider } from './state/AppContext'
import { App } from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter>
      <AppProvider>
        <App />
      </AppProvider>
    </HashRouter>
  </StrictMode>,
)

// PWA: تسجيل service worker بعد التحميل
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    const hadController = Boolean(navigator.serviceWorker.controller)
    let reloading = false
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      // إعادة تحميل مرة واحدة بس، لما نسخة جديدة تاخد السيطرة (مش أول تثبيت)
      if (!hadController || reloading) return
      reloading = true
      window.location.reload()
    })

    navigator.serviceWorker
      .register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL, updateViaCache: 'none' })
      .then((reg) => {
        reg.addEventListener('updatefound', () => {
          const sw = reg.installing
          sw?.addEventListener('statechange', () => {
            if (sw.state === 'installed' && navigator.serviceWorker.controller) {
              sw.postMessage('skip-waiting')
            }
          })
        })
        void reg.update()
        // فحص نسخة جديدة كل ما يرجع للتطبيق، وكل ساعة لو فاتح
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') void reg.update()
        })
        setInterval(() => void reg.update(), 60 * 60 * 1000)
      })
      .catch(() => {})
  })
}
