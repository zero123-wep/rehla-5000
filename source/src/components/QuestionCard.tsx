import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import type { Question } from '../data/types'
import { checkArabicMeaning, checkShortAnswer, reviewSentence } from '../data/srs'
import { Button, Card, Chip, EnText, SpeakButton } from './ui'

interface Props {
  q: Question
  index: number
  total: number
  onResult: (correct: boolean, q: Question) => void
  onNext: () => void
  isLast?: boolean
  /** في التدريبات: لو الإجابة صح ينقل لوحده، والزرار يظهر بس مع الغلط */
  autoNextOnCorrect?: boolean
}

export function QuestionCard({ q, index, total, onResult, onNext, isLast, autoNextOnCorrect }: Props) {
  const [picked, setPicked] = useState<string | null>(null)
  const [order, setOrder] = useState<string[]>([])
  const [text, setText] = useState('')
  const [checked, setChecked] = useState<null | { correct: boolean; notes?: string[] }>(null)

  const autoAdvance = Boolean(autoNextOnCorrect && checked?.correct)

  useEffect(() => {
    if (!autoAdvance) return
    const t = setTimeout(() => onNext(), 150)
    return () => clearTimeout(t)
  }, [autoAdvance]) // eslint-disable-line react-hooks/exhaustive-deps

  const arabicAnswer = q.check === 'ar-meaning'
  const answered = checked !== null || picked !== null || (q.kind === 'order' && order.length === (q.answer as string[]).length && checked !== null)

  function choose(opt: string) {
    if (checked) return
    const correct = String(q.answer).toLowerCase() === opt.toLowerCase()
    setPicked(opt)
    setChecked({ correct })
    onResult(correct, q)
  }

  function submitText() {
    if (checked) return
    if (q.kind === 'produce') {
      const res = reviewSentence(text, q.keywords?.[0])
      setChecked({ correct: res.ok, notes: res.notes })
      onResult(res.ok, q)
      return
    }
    const correct = q.check === 'ar-meaning' ? checkArabicMeaning(text, String(q.answer)) : checkShortAnswer(text, q)
    setChecked({ correct, notes: correct ? [] : ['الإجابة الصح: ' + String(q.answer)] })
    onResult(correct, q)
  }

  function toggleOrder(opt: string) {
    if (checked) return
    setOrder((o) => (o.includes(opt) ? o.filter((x) => x !== opt) : [...o, opt]))
  }

  function submitOrder() {
    const ans = q.answer as string[]
    const correct = ans.every((a, i) => order[i] === a)
    setChecked({ correct, notes: correct ? [] : ['الترتيب الصح: ' + ans.join(' ← ')] })
    onResult(correct, q)
  }

  const kindLabel: Record<Question['kind'], string> = {
    mc: 'اختيار من متعدد',
    tf: 'صح أو خطأ',
    fill: 'أكمل الفراغ',
    order: 'ترتيب',
    listen: 'استماع',
    short: 'إجابة قصيرة',
    produce: 'إنتاج جملة',
  }

  return (
    <Card className="anim-rise">
      <div className="mb-3 flex items-center justify-between">
        <Chip tone="muted">
          {index + 1} / {total}
        </Chip>
        <Chip tone="navy">{kindLabel[q.kind]}</Chip>
      </div>

      <div className="mb-4">
        <p dir={q.kind === 'mc' || q.kind === 'fill' ? 'ltr' : undefined} className={`text-[15px] font-semibold leading-8 text-ink ${q.kind === 'mc' || q.kind === 'fill' ? 'en text-left' : ''}`}>{q.prompt}</p>
        {q.promptAr && <p className="mt-1 text-[12.5px] leading-6 text-muted">{q.promptAr}</p>}
        {q.audioText && (
          <div className="mt-2 flex items-center gap-2">
            <SpeakButton text={q.audioText} label="اسمع" />
            <SpeakButton text={q.audioText} size="sm" slow />
          </div>
        )}
      </div>

      {q.kind === 'order' ? (
        <div className="space-y-2">
          <div className="min-h-[52px] rounded-xl border border-dashed border-line bg-surface-2 p-2 text-[12.5px] text-muted">
            {order.length ? order.map((o, i) => <div key={o} className="en py-1 text-left text-ink">{i + 1}. {o}</div>) : 'دوس على الجمل بالترتيب الصح'}
          </div>
          {(q.options ?? []).map((opt) => (
            <button
              key={opt}
              onClick={() => toggleOrder(opt)}
              disabled={Boolean(checked)}
              className={`tap w-full rounded-xl border px-3 py-2.5 text-left text-[13px] ${
                order.includes(opt) ? 'border-navy-3/50 bg-[#eef2f8] text-navy' : 'border-line bg-white hover:border-navy-3/30'
              }`}
            >
              <span dir="ltr" className="en text-left">{opt}</span>
            </button>
          ))}
          {!checked && (
            <Button full onClick={submitOrder} disabled={order.length !== (q.answer as string[]).length}>
              تحقق من الترتيب
            </Button>
          )}
        </div>
      ) : q.kind === 'short' || q.kind === 'produce' ? (
        <div className="space-y-2">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            disabled={Boolean(checked)}
            dir={arabicAnswer ? 'rtl' : 'ltr'}
            rows={q.kind === 'produce' ? 3 : 2}
            placeholder={arabicAnswer ? 'اكتب المعنى بالعربي…' : 'Write your answer in English…'}
            className={`w-full rounded-xl border border-line bg-surface-2 px-3 py-2.5 text-[14px] outline-none focus:border-navy-3/50 ${
              arabicAnswer ? 'text-right' : 'en text-left'
            }`}
          />
          {!checked && (
            <Button full onClick={submitText} disabled={!text.trim()}>
              تحقق من الإجابة
            </Button>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          {(q.options ?? []).map((opt) => {
            const isPicked = picked === opt
            const isRight = String(q.answer).toLowerCase() === opt.toLowerCase()
            const state = !checked
              ? 'idle'
              : isRight
                ? 'right'
                : isPicked
                  ? 'wrong'
                  : 'idle'
            return (
              <button
                key={opt}
                onClick={() => choose(opt)}
                disabled={Boolean(checked)}
                className={`tap flex w-full items-center justify-between rounded-xl border px-3.5 py-3 text-[13.5px] font-medium ${
                  state === 'right'
                    ? 'border-green/50 bg-green-soft text-green'
                    : state === 'wrong'
                      ? 'border-danger/40 bg-danger-soft text-danger'
                      : 'border-line bg-white text-ink hover:border-navy-3/30'
                }`}
              >
                <span dir={/[a-zA-Z]/.test(opt) ? 'ltr' : undefined} className={/[a-zA-Z]/.test(opt) ? 'en text-left' : ''}>{opt}</span>
                {state === 'right' && <span>✓</span>}
                {state === 'wrong' && <span>✕</span>}
              </button>
            )
          })}
        </div>
      )}

      {checked && !autoAdvance && (
        <motion.div
          initial={{ opacity: 0, scale: 0.97, y: 6 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.22, ease: [0.22, 0.9, 0.3, 1] }}
          className={`mt-3 rounded-xl p-3 ${checked.correct ? 'bg-green-soft/70' : 'bg-surface-2'}`}
        >
          <div className={`mb-1 text-[13px] font-bold ${checked.correct ? 'text-green' : 'text-danger'}`}>
            {checked.correct ? 'إجابة صح ✓' : 'مش دقيق'}
          </div>
          {q.explanationAr && <p className="text-[12.5px] leading-6 text-muted">{q.explanationAr}</p>}
          {checked.notes?.map((n, i) => (
            <p key={i} className="mt-1 text-[12.5px] leading-6 text-muted">
              • {n}
            </p>
          ))}
          {q.kind === 'produce' && typeof q.answer === 'string' && (
            <p className="mt-1 text-[12.5px] leading-6 text-navy-2">
              مثال مقبول: <EnText className="font-semibold">{q.answer}</EnText>
            </p>
          )}
          <Button full className="mt-3" onClick={onNext}>
            {isLast ? 'شوف النتيجة' : 'السؤال اللي بعده'}
          </Button>
        </motion.div>
      )}
      {answered && null}
    </Card>
  )
}
