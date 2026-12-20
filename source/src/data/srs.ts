import type {
  Grade,
  Lesson,
  QMode,
  QuizAttempt,
  ReviewLogEntry,
  Settings,
  UserState,
  WordProgress,
  WordState,
} from './types'

/* =====================================================================
   محرك حفظ الكلمات: تكرار متباعد + استرجاع نشط
   - كل كلمة ليها سجل مستقل: خطوة، فترة، سهولة، مواعيد، سجل إجابات.
   - المشاهدة لوحدها مش حفظ: السجل بيتغيّر بس لما المستخدم يجاوب.
   ===================================================================== */

export const DEFAULT_INTERVALS = [1, 3, 7, 14, 30, 60]

/** عند أي خطوة بنعتبر الكلمة «متقنة» (14 يوم) و«متقنة على المدى الطويل» (60 يوم) */
export const MASTERED_DAYS = 14
export const LONGTERM_DAYS = 60

export function clampEase(e: number): number {
  return Math.min(2.8, Math.max(1.3, Number.isFinite(e) ? e : 2.3))
}

export function intervalsOf(settings: Settings): number[] {
  const raw = Array.isArray(settings.intervals) && settings.intervals.length >= 2 ? settings.intervals : DEFAULT_INTERVALS
  const clean = raw.map((n) => Math.max(1, Math.round(Number(n) || 1))).sort((a, b) => a - b)
  return clean.length ? clean : DEFAULT_INTERVALS
}

/* ---------- تواريخ ---------- */
export function dayKey(d: Date = new Date()): string {
  const y = d.getFullYear()
  const m = `${d.getMonth() + 1}`.padStart(2, '0')
  const day = `${d.getDate()}`.padStart(2, '0')
  return `${y}-${m}-${day}`
}

/** إضافة أيام وضبط الموعد على ٥ صباحًا (بداية يوم المستخدم) */
export function addDays(days: number, from: Date = new Date()): string {
  const d = new Date(from)
  d.setDate(d.getDate() + Math.max(1, Math.round(days)))
  d.setHours(5, 0, 0, 0)
  return d.toISOString()
}

export function isDue(w: WordProgress, now: Date = new Date()): boolean {
  return new Date(w.dueAt).getTime() <= now.getTime()
}

export function daysUntil(iso: string, now: Date = new Date()): number {
  return Math.max(0, Math.ceil((new Date(iso).getTime() - now.getTime()) / 864e5))
}

/* ---------- الحالة ---------- */
export function wordState(w: WordProgress | undefined, now: Date = new Date()): WordState {
  if (!w) return 'new'
  if (isDue(w, now)) return 'review'
  if (w.lastGrade === 'wrong' || w.lastGrade === 'hesitant') return 'review'
  if (w.intervalDays >= LONGTERM_DAYS) return 'longterm'
  if (w.intervalDays >= MASTERED_DAYS) return 'mastered'
  return 'learning'
}

export const WORD_STATE_TONE: Record<WordState, 'navy' | 'green' | 'gold' | 'muted' | 'danger'> = {
  new: 'muted',
  learning: 'navy',
  review: 'gold',
  mastered: 'green',
  longterm: 'green',
}

export function dueWords(user: UserState, now: Date = new Date()): WordProgress[] {
  return Object.values(user.words)
    .filter((w) => isDue(w, now))
    .sort((a, b) => a.dueAt.localeCompare(b.dueAt) || a.step - b.step)
}

export function nextReviewDate(user: UserState, now: Date = new Date()): string | null {
  const future = Object.values(user.words)
    .filter((w) => !isDue(w, now))
    .map((w) => w.dueAt)
    .sort()
  return future[0] ?? null
}

/* ---------- تسجيل كلمة جديدة ---------- */
export function registerWord(wordId: string, lessonId: string, now: Date = new Date()): WordProgress {
  const iso = now.toISOString()
  return {
    wordId,
    lessonId,
    step: 0,
    intervalDays: 1,
    ease: 2.3,
    dueAt: addDays(1, now),
    firstSeenAt: iso,
    lastSeenAt: iso,
    reps: 0,
    correct: 0,
    wrong: 0,
    lapses: 0,
    history: [],
  }
}

/* ---------- القلب: جدولة الكلمة بعد إجابة ----------
   easy     → خطوة (وأحيانًا خطوتين) فوق  = موعد أبعد
   good     → خطوة فوق
   hesitant → تفضل في مكانها، وترجع بكرة  = مش متقنة
   wrong    → ترجع لأول السلم بكرة         = ترجع قريب
   الفترة النهائية = سلم المراجعة × معامل السهولة، فبتتعدّل مع الأداء. */
export function schedule(
  rec: WordProgress,
  grade: Grade,
  intervals: number[],
  now: Date = new Date(),
  mode?: QMode | 'recall',
): WordProgress {
  const ladder = intervals.length >= 2 ? intervals : DEFAULT_INTERVALS
  const maxStep = ladder.length - 1
  const ease = clampEase(
    rec.ease + (grade === 'easy' ? 0.15 : grade === 'good' ? 0.05 : grade === 'hesitant' ? -0.15 : -0.3),
  )

  let step = rec.step
  if (grade === 'easy') step = Math.min(maxStep, rec.step + (rec.step >= 2 ? 2 : 1))
  else if (grade === 'good') step = Math.min(maxStep, rec.step + 1)
  else if (grade === 'hesitant') step = Math.max(0, rec.step)
  else step = 0

  // أول مرة الكلمة تتسجل: مفيش قفزة لفترة طويلة من إجابة واحدة
  if (rec.reps === 0) step = Math.min(step, 1)

  const base = ladder[Math.min(step, maxStep)]
  const factor = Math.max(0.5, Math.min(1.8, ease / 2.3))
  let intervalDays = Math.max(1, Math.round(base * factor))

  if (grade === 'wrong') intervalDays = 1
  if (grade === 'hesitant') intervalDays = 1

  const entry: ReviewLogEntry = { at: now.toISOString(), grade, mode: mode ?? 'recall' }
  const history = [...rec.history, entry].slice(-24)

  return {
    ...rec,
    step,
    intervalDays,
    ease,
    dueAt: addDays(intervalDays, now),
    lastSeenAt: now.toISOString(),
    lastGrade: grade,
    reps: rec.reps + 1,
    correct: rec.correct + (grade === 'wrong' ? 0 : 1),
    wrong: rec.wrong + (grade === 'wrong' ? 1 : 0),
    lapses: rec.lapses + (grade === 'wrong' ? 1 : 0),
    history,
  }
}

/** توافق قديم: صح/غلط بس */
export function gradeWord(w: WordProgress, correct: boolean, now: Date = new Date()): WordProgress {
  return schedule(w, correct ? 'good' : 'wrong', DEFAULT_INTERVALS, now)
}

/* ---------- إحصاءات حقيقية ---------- */
export interface Stats {
  lessonsDone: number
  wordsSeen: number
  wordsLearning: number
  wordsDue: number
  wordsMastered: number
  wordsLongterm: number
  accuracy: number
  streak: number
  minutes: number
  answers: number
  masteredThisWeek: number
  states: Record<WordState, number>
  weekly: { key: string; label: string; questions: number; words: number }[]
  forecast: { key: string; label: string; count: number }[]
}

export function computeStats(user: UserState, lessons: Lesson[], now: Date = new Date()): Stats {
  const words = Object.values(user.words)
  const states: Record<WordState, number> = { new: 0, learning: 0, review: 0, mastered: 0, longterm: 0 }
  for (const w of words) states[wordState(w, now)] += 1

  const answers = words.reduce((s, w) => s + w.correct + w.wrong, 0)
  const correct = words.reduce((s, w) => s + w.correct, 0)
  const accuracy = answers ? Math.round((correct / answers) * 100) : 0

  const labels = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت']
  const weekly: Stats['weekly'] = []
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now)
    d.setDate(d.getDate() - i)
    const key = dayKey(d)
    const dayAttempts = user.attempts.filter((a) => dayKey(new Date(a.at)) === key)
    const dayWords = words.filter((w) => dayKey(new Date(w.lastSeenAt)) === key)
    weekly.push({
      key,
      label: labels[d.getDay()],
      questions: dayAttempts.reduce((s, a) => s + a.total, 0),
      words: dayWords.length,
    })
  }

  const forecast: Stats['forecast'] = []
  for (let i = 0; i < 7; i++) {
    const d = new Date(now)
    d.setDate(d.getDate() + i)
    const key = dayKey(d)
    const count = words.filter((w) => dayKey(new Date(w.dueAt)) === key).length
    forecast.push({ key, label: i === 0 ? 'النهاردة' : i === 1 ? 'بكرة' : labels[d.getDay()], count })
  }

  const weekAgo = now.getTime() - 7 * 864e5
  const masteredThisWeek = words.filter(
    (w) => w.intervalDays >= MASTERED_DAYS && new Date(w.lastSeenAt).getTime() >= weekAgo,
  ).length

  return {
    lessonsDone: lessons.filter((l) => user.lessons[l.id]?.completed).length,
    wordsSeen: words.length,
    wordsLearning: states.learning,
    wordsDue: states.review,
    wordsMastered: states.mastered,
    wordsLongterm: states.longterm,
    accuracy,
    streak: user.streak,
    minutes: Math.round(user.studySeconds / 60),
    answers,
    masteredThisWeek,
    states,
    weekly,
    forecast,
  }
}

/* ---------- سلسلة الأيام ---------- */
export function touchStreak(user: UserState): UserState {
  const today = dayKey()
  if (user.lastStudyDay === today) return user
  const yest = new Date()
  yest.setDate(yest.getDate() - 1)
  const continued = user.lastStudyDay === dayKey(yest)
  const streak = continued ? user.streak + 1 : 1
  return {
    ...user,
    streak,
    lastStudyDay: today,
    studyDays: user.studyDays.includes(today) ? user.studyDays : [...user.studyDays, today],
  }
}

/** تصحيح بيانات قديمة: السلسلة وأيام الدراسة من المحاولات الحقيقية بس */
export function reconcileStreak(user: UserState): UserState {
  const days = Array.from(new Set(user.attempts.map((a) => dayKey(new Date(a.at))))).sort()
  const last = days.length ? days[days.length - 1] : undefined
  let streak = 0
  if (last) {
    const today = dayKey()
    const yest = new Date()
    yest.setDate(yest.getDate() - 1)
    if (last === today || last === dayKey(yest)) {
      streak = 1
      const cursor = new Date(`${last}T00:00:00`)
      for (;;) {
        cursor.setDate(cursor.getDate() - 1)
        if (days.includes(dayKey(cursor))) streak += 1
        else break
      }
    }
  }
  const studySeconds = user.attempts.length === 0 ? 0 : user.studySeconds
  if (
    user.streak === streak &&
    user.lastStudyDay === last &&
    user.studySeconds === studySeconds &&
    user.studyDays.length === days.length
  ) {
    return user
  }
  return { ...user, studyDays: days, streak, lastStudyDay: last, studySeconds }
}

/* ---------- أدوات نصية ---------- */
export function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(/[.,!?;:"'’‘]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

export function normalizeArabic(s: string): string {
  return s
    .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[.,!?;:"'’«»]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

const AR_STOP = new Set(['في', 'من', 'على', 'عن', 'مع', 'اللي', 'الذي', 'شي', 'حاجه', 'حاجة', 'او', 'و'])

/** مقارنة إجابة عربية مكتوبة بمعنى الكلمة — متسامحة، بتركز على الكلمات المعنوية */
export function checkArabicMeaning(text: string, ar: string): boolean {
  const a = normalizeArabic(text)
  if (!a) return false
  const want = normalizeArabic(ar)
  if (a === want) return true
  const tokens = want
    .split(/[\s/()،,-]+/)
    .map((t) => t.replace(/^ال/, ''))
    .filter((t) => t.length >= 3 && !AR_STOP.has(t))
  if (!tokens.length) return a.includes(want)
  return tokens.some((t) => a.includes(t))
}

export function checkShortAnswer(
  answer: string,
  q: { accept?: string[]; keywords?: string[]; answer: string | string[] },
): boolean {
  const a = normalize(answer)
  if (!a) return false
  const accepted = [q.answer, ...(q.accept ?? [])]
    .filter((x): x is string => typeof x === 'string')
    .map(normalize)
  if (accepted.some((x) => x === a)) return true
  if (q.keywords?.length) return q.keywords.every((k) => a.includes(normalize(k)))
  return accepted.some((x) => x.length > 2 && a.includes(x))
}

/** ملاحظات عربية على جملة يكتبها المستخدم */
export function reviewSentence(sentence: string, requiredWord?: string): { ok: boolean; notes: string[] } {
  const notes: string[] = []
  const s = sentence.trim()
  if (!s) return { ok: false, notes: ['مفيش جملة مكتوبة.'] }
  if (!/^[A-Z]/.test(s)) notes.push('ابدأ الجملة بحرف كبير (Capital letter).')
  if (!/[.!?]$/.test(s)) notes.push('اقفل الجملة بنقطة (.).')
  const words = s.split(/\s+/)
  if (words.length < 3) notes.push('الجملة قصيرة أوي — حاول 4 كلمات على الأقل.')
  if (requiredWord && !normalize(s).includes(normalize(requiredWord).split(' ')[0]))
    notes.push(`الجملة لازم تحتوي على كلمة "${requiredWord}".`)
  if (/[a-zA-Z]/.test(s) && /[\u0600-\u06FF]/.test(s)) notes.push('خلي الجملة إنجليزي بالكامل من غير عربي في النص.')
  return { ok: notes.length === 0, notes }
}

export function makeAttempt(
  lessonId: string,
  kind: QuizAttempt['kind'],
  score: number,
  total: number,
  missedWords: string[],
): QuizAttempt {
  return {
    id: `a-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    lessonId,
    kind,
    score,
    total,
    at: new Date().toISOString(),
    missedWords,
  }
}
