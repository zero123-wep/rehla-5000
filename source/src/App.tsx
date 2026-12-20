import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Layout } from './components/Layout'
import { useApp } from './state/AppContext'
import Dashboard from './pages/Dashboard'
import Journey from './pages/Journey'
import LearnSession from './pages/LearnSession'
import Review from './pages/Review'
import Progress from './pages/Progress'
import Settings from './pages/Settings'
import Admin from './pages/Admin'
import Words from './pages/Words'

export function App() {
  const { ready, user } = useApp()
  const location = useLocation()
  if (!ready) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-bg">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-[3px] border-line border-t-navy" />
          <p className="text-[13px] text-muted">بنجهّز كلماتك…</p>
        </div>
      </div>
    )
  }
  const reduce = user.settings.reduceMotion
  return (
    <Layout>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={location.pathname}
          initial={{ opacity: 0, y: reduce ? 0 : 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: reduce ? 0 : -6 }}
          transition={{ duration: reduce ? 0 : 0.24, ease: [0.22, 0.9, 0.3, 1] }}
        >
          <Routes location={location}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/lesson" element={<LearnSession />} />
            <Route path="/review" element={<Review />} />
            <Route path="/words" element={<Words />} />
            <Route path="/progress" element={<Progress />} />
            <Route path="/journey" element={<Journey />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </motion.div>
      </AnimatePresence>
    </Layout>
  )
}
