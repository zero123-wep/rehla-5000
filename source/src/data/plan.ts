import type { Lesson, LessonWord, Settings, UserState, WordProgress } from './types'
import { hasContent } from './curriculum'
import { dayKey, dueWords, intervalsOf, MASTERED_DAYS, wordState } from './srs'

/* =====================================================================
   خطة اليوم: ٥ أيام تعلّم جديد في الأسبوع + يومين مراجعة
   ===================================================================== */

export const NEW_DAYS_PER_WEEK = 5

/** بداية الأسبوع: السبت (توقيت المستخدم) */
export function weekStart(now: Date = new Date()): Date {
  const d = new Date(now)
  const day = d.getDay() // 0 = الأحد … 6 = السبت
  const back = (day + 1) % 7 // السبت = 0 رجوع
  d.setDate(d.getDate() - back)
  d.setHours(0, 0, 0, 0)
  return d
}

export function newDaysThisWeek(user: UserState, now: Date = new Date()): number {
  const start = weekStart(now)
  const days = new Set<string>()
  for (const w of Object.values(user.words)) {
    const t = new Date(w.firstSeenAt)
    if (t.getTime() >= start.getTime()) days.add(dayKey(t))
  }
  return days.size
}

export function introducedOn(user: UserState, key: string): WordProgress[] {
  return Object.values(user.words).filter((w) => dayKey(new Date(w.firstSeenAt)) === key)
}

export interface DailyPlan {
  type: 'learn' | 'review' | 'no-content'
  /** الدرس اللي بيتفتح النهاردة */
  lesson: Lesson | null
  /** كلمات جديدة هتتعلم النهاردة */
  newWords: LessonWord[]
  /** باقي كلمات الدرس اللي لسه متعلمة (لو المستخدم وقف في النص) */
  lessonRemaining: number
  lessonWordCount: number
  due: WordProgress[]
  newDays: number
  weekLimit: number
  introducedToday: number
  reason: string
}

export function dailyPlan(
  user: UserState,
  lessons: Lesson[],
  settings: Settings,
  now: Date = new Date(),
): DailyPlan {
  const ladder = intervalsOf(settings)
  const ready = lessons.filter(hasContent).sort((a, b) => a.book - b.book || a.number - b.number)

  let lesson: Lesson | null = null
  for (const l of ready) {
    const words = l.teaching?.words ?? []
    if (words.some((w) => !user.words[w.id])) {
      lesson = l
      break
    }
  }

  const lessonWords = lesson?.teaching?.words ?? []
  const remaining = lessonWords.filter((w) => !user.words[w.id])
  const perDay = settings.newPerDay > 0 ? settings.newPerDay : remaining.length
  const newWords = remaining.slice(0, perDay)
  const today = dayKey(now)
  const introducedToday = introducedOn(user, today).length
  const newDays = newDaysThisWeek(user, now)
  const due = dueWords(user, now)

  const isReviewDay = newDays >= NEW_DAYS_PER_WEEK && introducedToday === 0 && due.length > 0
  let type: DailyPlan['type'] = 'learn'
  let reason = ''

  if (!lesson || !newWords.length) {
    type = due.length ? 'review' : 'no-content'
    reason = due.length
      ? 'خلصت كلمات الدروس المتاحة، فالنهاردة مراجعة لحد ما يوصل محتوى الدرس الجاي.'
      : 'مفيش كلمات جديدة متاحة ومفيش حاجة مستحقة للمراجعة.'
  } else if (isReviewDay) {
    type = 'review'
    reason = `النهاردة يوم مراجعة: خلّصت ${newDays} أيام تعلّم جديد الأسبوع ده. مفيش درس جديد النهاردة.`
  } else {
    reason = `درس النهاردة: ${lesson.titleAr} — ${newWords.length} كلمة جديدة.`
  }

  return {
    type,
    lesson,
    newWords: type === 'review' ? [] : newWords,
    lessonRemaining: remaining.length,
    lessonWordCount: lessonWords.length,
    due,
    newDays,
    weekLimit: NEW_DAYS_PER_WEEK,
    introducedToday,
    reason: reason || (ladder.length ? '' : ''),
  }
}

export interface LessonMastery {
  total: number
  introduced: number
  mastered: number
  longterm: number
  due: number
  pct: number
}

export function lessonMastery(user: UserState, lesson: Lesson, now: Date = new Date()): LessonMastery {
  const words = lesson.teaching?.words ?? []
  let introduced = 0
  let mastered = 0
  let longterm = 0
  let due = 0
  for (const w of words) {
    const rec = user.words[w.id]
    if (!rec) continue
    introduced += 1
    const st = wordState(rec, now)
    if (st === 'mastered') mastered += 1
    if (st === 'longterm') longterm += 1
    if (st === 'review') due += 1
  }
  const pct = words.length ? Math.round(((mastered + longterm) / words.length) * 100) : 0
  return { total: words.length, introduced, mastered, longterm, due, pct }
}

export function isMastered(rec: WordProgress | undefined): boolean {
  return Boolean(rec && rec.intervalDays >= MASTERED_DAYS && rec.lastGrade !== 'wrong' && rec.lastGrade !== 'hesitant')
}

export interface BookWordProgress {
  total: number
  introduced: number
  mastered: number
  pct: number
  lessonsWithContent: number
}

/** تقدم الكتاب بالكلمات مش بالدروس: الإتقان هو المقياس */
export function bookWordProgress(user: UserState, lessons: Lesson[], book: number, now: Date = new Date()): BookWordProgress {
  let total = 0
  let introduced = 0
  let mastered = 0
  const inBook = lessons.filter((l) => l.book === book && hasContent(l))
  for (const l of inBook) {
    for (const w of l.teaching?.words ?? []) {
      total += 1
      const rec = user.words[w.id]
      if (!rec) continue
      introduced += 1
      const st = wordState(rec, now)
      if (st === 'mastered' || st === 'longterm') mastered += 1
    }
  }
  return { total, introduced, mastered, pct: total ? Math.round((mastered / total) * 100) : 0, lessonsWithContent: inBook.length }
}

/** كل الكلمات المتاحة للتعلم من الدروس المُدخلة */
export function allWords(lessons: Lesson[]): LessonWord[] {
  const out: LessonWord[] = []
  for (const l of lessons) if (hasContent(l)) out.push(...(l.teaching?.words ?? []))
  return out
}
