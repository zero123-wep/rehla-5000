import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '../state/AppContext'
import { hasContent, lessonLabel } from '../data/curriculum'
import { Card, Chip, EmptyState, EnText, Button } from '../components/ui'
import { speak } from '../audio/voiceEngine'
import { Icon } from '../components/Icon'
import type { LessonWord, WordState } from '../data/types'
import { daysUntil, wordState, WORD_STATE_TONE } from '../data/srs'
import { WORD_STATE_LABEL } from '../data/types'
import { voiceOpts } from './LearnSession'

type Filter = 'all' | WordState

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: 'الكل' },
  { key: 'learning', label: 'قيد التعلم' },
  { key: 'review', label: 'تحتاج مراجعة' },
  { key: 'mastered', label: 'متقنة' },
  { key: 'longterm', label: 'مدى طويل' },
]

export default function Words() {
  const { lessons, user } = useApp()
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const now = new Date()

  const rows = useMemo(() => {
    const out: { word: LessonWord; lessonId: string; lessonTitle: string }[] = []
    lessons.filter(hasContent).forEach((l) => {
      l.teaching!.words.forEach((w) => out.push({ word: w, lessonId: l.id, lessonTitle: lessonLabel(l) }))
    })
    return out
  }, [lessons])

  const filtered = rows.filter(({ word }) => {
    const rec = user.words[word.id]
    const st = wordState(rec, now)
    if (filter !== 'all' && st !== filter) return false
    if (!q.trim()) return true
    const needle = q.trim().toLowerCase()
    return word.en.toLowerCase().includes(needle) || word.ar.includes(needle)
  })

  const counts = rows.reduce(
    (acc, { word }) => {
      const st = wordState(user.words[word.id], now)
      acc[st] += 1
      return acc
    },
    { new: 0, learning: 0, review: 0, mastered: 0, longterm: 0 } as Record<WordState, number>,
  )

  if (!rows.length) {
    return (
      <EmptyState
        icon={<Icon name="list" size={22} />}
        title="مفيش كلمات لسه"
        desc="الكلمات بتظهر هنا أول ما تبدأ أول جلسة."
        action={
          <Link to="/lesson">
            <Button variant="soft">ابدأ كلمات اليوم</Button>
          </Link>
        }
      />
    )
  }

  return (
    <div className="space-y-3">
      <div>
        <h1 className="text-[22px] font-extrabold text-navy">بنك الكلمات</h1>
        <p className="mt-1 text-[13px] text-muted">
          {rows.length} كلمة متاحة · {counts.mastered + counts.longterm} متقنة · {counts.review} تحتاج مراجعة
        </p>
      </div>

      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="دوّر على كلمة أو معنى…"
        className="w-full rounded-2xl border border-line bg-white px-4 py-3 text-[13px] outline-none focus:border-navy-3/40"
      />

      <div className="flex flex-wrap gap-1.5">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`tap rounded-full border px-3 py-1.5 text-[12px] font-semibold ${
              filter === f.key ? 'border-navy bg-navy text-white' : 'border-line bg-white text-navy'
            }`}
          >
            {f.label}
            {f.key !== 'all' && <span className="mr-1 opacity-70">{counts[f.key as WordState]}</span>}
          </button>
        ))}
      </div>

      <div className="space-y-2">
        {filtered.map(({ word, lessonTitle }) => {
          const rec = user.words[word.id]
          const st = wordState(rec, now)
          return (
            <Card key={word.id} className="py-3">
              <div dir="ltr" className="flex items-start gap-3">
                {word.image && (
                  <img
                    src={word.image.src}
                    alt={word.en}
                    loading="lazy"
                    className="h-16 w-16 shrink-0 rounded-xl object-cover"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none'
                    }}
                  />
                )}
                <div className="min-w-0 flex-1 text-left">
                  <button
                    onClick={() => void speak(word.en, voiceOpts(user.settings))}
                    aria-label={`اسمع ${word.en}`}
                    className="tap block text-left"
                  >
                    <EnText className="text-[15px] font-bold text-navy">{word.en}</EnText>
                  </button>
                  {word.example && <p dir="ltr" className="en mt-1 text-left text-[11.5px] text-muted">{word.example}</p>}
                </div>
                <div dir="rtl" className="min-w-0 shrink-0 text-right">
                  <p className="text-[13px] font-semibold text-ink">{word.ar}</p>
                  {word.arPron && <p className="text-[11px] text-muted">{word.arPron}</p>}
                  <div className="mt-1 flex flex-wrap items-center justify-end gap-1.5">
                    <Chip tone={WORD_STATE_TONE[st]}>{WORD_STATE_LABEL[st]}</Chip>
                    {rec && (
                      <span className="text-[10.5px] text-muted">
                        {rec.intervalDays === 1 ? 'بكرة' : `بعد ${daysUntil(rec.dueAt, now)} يوم`}
                      </span>
                    )}
                  </div>
                  <div className="mt-1 flex items-center justify-end gap-2 text-[10px] text-muted">
                    <span>{rec ? `${rec.correct} صح / ${rec.wrong} غلط` : 'لسه ما بدأتش'}</span>
                    <Link to={`/lesson`} className="text-muted hover:text-navy">
                      {lessonTitle}
                    </Link>
                  </div>
                </div>
              </div>
            </Card>
          )
        })}
      </div>
      {!filtered.length && <p className="py-6 text-center text-[13px] text-muted">مفيش نتائج للفلتر ده.</p>}
    </div>
  )
}
