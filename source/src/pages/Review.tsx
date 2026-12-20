import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '../state/AppContext'
import type { Grade, LessonWord, Question } from '../data/types'
import { Button, Card, Chip, EmptyState, EnText } from '../components/ui'
import { Icon } from '../components/Icon'
import { Drill } from '../components/Drill'
import { buildSet, shuffle } from '../data/questions'
import { dueWords, makeAttempt, nextReviewDate, touchStreak, wordState, WORD_STATE_TONE } from '../data/srs'
import { speak } from '../audio/voiceEngine'
import { voiceOpts } from './LearnSession'

type Mode = 'idle' | 'review' | 'free' | 'done'

export default function Review() {
  const { user, pool, grade, update, toast } = useApp()
  const [mode, setMode] = useState<Mode>('idle')
  const [questions, setQuestions] = useState<Question[]>([])
  const [tally, setTally] = useState({ answers: 0, correct: 0 })
  const [before, setBefore] = useState<Record<string, { intervalDays: number; state: string }>>({})

  const now = new Date()
  const due = dueWords(user, now)
  const learned = Object.values(user.words)
  const nextDate = nextReviewDate(user, now)
  const wordMap = useMemo(() => new Map(pool.map((w) => [w.id, w])), [pool])

  function startReview(ids: string[], kind: Mode) {
    const words = ids.map((id) => wordMap.get(id)).filter((w): w is LessonWord => Boolean(w))
    if (!words.length) return
    const qs = buildSet(shuffle(words), pool, { count: Math.min(20, words.length), records: user.words })
    if (!qs.length) return
    const snapshot: Record<string, { intervalDays: number; state: string }> = {}
    for (const w of words) {
      const rec = user.words[w.id]
      if (rec) snapshot[w.id] = { intervalDays: rec.intervalDays, state: wordState(rec, now) }
    }
    setBefore(snapshot)
    setQuestions(qs)
    setTally({ answers: 0, correct: 0 })
    setMode(kind)
  }

  const handleGrade = (q: Question, ok: boolean, ms: number) => {
    if (!q.wordId) return
    const g: Grade = !ok ? 'wrong' : ms < 4500 ? 'easy' : 'good'
    const rec = user.words[q.wordId]
    grade(q.wordId, rec?.lessonId ?? 'review', g, q.mode)
    setTally((t) => ({ answers: t.answers + 1, correct: t.correct + (ok ? 1 : 0) }))
  }

  if (mode === 'review' || mode === 'free') {
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <button onClick={() => setMode('idle')} className="text-[12.5px] font-semibold text-muted">
            ← رجوع
          </button>
          <Chip tone="gold">{mode === 'review' ? 'مراجعة مستحقة' : 'مراجعة حرة'}</Chip>
        </div>
        <Drill
          key={questions[0]?.id ?? 'x'}
          questions={questions}
          title={mode === 'review' ? 'مراجعة كلمات النهاردة' : 'مراجعة حرة'}
          subtitle="كل إجابة بتحدد موعد الكلمة الجاي"
          onGrade={handleGrade}
          onDone={(results) => {
            const correct = results.filter((r) => r.ok).length
            update((u) => {
              u.attempts.push(makeAttempt('review', 'review', correct, results.length, []))
              return touchStreak(u)
            })
            setTally({ answers: results.length, correct })
            setMode('done')
            toast('المراجعة خلصت ✓')
          }}
        />
      </div>
    )
  }

  if (mode === 'done') {
    const changed = Object.entries(before).map(([id, b]) => {
      const rec = user.words[id]
      const word = wordMap.get(id)
      return { id, word, before: b, after: rec }
    })
    const movedUp = changed.filter((c) => c.after && c.after.intervalDays > c.before.intervalDays).length
    const movedBack = changed.filter((c) => c.after && c.after.intervalDays <= 1 && c.before.intervalDays > 1).length
    return (
      <div className="space-y-3">
        <Card className="anim-pop text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-green-soft text-green">
            <Icon name="repeat" size={26} />
          </div>
          <h1 className="mt-2 text-[19px] font-extrabold text-navy">خلصت المراجعة</h1>
          <p className="mt-1 text-[12.5px] text-muted">
            {tally.correct} صح من {tally.answers} — {movedUp} كلمة بعدت موعدها، {movedBack} كلمة رجعت قريب.
          </p>
          <div className="mt-4 grid grid-cols-2 gap-2 text-right">
            <div className="rounded-xl bg-green-soft p-3">
              <div className="text-[18px] font-extrabold text-green">{movedUp}</div>
              <div className="text-[11px] text-green/80">موعدها بعد</div>
            </div>
            <div className="rounded-xl bg-gold-soft p-3">
              <div className="text-[18px] font-extrabold text-gold">{movedBack}</div>
              <div className="text-[11px] text-gold/80">رجعت قريب</div>
            </div>
          </div>
          <div className="mt-4 flex gap-2">
            <Link to="/" className="flex-1">
              <Button full variant="soft">
                الرئيسية
              </Button>
            </Link>
            <Button
              className="flex-1"
              onClick={() => {
                setMode('idle')
                setQuestions([])
              }}
            >
              كمّل مراجعة
            </Button>
          </div>
        </Card>

        <Card>
          <p className="mb-2 text-[13px] font-bold text-navy">الكلمات اللي راجعتها</p>
          <div className="space-y-1.5">
            {changed
              .filter((c) => c.word)
              .slice(0, 30)
              .map((c) => (
                <div key={c.id} className="flex items-center justify-between gap-2 rounded-xl bg-surface-2 px-3 py-2">
                  <EnText className="text-[13px] font-semibold text-navy">{c.word!.en}</EnText>
                  <div className="flex items-center gap-2">
                    <span className="text-[11.5px] text-muted">{c.word!.ar}</span>
                    <Chip tone={c.after ? WORD_STATE_TONE[wordState(c.after)] : 'muted'}>
                      {c.after ? (c.after.intervalDays === 1 ? 'بكرة' : `${c.after.intervalDays} يوم`) : '—'}
                    </Chip>
                  </div>
                </div>
              ))}
          </div>
        </Card>
      </div>
    )
  }

  const states = { learning: 0, review: 0, mastered: 0, longterm: 0 }
  for (const w of learned) {
    const st = wordState(w, now)
    if (st !== 'new') states[st] += 1
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-[22px] font-extrabold text-navy">المراجعة</h1>
        <p className="mt-1 text-[13px] text-muted">
          التكرار المتباعد + الاسترجاع النشط: الكلمة اللي تعرفها بسهولة بتبعد، واللي تغلط فيها بترجع قريب.
        </p>
      </div>

      <Card>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[13px] font-semibold text-navy">{due.length} كلمة مستحقة النهاردة</p>
            <p className="mt-0.5 text-[11.5px] text-muted">
              {learned.length ? `${learned.length} كلمة في نظام المراجعة` : 'لسه مفيش كلمات'}
            </p>
          </div>
          <div className="text-[26px] font-extrabold text-gold">{due.length}</div>
        </div>
        <div className="mt-3">
          <Button
            full
            size="lg"
            variant="green"
            disabled={!due.length}
            onClick={() => startReview(due.map((d) => d.wordId), 'review')}
          >
            {due.length ? 'ابدأ المراجعة' : 'مفيش مستحق دلوقتي'}
          </Button>
        </div>
        {!due.length && (
          <p className="mt-2 text-center text-[11.5px] text-muted">
            {nextDate
              ? `أقرب مراجعة: ${new Date(nextDate).toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'long' })}`
              : 'خلص جلسة كلمات النهاردة عشان الكلمات تدخل نظام المراجعة.'}
          </p>
        )}
      </Card>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <Mini value={states.learning} label="قيد التعلم" tone="navy" />
        <Mini value={states.review} label="تحتاج مراجعة" tone="gold" />
        <Mini value={states.mastered} label="متقنة" tone="green" />
        <Mini value={states.longterm} label="مدى طويل" tone="green" />
      </div>

      {learned.length > 0 && (
        <Card>
          <p className="mb-1 text-[13px] font-bold text-navy">مراجعة حرة</p>
          <p className="text-[12px] leading-6 text-muted">لو حابب تتمرن على كلمات اتعلمتها من غير ما تستنى ميعادها.</p>
          <Button
            className="mt-3"
            variant="soft"
            full
            onClick={() => startReview(learned.slice(0, 10).map((w) => w.wordId), 'free')}
          >
            ابدأ مراجعة حرة
          </Button>
        </Card>
      )}

      {learned.length > 0 && (
        <Card>
          <p className="mb-2 text-[13px] font-bold text-navy">كلماتك</p>
          <div className="flex flex-wrap gap-1.5">
            {learned
              .slice()
              .sort((a, b) => a.dueAt.localeCompare(b.dueAt))
              .slice(0, 40)
              .map((rec) => {
                const word = wordMap.get(rec.wordId)
                if (!word) return null
                const st = wordState(rec, now)
                return (
                  <button
                    key={rec.wordId}
                    onClick={() => void speak(word.en, voiceOpts(user.settings))}
                    aria-label={`اسمع ${word.en}`}
                    className={`tap inline-flex items-center rounded-full border px-3 py-1.5 text-[11.5px] ${
                      st === 'mastered' || st === 'longterm'
                        ? 'border-green/40 bg-green-soft text-green'
                        : st === 'review'
                          ? 'border-gold/40 bg-gold-soft text-gold'
                          : 'border-line bg-white text-ink'
                    }`}
                  >
                    <span dir="ltr" className="en font-semibold">
                      {word.en}
                    </span>
                  </button>
                )
              })}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-3 text-[10.5px] text-muted">
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-green" /> متقنة
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-gold" /> تحتاج مراجعة
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-line" /> قيد التعلم
            </span>
          </div>
        </Card>
      )}

      {!learned.length && (
        <EmptyState
          icon={<Icon name="seed" size={22} />}
          title="نظام المراجعة فاضي"
          desc="أول ما تبدأ جلسة كلمات النهاردة، كل كلمة تدخل نظام المراجعة بمواعيد متزايدة: 1، 3، 7، 14، 30، 60 يوم."
          action={
            <Link to="/lesson">
              <Button>ابدأ كلمات اليوم</Button>
            </Link>
          }
        />
      )}

      {due.length > 0 && (
        <Card>
          <p className="mb-2 text-[13px] font-bold text-navy">مستحق النهاردة</p>
          <div className="space-y-1.5">
            {due.slice(0, 12).map((rec) => {
              const word = wordMap.get(rec.wordId)
              if (!word) return null
              return (
                <div key={rec.wordId} className="flex items-center justify-between gap-2 rounded-xl bg-surface-2 px-3 py-2">
                  <EnText className="text-[13px] font-semibold text-navy">{word.en}</EnText>
                  <span className="text-[11.5px] text-muted">{word.ar}</span>
                </div>
              )
            })}
          </div>
          {due.length > 12 && <p className="mt-2 text-[11px] text-muted">و{due.length - 12} كلمة كمان في الجلسة.</p>}
        </Card>
      )}

    </div>
  )
}

function Mini({ value, label, tone }: { value: number; label: string; tone: 'navy' | 'green' | 'gold' }) {
  const bg = { navy: 'bg-[#eef2f8]', green: 'bg-green-soft', gold: 'bg-gold-soft' }
  return (
    <div className="card p-3 text-right">
      <div className={`inline-flex rounded-lg px-2 py-1 text-[15px] font-extrabold text-navy ${bg[tone]}`}>{value}</div>
      <div className="mt-1 text-[11px] text-muted">{label}</div>
    </div>
  )
}
