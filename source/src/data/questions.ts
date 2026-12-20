import type { LessonWord, QMode, Question, WordProgress } from './types'

/* =====================================================================
   مولّد الأسئلة: ٧ أنماط، خيارات عشوائية، ومن غير تكرار نفس النمط
   ===================================================================== */

export const ALL_MODES: QMode[] = ['en2ar', 'ar2en', 'listen', 'spell', 'context', 'typeMeaning', 'produce']

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** كلمات الدرس + كل الكلمات المتاحة كبدائل للمعاني */
export function wordPool(lessons: { teaching?: { words: LessonWord[] } }[]): LessonWord[] {
  const out: LessonWord[] = []
  for (const l of lessons) for (const w of l.teaching?.words ?? []) out.push(w)
  return out
}

function pickDistractors(pool: LessonWord[], word: LessonWord, n: number): LessonWord[] {
  const seen = new Set<string>([word.ar])
  const out: LessonWord[] = []
  for (const cand of shuffle(pool)) {
    if (cand.id === word.id || seen.has(cand.ar)) continue
    seen.add(cand.ar)
    out.push(cand)
    if (out.length >= n) break
  }
  return out
}

/** إخفاء جزء من حروف الكلمة لسؤال «أكمل الكلمة الناقصة» */
export function maskWord(en: string): string {
  const chars = [...en]
  const letters = chars.map((c, i) => (/[a-zA-Z]/.test(c) ? i : -1)).filter((i) => i >= 0)
  if (letters.length <= 2) return en
  const hideCount = Math.max(1, Math.round(letters.length * 0.4))
  const hide = new Set(shuffle(letters).slice(0, hideCount))
  return chars.map((c, i) => (hide.has(i) ? '_' : c)).join('')
}

/** جملة السياق: مثال الكلمة نفسه لو موجود، وإلا جملة A1 بسيطة */
export function contextFor(word: LessonWord): { sentence: string; blanked: string } | null {
  const ex = word.example?.trim()
  if (!ex) return null
  const lower = ex.toLowerCase()
  const target = word.en.toLowerCase()
  const idx = lower.indexOf(target)
  if (idx < 0) return null
  const blanked = ex.slice(0, idx) + '_____' + ex.slice(idx + target.length)
  return { sentence: ex, blanked }
}

export function buildQuestion(word: LessonWord, mode: QMode, pool: LessonWord[], seq = 0): Question | null {
  const id = `q-${word.id}-${mode}-${seq}`
  const base = { id, wordId: word.id, mode }

  if (mode === 'en2ar') {
    const options = shuffle([word.ar, ...pickDistractors(pool, word, 2).map((w) => w.ar)])
    return {
      ...base,
      kind: 'mc',
      prompt: word.en,
      promptAr: 'اختار المعنى الصح',
      audioText: word.en,
      options,
      answer: word.ar,
      explanationAr: `${word.en} = ${word.ar}${word.arPron ? ` — النطق: ${word.arPron}` : ''}`,
    }
  }

  if (mode === 'ar2en') {
    const options = shuffle([word.en, ...pickDistractors(pool, word, 2).map((w) => w.en)])
    return {
      ...base,
      kind: 'mc',
      prompt: word.ar,
      promptAr: 'اختار الكلمة الإنجليزية اللي معناها كده',
      options,
      answer: word.en,
      explanationAr: `${word.ar} = ${word.en}`,
    }
  }

  if (mode === 'listen') {
    const options = shuffle([word.en, ...pickDistractors(pool, word, 2).map((w) => w.en)])
    return {
      ...base,
      kind: 'listen',
      prompt: 'استمع واختار الكلمة اللي سمعتها',
      promptAr: 'دوس على السماعة أكتر من مرة لو محتاج',
      audioText: word.en,
      options,
      answer: word.en,
      explanationAr: `اللي سمعتها: ${word.en} = ${word.ar}`,
    }
  }

  if (mode === 'spell') {
    const masked = maskWord(word.en)
    if (masked === word.en) {
      return {
        ...base,
        kind: 'short',
        prompt: `اكتب الكلمة كاملة: ${word.ar}`,
        promptAr: 'اكتبها بالإنجليزي',
        answer: word.en,
        accept: [word.en],
        explanationAr: `${word.ar} = ${word.en}`,
      }
    }
    return {
      ...base,
      kind: 'short',
      prompt: masked,
      promptAr: `أكمل الحروف الناقصة — المعنى: ${word.ar}`,
      answer: word.en,
      accept: [word.en],
      explanationAr: `${word.ar} = ${word.en}`,
    }
  }

  if (mode === 'context') {
    const ctx = contextFor(word)
    if (!ctx) {
      return buildQuestion(word, 'en2ar', pool, seq + 1)
    }
    const options = shuffle([word.en, ...pickDistractors(pool, word, 2).map((w) => w.en)])
    return {
      ...base,
      kind: 'fill',
      prompt: ctx.blanked,
      promptAr: 'اختار الكلمة اللي تكمّل الجملة',
      options,
      answer: word.en,
      explanationAr: `${ctx.sentence}${word.exampleAr ? ` — ${word.exampleAr}` : ''}`,
    }
  }

  if (mode === 'typeMeaning') {
    return {
      ...base,
      kind: 'short',
      prompt: `اكتب معنى: ${word.en}`,
      promptAr: 'اكتب المعنى بالعربي بكلماتك',
      check: 'ar-meaning',
      answer: word.ar,
      accept: [word.ar],
      explanationAr: `${word.en} = ${word.ar}`,
    }
  }

  // produce
  const model = word.example ?? `This is a ${word.en}.`
  return {
    ...base,
    kind: 'produce',
    prompt: `اكتب جملة بسيطة باستخدام "${word.en}"`,
    promptAr: `المعنى: ${word.ar} — جملة من عندك أحسن من حفظ المثال`,
    keywords: [word.en.split(' ')[0]],
    answer: model,
    explanationAr: 'مثال مقبول من الدرس — جملتك ممكن تكون مختلفة.',
  }
}

/** اختيار نمط مش متكرر: بنستبعد آخر نمطين اتعملوا للكلمة */
export function pickMode(rec?: WordProgress): QMode {
  const recent = new Set((rec?.history ?? []).slice(-2).map((h) => h.mode))
  const candidates = ALL_MODES.filter((m) => !recent.has(m))
  const pool = candidates.length ? candidates : ALL_MODES
  return pool[Math.floor(Math.random() * pool.length)]
}

export interface BuildOpts {
  count?: number
  modes?: QMode[]
  /** نستخدم سجل الكلمة عشان نغيّر النمط */
  records?: Record<string, WordProgress>
}

export function buildSet(words: LessonWord[], pool: LessonWord[], opts: BuildOpts = {}): Question[] {
  const picked = shuffle(words).slice(0, opts.count ?? words.length)
  const out: Question[] = []
  picked.forEach((w, i) => {
    const mode = opts.modes?.length
      ? opts.modes[i % opts.modes.length]
      : pickMode(opts.records?.[w.id])
    const q = buildQuestion(w, mode, pool, i)
    if (q) out.push(q)
  })
  return out
}

/** أسئلة التمييز (اختيار المعنى) لمجموعة كلمات */
export function buildDiscrimination(words: LessonWord[], pool: LessonWord[]): Question[] {
  return words
    .map((w, i) => buildQuestion(w, 'en2ar', pool, i))
    .filter((q): q is Question => Boolean(q))
}

/** أسئلة السياق لمجموعة كلمات */
export function buildContext(words: LessonWord[], pool: LessonWord[]): Question[] {
  return words
    .map((w, i) => buildQuestion(w, 'context', pool, i))
    .filter((q): q is Question => Boolean(q))
}

/** أسئلة الاستخدام (اكتب جملة) لمجموعة كلمات */
export function buildProduction(words: LessonWord[]): Question[] {
  return words.map((w, i) => buildQuestion(w, 'produce', [w], i)).filter((q): q is Question => Boolean(q))
}
