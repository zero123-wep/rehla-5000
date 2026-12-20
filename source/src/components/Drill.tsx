import { useEffect, useRef, useState } from 'react'
import type { Question } from '../data/types'
import { QuestionCard } from './QuestionCard'
import { Button, Card, ProgressBar } from './ui'
import { Icon } from './Icon'

export interface DrillResult {
  q: Question
  ok: boolean
}

interface Props {
  questions: Question[]
  title: string
  subtitle?: string
  /** بيتنادى مع كل إجابة: ok + الزمن بالمللي */
  onGrade: (q: Question, ok: boolean, ms: number) => void
  onDone: (results: DrillResult[]) => void
  autoNextOnCorrect?: boolean
}

/** مشغّل مجموعة أسئلة: بيمسك الترقيم والتوقيت والنتيجة */
export function Drill({ questions, title, subtitle, onGrade, onDone, autoNextOnCorrect }: Props) {
  const [i, setI] = useState(0)
  const [results, setResults] = useState<DrillResult[]>([])
  const [finished, setFinished] = useState(false)
  const startRef = useRef<number>(Date.now())

  useEffect(() => {
    startRef.current = Date.now()
  }, [i])

  const q = questions[i]

  function finish(all: DrillResult[]) {
    setFinished(true)
    onDone(all)
  }

  if (!questions.length) return null

  if (finished) {
    const correct = results.filter((r) => r.ok).length
    return (
      <Card className="text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-green-soft text-green">
          <Icon name="target" size={22} />
        </div>
        <p className="mt-2 text-[15px] font-bold text-navy">
          {correct} صح من {questions.length}
        </p>
        <p className="mt-1 text-[12px] text-muted">الكلمات اللي غلطت فيها رجعت لأقرب مراجعة.</p>
      </Card>
    )
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-[15px] font-bold text-navy">{title}</h2>
          {subtitle && <p className="mt-0.5 text-[11.5px] text-muted">{subtitle}</p>}
        </div>
        <span className="text-[12px] font-semibold text-muted">
          {i + 1} / {questions.length}
        </span>
      </div>
      <ProgressBar value={((i + 1) / questions.length) * 100} height={7} tone="navy" />
      <QuestionCard
        key={q.id}
        q={q}
        index={i}
        total={questions.length}
        isLast={i === questions.length - 1}
        autoNextOnCorrect={autoNextOnCorrect}
        onResult={(ok, question) => {
          const ms = Date.now() - startRef.current
          setResults((r) => [...r, { q: question, ok }])
          onGrade(question, ok, ms)
        }}
        onNext={() => {
          const all = results.length ? results : [{ q, ok: true }]
          if (i === questions.length - 1) finish(all)
          else setI(i + 1)
        }}
      />
    </div>
  )
}

/** زر «كمّل» موحّد في نهاية كل مرحلة */
export function NextBar({ label, onClick, hint }: { label: string; onClick: () => void; hint?: string }) {
  return (
    <div className="space-y-1.5">
      <Button full size="lg" onClick={onClick}>
        {label} <span aria-hidden>←</span>
      </Button>
      {hint && <p className="text-center text-[11px] text-muted">{hint}</p>}
    </div>
  )
}
