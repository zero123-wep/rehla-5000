import type { ReactNode, ButtonHTMLAttributes } from 'react'
import { useEffect, useState } from 'react'
import { speak } from '../audio/voiceEngine'
import { Icon } from './Icon'
import { useApp } from '../state/AppContext'

/* ---------------- أزرار ---------------- */
type Variant = 'primary' | 'soft' | 'ghost' | 'gold' | 'danger' | 'green'

const variants: Record<Variant, string> = {
  primary: 'bg-navy text-white hover:bg-navy-2 shadow-[0_6px_18px_-8px_rgba(16,35,63,0.7)]',
  soft: 'bg-white text-navy border border-line hover:border-navy-3/40 hover:bg-surface-2',
  ghost: 'bg-transparent text-muted hover:text-navy hover:bg-white/70',
  gold: 'bg-gold text-white hover:brightness-105',
  green: 'bg-green text-white hover:brightness-105',
  danger: 'bg-danger-soft text-danger hover:bg-danger/15',
}

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  full,
  className = '',
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: 'sm' | 'md' | 'lg'; full?: boolean }) {
  const sizes = {
    sm: 'text-[13px] px-3 py-1.5 rounded-xl',
    md: 'text-sm px-4 py-2.5 rounded-2xl',
    lg: 'text-[15px] px-6 py-3.5 rounded-2xl',
  }
  return (
    <button
      {...rest}
      className={`tap inline-flex items-center justify-center gap-2 font-semibold active:scale-[0.98] disabled:opacity-45 disabled:active:scale-100 ${variants[variant]} ${sizes[size]} ${full ? 'w-full' : ''} ${className}`}
    >
      {children}
    </button>
  )
}

/* ---------------- بطاقات ---------------- */
export function Card({ children, className = '', pad = true, onClick }: { children: ReactNode; className?: string; pad?: boolean; onClick?: (e: React.MouseEvent<HTMLDivElement>) => void }) {
  return (
    <div onClick={onClick} className={`card ${pad ? 'p-4 sm:p-5' : ''} ${className}`}>
      {children}
    </div>
  )
}

export function SectionTitle({ children, sub }: { children: ReactNode; sub?: string }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <h2 className="min-w-0 flex-1 text-[17px] font-bold leading-7 text-navy">{children}</h2>
      {sub && (
        <span className="shrink-0 overflow-visible py-1 text-[17px] font-medium leading-7 text-[#64748b]">
          {sub}
        </span>
      )}
    </div>
  )
}

/* ---------------- تقدم ---------------- */
export function ProgressBar({ value, tone = 'navy', height = 10 }: { value: number; tone?: 'navy' | 'green' | 'gold'; height?: number }) {
  const colors = { navy: 'bg-navy', green: 'bg-green', gold: 'bg-gold' }
  return (
    <div className="w-full overflow-hidden rounded-full bg-[#eef1f6]" style={{ height }}>
      <div
        className={`h-full rounded-full ${colors[tone]} transition-[width] duration-700 ease-out`}
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      />
    </div>
  )
}

export function Ring({
  value,
  size = 92,
  stroke = 9,
  label,
  sub,
  tone = 'green',
}: {
  value: number
  size?: number
  stroke?: number
  label?: string
  sub?: string
  tone?: 'green' | 'navy' | 'gold'
}) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const [shown, setShown] = useState(0)
  useEffect(() => {
    const t = setTimeout(() => setShown(value), 120)
    return () => clearTimeout(t)
  }, [value])
  const colors = { green: '#2e9e6b', navy: '#10233f', gold: '#d9932f' }
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#eef1f6" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={colors[tone]}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (c * Math.min(100, Math.max(0, shown))) / 100}
          style={{ transition: 'stroke-dashoffset 900ms cubic-bezier(.22,.9,.3,1)' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-lg font-extrabold text-navy">{label ?? `${Math.round(value)}%`}</span>
        {sub && <span className="text-[10px] text-muted">{sub}</span>}
      </div>
    </div>
  )
}

export function Stat({ icon, value, label, tone = 'navy' }: { icon: ReactNode; value: ReactNode; label: string; tone?: 'navy' | 'green' | 'gold' }) {
  const bg = { navy: 'bg-[#eef2f8]', green: 'bg-green-soft', gold: 'bg-gold-soft' }
  return (
    <div className="card flex items-center gap-3 p-3.5">
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${bg[tone]}`}>{icon}</span>
      <div className="min-w-0">
        <div className="text-[17px] font-extrabold leading-tight text-navy">{value}</div>
        <div className="truncate text-[11px] text-muted">{label}</div>
      </div>
    </div>
  )
}

export function Chip({ children, tone = 'navy' }: { children: ReactNode; tone?: 'navy' | 'green' | 'gold' | 'muted' | 'danger' }) {
  const tones = {
    navy: 'bg-[#eef2f8] text-navy-2',
    green: 'bg-green-soft text-green',
    gold: 'bg-gold-soft text-gold',
    muted: 'bg-[#f1f3f7] text-muted',
    danger: 'bg-danger-soft text-danger',
  }
  return <span className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold ${tones[tone]}`}>{children}</span>
}

/* ---------------- صوت ---------------- */
export function SpeakButton({
  text,
  label,
  size = 'md',
  variant = 'soft',
  slow,
}: {
  text: string
  label?: string
  size?: 'sm' | 'md'
  variant?: Variant
  slow?: boolean
}) {
  const { user } = useApp()
  const [busy, setBusy] = useState(false)
  const play = async () => {
    if (!user.settings.voiceEnabled) return
    setBusy(true)
    try {
      await speak(text, {
        rate: slow ? Math.max(0.5, user.settings.rate - 0.2) : user.settings.rate,
        accent: user.settings.accent,
        voiceName: user.settings.voiceName,
      })
    } finally {
      setBusy(false)
    }
  }
  return (
    <button
      onClick={play}
      disabled={busy}
      aria-label={label ? undefined : `اسمع ${text}`}
      className={`tap inline-flex items-center justify-center gap-1.5 rounded-full font-semibold active:scale-95 ${
        size === 'sm' ? 'h-8 w-8 text-sm' : 'h-10 gap-2 px-3 text-[13px]'
      } ${variant === 'soft' ? 'border border-line bg-white text-navy hover:border-navy-3/40' : variants[variant]}`}
    >
      <Icon name={busy ? 'pause' : 'volume'} size={size === 'sm' ? 15 : 17} />
      {label && size !== 'sm' && <span>{label}</span>}
    </button>
  )
}

/* ---------------- حالات ---------------- */
export function EmptyState({ icon, title, desc, action }: { icon?: ReactNode; title: string; desc?: string; action?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center gap-2 px-6 py-10 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#eef2f8] text-navy-2">{icon ?? <Icon name="info" size={22} />}</div>
      <h3 className="text-[15px] font-bold text-navy">{title}</h3>
      {desc && <p className="max-w-sm text-[13px] leading-6 text-muted">{desc}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title?: string; children: ReactNode }) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal>
      <div className="absolute inset-0 bg-navy/35 backdrop-blur-[2px]" onClick={onClose} />
      <div className="anim-rise relative z-10 w-full max-w-lg rounded-t-3xl bg-white p-5 shadow-lift sm:rounded-3xl">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-[15px] font-bold text-navy">{title}</h3>
          <button onClick={onClose} className="tap rounded-full p-1.5 text-muted hover:bg-bg" aria-label="إغلاق">
            <Icon name="close" size={16} />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function ToastHost() {
  const { toasts, dismissToast } = useApp()
  return (
    <div className="pointer-events-none fixed inset-x-0 top-14 z-[60] flex flex-col items-center gap-2 px-4 lg:top-4">
      {toasts.map((t) => (
        <button
          key={t.id}
          onClick={() => dismissToast(t.id)}
          className={`anim-rise pointer-events-auto rounded-2xl px-4 py-2.5 text-[13px] font-semibold shadow-lift ${
            t.kind === 'err' ? 'bg-danger text-white' : t.kind === 'info' ? 'bg-navy text-white' : 'bg-green text-white'
          }`}
        >
          {t.msg}
        </button>
      ))}
    </div>
  )
}

/* ---------------- عناصر الدرس ---------------- */
export function EnText({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <span dir="ltr" className={`en ${className}`}>
      {children}
    </span>
  )
}

export function KeyHint({ children }: { children: ReactNode }) {
  return <kbd className="rounded-md border border-line bg-surface-2 px-1.5 py-0.5 text-[11px] text-muted">{children}</kbd>
}
