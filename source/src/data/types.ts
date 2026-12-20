/* أنواع البيانات الأساسية للمنصة
   المحتوى الأصلي (الكتاب) منفصل تمامًا عن الطبقة التعليمية المساعدة. */

export type WordType = 'noun' | 'verb' | 'adjective' | 'phrase' | 'adverb' | 'other'

export interface LessonWord {
  id: string
  en: string
  ar: string
  /** نطق تقريبي بالحروف العربية */
  arPron?: string
  type?: WordType
  /** مثال إنجليزي بسيط */
  example?: string
  exampleAr?: string
  /** ملاحظة صرفية أو تحذير نطق */
  note?: string
  /** صورة الكلمة (رابط مباشر حر الترخيص). لو مش موجودة، الكارت بيتقفل على المحتوى بدون أي فراغ. */
  image?: {
    src: string
    page?: string
    license?: string
    artist?: string
  }
}

export interface StorySentence {
  id: string
  en: string
  ar: string
  targets?: string[]
  note?: string
}

export type QuestionKind =
  | 'mc' // اختيار من متعدد
  | 'tf' // صح أو خطأ
  | 'fill' // أكمل الفراغ
  | 'order' // ترتيب
  | 'listen' // استمع واختر
  | 'short' // إجابة قصيرة
  | 'produce' // إنتاج جملة

/** نمط السؤال في نظام المراجعة — بيتبدّل عشان الكلمة تتحفظ من أكتر من اتجاه */
export type QMode = 'en2ar' | 'ar2en' | 'listen' | 'spell' | 'context' | 'typeMeaning' | 'produce'

export interface Question {
  id: string
  kind: QuestionKind
  /** السؤال كما يراه المتعلم */
  prompt: string
  promptAr?: string
  /** نص يُنطق (لأسئلة الاستماع أو الجملة الناقصة) */
  audioText?: string
  options?: string[]
  /** الإجابة الصحيحة: نص للـ mc/fill/tf، أو ترتيب للـ order */
  answer: string | string[]
  accept?: string[]
  keywords?: string[]
  explanationAr?: string
  wordId?: string
  /** النمط اللي اتبنى منه السؤال */
  mode?: QMode
  /** تصحيح خاص: معنى عربي مكتوب بالإيد */
  check?: 'ar-meaning'
}

export interface DialogueLine {
  speaker: string
  en: string
  ar: string
  voice?: 'a' | 'b'
}

export interface Dialogue {
  id: string
  title: string
  titleAr: string
  topic: string
  lines: DialogueLine[]
}

/** المحتوى الأصلي للدرس كما في الكتاب — يُدخل يدويًا فقط */
export interface OriginalContent {
  storyText?: string
  questions?: Question[]
  answers?: string[]
  bookExamples?: boolean
}

/** الطبقة التعليمية المساعدة المولّدة لخدمة الدرس */
export interface TeachingLayer {
  words: LessonWord[]
  story: StorySentence[]
  drills: Question[]
  production: Question[]
  quiz: Question[]
  dialogue?: Dialogue
  grammarNotes?: string[]
}

export interface Lesson {
  id: string
  book: number
  topic: string
  topicAr: string
  number: number
  title: string
  titleAr: string
  wordCount: number
  hasOriginal: boolean
  original?: OriginalContent
  teaching?: TeachingLayer
  source?: string
  updatedAt?: string
}

export interface Book {
  number: number
  titleAr: string
  lessons: number
}

export interface Topic {
  id: string
  book: number
  titleAr: string
  from: number
  to: number
}

/* ---------------- نظام حفظ الكلمات ---------------- */

/** تقييم الإجابة — بيحدد الخطوة الجاية في سلم المراجعة */
export type Grade = 'easy' | 'good' | 'hesitant' | 'wrong'

/** حالة الكلمة من غير ما نعتبر المشاهدة حفظ */
export type WordState = 'new' | 'learning' | 'review' | 'mastered' | 'longterm'

export interface ReviewLogEntry {
  at: string
  grade: Grade
  mode: QMode | 'recall'
}

/** سجل مستقل لكل كلمة */
export interface WordProgress {
  wordId: string
  lessonId: string
  /** رقم الخطوة في سلم المراجعة (0 = أول خطوة) */
  step: number
  /** الفترة الحالية بالأيام */
  intervalDays: number
  /** معامل السهولة — بيكبر مع الصح ويصغر مع التردد والغلط */
  ease: number
  dueAt: string
  firstSeenAt: string
  lastSeenAt: string
  lastGrade?: Grade
  /** عدد المراجعات اللي اتعملت فعليًا (استرجاع، مش مشاهدة) */
  reps: number
  correct: number
  wrong: number
  lapses: number
  history: ReviewLogEntry[]
}

export type AttemptKind = 'learn' | 'test' | 'review' | 'mixed' | 'free'

export interface QuizAttempt {
  id: string
  lessonId: string
  kind: AttemptKind
  score: number
  total: number
  at: string
  missedWords: string[]
}

/** محفوظ للتوافق مع بيانات النسخ القديمة */
export interface LessonProgress {
  lessonId: string
  stage: number
  completedStages: number[]
  completed: boolean
  completedAt?: string
  score?: number
  startedAt?: string
}

export interface Settings {
  voiceEnabled: boolean
  autoSpeak: boolean
  rate: number
  voiceName?: string
  accent: 'us' | 'uk'
  reduceMotion: boolean
  /** سلم المراجعة بالأيام — قابل للتعديل من الإعدادات */
  intervals: number[]
  /** عدد كلمات جديدة في اليوم — 0 يعني درس كامل */
  newPerDay: number
  /** هدف الجلسة اليومية بالدقايق */
  dailyMinutes: number
}

export interface UserState {
  version: number
  name: string
  lessons: Record<string, LessonProgress>
  words: Record<string, WordProgress>
  attempts: QuizAttempt[]
  /** محفوظ للتوافق — مش مستخدم في الواجهة */
  xp: number
  streak: number
  lastStudyDay?: string
  studyDays: string[]
  /** ثواني التعلم الفعلية */
  studySeconds: number
  badges: string[]
  settings: Settings
  nextReviewAt?: string
  createdAt: string
  updatedAt: string
}

export interface ContentState {
  version: number
  lessons: Record<string, Lesson>
}

export const BOOKS: Book[] = [
  { number: 1, titleAr: 'الكتاب الأول', lessons: 35 },
  { number: 2, titleAr: 'الكتاب الثاني', lessons: 35 },
  { number: 3, titleAr: 'الكتاب الثالث', lessons: 35 },
  { number: 4, titleAr: 'الكتاب الرابع', lessons: 35 },
  { number: 5, titleAr: 'الكتاب الخامس', lessons: 35 },
]

export const TOTAL_LESSONS = 175

export const WORD_STATE_LABEL: Record<WordState, string> = {
  new: 'جديدة',
  learning: 'قيد التعلم',
  review: 'تحتاج مراجعة',
  mastered: 'متقنة',
  longterm: 'متقنة على المدى الطويل',
}
