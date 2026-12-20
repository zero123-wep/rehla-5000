import type { ContentState, Settings, UserState, WordProgress } from './types'
import { defaultContent } from './content/lesson1'
import { DEFAULT_INTERVALS, addDays } from './srs'

/* طبقة البيانات معزولة خلف واجهة Store.
   النسخة الحالية: IndexedDB + localStorage احتياطي (local-first).
   المزامنة بين الأجهزة بتتضاف بنفس الواجهة من غير لمس الصفحات. */

export interface Store {
  loadUser(): Promise<UserState>
  saveUser(state: UserState): Promise<void>
  loadContent(): Promise<ContentState>
  saveContent(state: ContentState): Promise<void>
}

const USER_KEY = 'w5k.user.v1'
const CONTENT_KEY = 'w5k.content.v1'
const DB_NAME = 'w5k'
const STORE = 'kv'

export const defaultSettings: Settings = {
  voiceEnabled: true,
  autoSpeak: true,
  rate: 0.85,
  accent: 'us',
  reduceMotion: false,
  intervals: [...DEFAULT_INTERVALS],
  newPerDay: 0,
  dailyMinutes: 25,
}

export function newUser(): UserState {
  const now = new Date().toISOString()
  return {
    version: 2,
    name: 'عبدالرحمن',
    lessons: {},
    words: {},
    attempts: [],
    xp: 0,
    streak: 0,
    studyDays: [],
    studySeconds: 0,
    badges: [],
    settings: { ...defaultSettings },
    createdAt: now,
    updatedAt: now,
  }
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('no-idb'))
    const req = indexedDB.open(DB_NAME, 1)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE)
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error ?? new Error('idb-error'))
  })
}

async function idbGet<T>(key: string): Promise<T | null> {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly')
    const req = tx.objectStore(STORE).get(key)
    req.onsuccess = () => resolve((req.result as T) ?? null)
    req.onerror = () => reject(req.error)
  })
}

async function idbSet(key: string, value: unknown): Promise<void> {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite')
    tx.objectStore(STORE).put(value, key)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
}

async function get<T>(key: string): Promise<T | null> {
  try {
    const v = await idbGet<T>(key)
    if (v) return v
  } catch {
    /* IndexedDB غير متاح — نستخدم localStorage */
  }
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    return null
  }
}

async function set(key: string, value: unknown): Promise<void> {
  try {
    await idbSet(key, value)
  } catch {
    /* localStorage هو الخطة البديلة */
  }
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* مساحة ممتلئة */
  }
}

export const localStore: Store = {
  async loadUser() {
    const saved = await get<UserState>(USER_KEY)
    if (!saved) return newUser()
    return migrate(saved)
  },
  async saveUser(state) {
    state.updatedAt = new Date().toISOString()
    await set(USER_KEY, state)
  },
  async loadContent() {
    const saved = await get<ContentState>(CONTENT_KEY)
    const base = defaultContent()
    if (!saved) return base
    return { version: base.version, lessons: { ...base.lessons, ...saved.lessons } }
  },
  async saveContent(state) {
    await set(CONTENT_KEY, state)
  },
}

/* ---------- ترحيل بيانات النسخ القديمة ----------
   النسخة القديمة كان فيها mastery 0..5 بدل السجل الكامل.
   بنحوّل كل كلمة لسجل مستقل من غير ما نفقد أي تقدم أو أي موعد مراجعة. */
type LegacyWord = Partial<WordProgress> & {
  mastery?: number
  reviews?: number
  learnedAt?: string
  hard?: boolean
}

export function migrateWord(raw: LegacyWord, fallbackLesson = ''): WordProgress {
  const now = new Date().toISOString()
  if (typeof raw.step === 'number' && Array.isArray(raw.history)) {
    return {
      wordId: raw.wordId ?? '',
      lessonId: raw.lessonId ?? fallbackLesson,
      step: raw.step,
      intervalDays: raw.intervalDays ?? DEFAULT_INTERVALS[Math.min(raw.step, DEFAULT_INTERVALS.length - 1)],
      ease: raw.ease ?? 2.3,
      dueAt: raw.dueAt ?? addDays(1),
      firstSeenAt: raw.firstSeenAt ?? now,
      lastSeenAt: raw.lastSeenAt ?? now,
      lastGrade: raw.lastGrade,
      reps: raw.reps ?? 0,
      correct: raw.correct ?? 0,
      wrong: raw.wrong ?? 0,
      lapses: raw.lapses ?? 0,
      history: raw.history.slice(-24),
    }
  }

  const mastery = typeof raw.mastery === 'number' ? raw.mastery : 1
  const step = Math.max(0, Math.min(DEFAULT_INTERVALS.length - 1, Math.round(mastery) - 1))
  const seen = raw.lastSeenAt ?? raw.learnedAt ?? now
  return {
    wordId: raw.wordId ?? '',
    lessonId: raw.lessonId ?? fallbackLesson,
    step,
    intervalDays: DEFAULT_INTERVALS[step],
    ease: raw.hard ? 1.9 : 2.3,
    dueAt: raw.dueAt ?? addDays(DEFAULT_INTERVALS[step]),
    firstSeenAt: raw.learnedAt ?? seen,
    lastSeenAt: seen,
    reps: raw.reviews ?? 0,
    correct: raw.correct ?? 0,
    wrong: raw.wrong ?? 0,
    lapses: raw.wrong ?? 0,
    history: [],
  }
}

export function migrate(state: UserState): UserState {
  const base = newUser()
  const rawWords = (state.words ?? {}) as Record<string, LegacyWord>
  const words: Record<string, WordProgress> = {}
  for (const [id, w] of Object.entries(rawWords)) {
    const migrated = migrateWord({ ...w, wordId: w.wordId ?? id })
    if (!migrated.wordId) continue
    // معرّف الكلمة بقى «الدرس:الكلمة» — بنحوّل السجلات القديمة من غير ما نفقد تقدم
    const lessonId = migrated.lessonId || 'b1-t1-l1'
    const uniqueId = migrated.wordId.startsWith(`${lessonId}:`) ? migrated.wordId : `${lessonId}:${migrated.wordId}`
    words[uniqueId] = { ...migrated, wordId: uniqueId, lessonId }
  }
  return {
    ...base,
    ...state,
    version: 2,
    words,
    attempts: state.attempts ?? [],
    studyDays: state.studyDays ?? [],
    badges: state.badges ?? [],
    settings: { ...defaultSettings, ...(state.settings ?? {}), intervals: state.settings?.intervals ?? [...DEFAULT_INTERVALS] },
  }
}

/* ---------- تصدير واستيراد نسخة التقدم ---------- */

export interface Backup {
  app: '5000-words'
  kind: 'progress' | 'content'
  version: number
  exportedAt: string
  user?: UserState
  content?: ContentState
}

export function exportBackup(user: UserState, content?: ContentState): Backup {
  return {
    app: '5000-words',
    kind: content ? 'content' : 'progress',
    version: 2,
    exportedAt: new Date().toISOString(),
    ...(content ? { content } : { user }),
  }
}

export function downloadJSON(data: unknown, filename: string) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1500)
}

export function parseBackup(text: string): Backup {
  const data = JSON.parse(text) as Backup
  if (data.app !== '5000-words') throw new Error('الملف مش من المنصة دي')
  return data
}

export const dataMode = (import.meta.env.VITE_DATA_MODE as string) || 'local'
