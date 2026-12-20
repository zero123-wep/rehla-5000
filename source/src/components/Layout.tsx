import { NavLink, useLocation } from 'react-router-dom'
import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { useApp } from '../state/AppContext'
import { ProgressBar, Sheet, ToastHost } from './ui'
import { Icon, type IconName } from './Icon'
import { InstallPrompt } from './InstallPrompt'

const NAV: { to: string; label: string; icon: IconName }[] = [
  { to: '/', label: 'الرئيسية', icon: 'home' },
  { to: '/lesson', label: 'كلمات اليوم', icon: 'book' },
  { to: '/review', label: 'المراجعة', icon: 'repeat' },
  { to: '/words', label: 'بنك الكلمات', icon: 'list' },
  { to: '/progress', label: 'التقدم', icon: 'chart' },
  { to: '/settings', label: 'الإعدادات', icon: 'gear' },
]

const BOTTOM = NAV.slice(0, 4)

export function Layout({ children }: { children: ReactNode }) {
  const { user, lessons } = useApp()
  const words = Object.values(user.words)
  const mastered = words.filter((w) => w.intervalDays >= 14).length
  const availableWords = lessons.reduce((s, l) => s + (l.teaching?.words.length ?? 0), 0)
  const pct = availableWords ? Math.round((mastered / availableWords) * 100) : 0
  const [more, setMore] = useState(false)
  const location = useLocation()

  useEffect(() => {
    setMore(false)
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [location.pathname])

  return (
    <div className={user.settings.reduceMotion ? 'reduce-motion' : ''}>
      {/* شريط علوي للموبايل */}
      <header className="sticky top-0 z-30 border-b border-line/80 bg-bg/85 backdrop-blur-md lg:hidden">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-2.5">
          <div className="flex items-center gap-2">
            <Logo small />
            <div className="leading-tight">
              <div className="text-[13px] font-extrabold text-navy">رحلة الـ5000 كلمة</div>
              <div className="text-[10px] text-muted">{mastered} كلمة متقنة</div>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-gold-soft px-2 py-1 text-[11px] font-bold text-gold">
              <Icon name="flame" size={12} /> {user.streak}
            </span>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-6xl gap-6 px-0 lg:px-6">
        {/* سايدبار الديسكتوب */}
        <aside className="sticky top-0 hidden h-dvh w-[268px] shrink-0 flex-col border-l border-line bg-surface/70 px-4 py-5 backdrop-blur lg:flex">
          <div className="mb-5 flex items-center gap-2.5 px-1">
            <Logo />
            <div>
              <div className="text-[15px] font-extrabold leading-tight text-navy">رحلة الـ5000 كلمة</div>
              <div className="text-[11px] text-muted">حفظ كلمات الكتاب.. مش قرايتها</div>
            </div>
          </div>

          <nav className="flex flex-1 flex-col gap-1">
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `tap flex items-center gap-3 rounded-2xl px-3 py-2.5 text-[13.5px] font-semibold ${
                    isActive ? 'bg-navy text-white shadow-[0_8px_20px_-14px_rgba(16,35,63,0.9)]' : 'text-ink/75 hover:bg-white'
                  }`
                }
              >
                <Icon name={item.icon} size={18} />
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>

          <div className="mt-3 rounded-2xl border border-line bg-white p-3">
            <div className="mb-2 flex items-center justify-between text-[11px] font-semibold text-muted">
              <span>من الكلمات المتاحة</span>
              <span className="text-navy">{pct}%</span>
            </div>
            <ProgressBar value={pct} height={8} />
            <div className="mt-2 flex items-center justify-between text-[11px] text-muted">
              <span>{mastered} كلمة متقنة من {words.length}</span>
              <span dir="ltr" className="en text-[10px] text-muted/80">v{__APP_VERSION__}</span>
            </div>
          </div>
        </aside>

        {/* المحتوى */}
        <main className="min-w-0 flex-1 pb-28 lg:pb-10 lg:pt-6">
          <div className="mx-auto max-w-3xl px-4 pt-4 lg:px-0">{children}</div>
        </main>
      </div>

      {/* نافيجيشن سفلي للموبايل */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden">
        <div className="mx-auto flex max-w-3xl items-stretch">
          {BOTTOM.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[10.5px] font-semibold ${
                  isActive ? 'text-navy' : 'text-muted'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span className={isActive ? '' : 'opacity-60'}>
                    <Icon name={item.icon} size={20} />
                  </span>
                  <span>{item.label}</span>
                  <span className={`mt-0.5 h-[3px] w-6 rounded-full ${isActive ? 'bg-navy' : 'bg-transparent'}`} />
                </>
              )}
            </NavLink>
          ))}
          <button onClick={() => setMore(true)} className="flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[10.5px] font-semibold text-muted">
            <span className="opacity-70">
              <Icon name="menu" size={20} />
            </span>
            <span>المزيد</span>
            <span className="mt-0.5 h-[3px] w-6 rounded-full bg-transparent" />
          </button>
        </div>
      </nav>

      <Sheet open={more} onClose={() => setMore(false)} title="كل الصفحات">
        <div className="grid grid-cols-2 gap-2">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className="tap flex items-center gap-2 rounded-2xl border border-line bg-white px-3 py-3 text-[13px] font-semibold text-navy"
            >
              <Icon name={item.icon} size={17} />
              {item.label}
            </NavLink>
          ))}
        </div>
      </Sheet>

      <InstallPrompt />
      <ToastHost />
    </div>
  )
}

function Logo({ small }: { small?: boolean }) {
  const s = small ? 30 : 38
  return (
    <span
      className="flex shrink-0 items-center justify-center rounded-2xl bg-navy text-white"
      style={{ width: s, height: s }}
      aria-hidden
    >
      <svg width={s * 0.6} height={s * 0.6} viewBox="0 0 24 24" fill="none">
        <path d="M4 5.5C4 4.67 4.67 4 5.5 4H11v15H5.5A1.5 1.5 0 0 1 4 17.5v-12Z" fill="currentColor" opacity=".9" />
        <path d="M13 4h5.5c.83 0 1.5.67 1.5 1.5v12c0 .83-.67 1.5-1.5 1.5H13V4Z" fill="currentColor" opacity=".55" />
        <circle cx="18" cy="7" r="3.2" fill="#d9932f" />
      </svg>
    </span>
  )
}
