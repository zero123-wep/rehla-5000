import type { ContentState, Lesson, UserState } from './types'
import { BOOKS, TOTAL_LESSONS } from './types'

/* خريطة المنهج: 5 كتب × 35 درس = 175 درس.
   الدروس اللي محتواها مش مُدخل بتظهر «غير جاهز» — مفيش أي محتوى مُخترع. */

export const LESSONS_PER_BOOK = 35
export const TOPICS_PER_BOOK = 5
export const LESSONS_PER_TOPIC = 7

export function lessonId(book: number, number: number): string {
  return `b${book}-l${number}`
}

export function placeholderLesson(book: number, number: number): Lesson {
  const topicIdx = Math.min(TOPICS_PER_BOOK, Math.floor((number - 1) / LESSONS_PER_TOPIC) + 1)
  return {
    id: lessonId(book, number),
    book,
    topic: `b${book}-t${topicIdx}`,
    topicAr: `موضوع ${topicIdx}`,
    number,
    title: `Lesson ${number}`,
    titleAr: `الدرس ${number}`,
    wordCount: 0,
    hasOriginal: false,
  }
}

/** كل الدروس بالترتيب، مع المحتوى المُدخل فقط */
export function allLessons(content: ContentState): Lesson[] {
  const entered = Object.values(content.lessons).map(withUniqueWordIds)
  const bySlot = new Map<string, Lesson>()
  for (const l of entered) bySlot.set(lessonId(l.book, l.number), l)

  const out: Lesson[] = []
  for (const b of BOOKS) {
    for (let n = 1; n <= b.lessons; n++) {
      const id = lessonId(b.number, n)
      out.push(bySlot.get(id) ?? placeholderLesson(b.number, n))
    }
  }
  return out.slice(0, TOTAL_LESSONS)
}


/** معرّف الكلمة فريد على مستوى المنصة: معرّف الدرس + معرّف الكلمة في الدرس.
    من غير كده كلمات الدرس ١ والدرس ٢ بيتلخبطوا لأن كل درس بيرقم من w1. */
export function withUniqueWordIds(lesson: Lesson): Lesson {
  const words = lesson.teaching?.words
  if (!words?.length) return lesson
  const prefix = `${lesson.id}:`
  const mapped = words.map((w) => (w.id.startsWith(prefix) ? w : { ...w, id: `${prefix}${w.id}` }))
  return { ...lesson, teaching: { ...lesson.teaching!, words: mapped } }
}

export function hasContent(lesson: Lesson): boolean {
  return Boolean(lesson.teaching?.words?.length)
}

export function globalIndex(lesson: Lesson): number {
  return (lesson.book - 1) * LESSONS_PER_BOOK + lesson.number
}

export function isCompleted(user: UserState, lesson: Lesson): boolean {
  return Boolean(user.lessons[lesson.id]?.completed)
}

/** الدرس مفتوح لو اللي قبله خلص (أو هو الأول).
    أي درس محتواه مُدخل (زي الدرس ٢) مفتوح على طول — المستخدم طلب الدروس المفتوحة. */
export function isUnlocked(user: UserState, lessons: Lesson[], lesson: Lesson): boolean {
  if (hasContent(lesson)) return true
  const idx = lessons.findIndex((l) => l.id === lesson.id)
  if (idx <= 0) return true
  return Boolean(user.lessons[lessons[idx - 1].id]?.completed)
}

export function currentLesson(user: UserState, lessons: Lesson[]): Lesson {
  const next = lessons.find((l) => !isCompleted(user, l) && isUnlocked(user, lessons, l))
  return next ?? lessons[0]
}

export function nextReadyLesson(user: UserState, lessons: Lesson[]): Lesson | null {
  const ready = lessons.filter((l) => hasContent(l) && !isCompleted(user, l))
  return ready[0] ?? null
}

export interface TopicGroup {
  topic: number
  titleAr: string
  lessons: Lesson[]
}

export function topicsOfBook(lessons: Lesson[], book: number): TopicGroup[] {
  const inBook = lessons.filter((l) => l.book === book)
  const groups: TopicGroup[] = []
  for (let t = 1; t <= TOPICS_PER_BOOK; t++) {
    const slice = inBook.slice((t - 1) * LESSONS_PER_TOPIC, t * LESSONS_PER_TOPIC)
    if (!slice.length) continue
    const named = slice.find((l) => hasContent(l))
    groups.push({ topic: t, titleAr: named ? named.topicAr : `موضوع ${t}`, lessons: slice })
  }
  return groups
}

export function bookProgress(user: UserState, lessons: Lesson[], book: number) {
  const inBook = lessons.filter((l) => l.book === book)
  const done = inBook.filter((l) => isCompleted(user, l)).length
  return { done, total: inBook.length, pct: Math.round((done / inBook.length) * 100) }
}

export function overallProgress(user: UserState, lessons: Lesson[]) {
  const done = lessons.filter((l) => isCompleted(user, l)).length
  return { done, total: TOTAL_LESSONS, pct: Math.round((done / TOTAL_LESSONS) * 100) }
}

export function lessonLabel(lesson: Lesson): string {
  return hasContent(lesson) ? lesson.titleAr : `الدرس ${lesson.number}`
}
