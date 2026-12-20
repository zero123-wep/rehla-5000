import { useEffect, useState } from 'react'
import { Icon } from './Icon'

/* تنبيه «ثبّت التطبيق» — بيظهر بس لما المتصفح يسمح بالتثبيت، وبيختفي لو التطبيق متثبت. */
interface BipEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

const DISMISS_KEY = 'w5k.install.dismissed'

export function InstallPrompt() {
  const [evt, setEvt] = useState<BipEvent | null>(null)
  const [installed, setInstalled] = useState(false)
  const [isIOS, setIsIOS] = useState(false)
  const [dismissed, setDismissed] = useState(true)

  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (navigator as unknown as { standalone?: boolean }).standalone === true
    setInstalled(standalone)
    setIsIOS(/iphone|ipad|ipod/i.test(navigator.userAgent))

    const last = Number(localStorage.getItem(DISMISS_KEY) || 0)
    setDismissed(Date.now() - last < 7 * 864e5)

    const onPrompt = (e: Event) => {
      e.preventDefault()
      setEvt(e as BipEvent)
    }
    const onInstalled = () => {
      setInstalled(true)
      setEvt(null)
    }
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  if (installed) return null
  // على iOS مفيش beforeinstallprompt — بنقول الطريقة بس لو المستخدم لسه ما قفلش التنبيه
  const show = (evt || isIOS) && !dismissed
  if (!show) return null

  async function install() {
    if (!evt) return
    await evt.prompt()
    const choice = await evt.userChoice
    if (choice.outcome === 'accepted') setInstalled(true)
    setEvt(null)
  }

  function close() {
    localStorage.setItem(DISMISS_KEY, String(Date.now()))
    setDismissed(true)
  }

  return (
    <div className="anim-rise fixed inset-x-3 bottom-[86px] z-40 lg:inset-x-auto lg:left-6 lg:bottom-6 lg:w-[330px]">
      <div className="card flex items-center gap-3 p-3 shadow-lift">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-navy text-white">
          <Icon name="download" size={17} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[12.5px] font-bold text-navy">ثبّت التطبيق على شاشتك</p>
          <p className="text-[11px] leading-5 text-muted">
            {isIOS ? 'من زر المشاركة ← «إضافة إلى الشاشة الرئيسية».' : 'يفتح ملء الشاشة ويشتغل من غير نت.'}
          </p>
        </div>
        {evt ? (
          <button onClick={install} className="tap shrink-0 rounded-xl bg-navy px-3 py-2 text-[11.5px] font-bold text-white">
            ثبّت
          </button>
        ) : null}
        <button onClick={close} aria-label="إغلاق" className="tap shrink-0 rounded-lg p-1 text-muted">
          <Icon name="close" size={14} />
        </button>
      </div>
    </div>
  )
}
