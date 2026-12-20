import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '../state/AppContext'
import type { Lesson, LessonWord, Question, StorySentence } from '../data/types'
import { Button, Card, Chip, SectionTitle } from '../components/ui'
import { downloadJSON } from '../data/db'

/* لوحة إدارة المحتوى: إدخال الدروس الأصلية يدويًا أو استيراد JSON.
   المحتوى الأصلي منفصل عن الطبقة التعليمية في نفس الكائن (original / teaching). */

export default function Admin() {
  const { content, saveContent, toast, lessons } = useApp()
  const entered = Object.values(content.lessons)
  const fileRef = useRef<HTMLInputElement>(null)

  const [form, setForm] = useState({
    book: 1,
    number: 2,
    topicAr: '',
    title: '',
    titleAr: '',
    words: '',
    story: '',
    grammar: '',
    questions: '',
    originalStory: '',
  })
  const [preview, setPreview] = useState<{ words: LessonWord[]; story: StorySentence[]; questions: Question[] } | null>(null)

  function parseWords(text: string): LessonWord[] {
    return text
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
      .map((line, i) => {
        const [en, ar, arPron, example, exampleAr] = line.split('|').map((s) => s?.trim())
        if (!en || !ar) throw new Error(`السطر ${i + 1} في الكلمات ناقص (لازم كلمة | معنى)`)
        return { id: `c-${en.toLowerCase().replace(/\s+/g, '-')}-${i}`, en, ar, arPron, example, exampleAr }
      })
  }

  function parseStory(text: string): StorySentence[] {
    return text
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
      .map((line, i) => {
        const [en, ar] = line.split('|').map((s) => s?.trim())
        if (!en || !ar) throw new Error(`السطر ${i + 1} في القصة ناقص (لازم إنجليزي | عربي)`)
        return { id: `cs-${i}`, en, ar }
      })
  }

  function parseQuestions(text: string): Question[] {
    if (!text.trim()) return []
    const data = JSON.parse(text)
    if (!Array.isArray(data)) throw new Error('الأسئلة لازم تكون مصفوفة JSON')
    return data.map((q, i) => ({ ...q, id: q.id ?? `cq-${i}` }))
  }

  function doPreview() {
    try {
      const words = parseWords(form.words)
      const story = parseStory(form.story)
      const questions = parseQuestions(form.questions)
      setPreview({ words, story, questions })
      toast(`جاهز: ${words.length} كلمة، ${story.length} جملة، ${questions.length} سؤال`, 'info')
    } catch (e) {
      setPreview(null)
      toast((e as Error).message, 'err')
    }
  }

  function save() {
    try {
      const words = parseWords(form.words)
      const story = parseStory(form.story)
      const questions = parseQuestions(form.questions)
      if (!form.title || !form.titleAr) throw new Error('اكتب عنوان الدرس بالعربي والإنجليزي')
      if (form.book < 1 || form.book > 5) throw new Error('رقم الكتاب من 1 لـ5')
      if (form.number < 1 || form.number > 35) throw new Error('رقم الدرس من 1 لـ35')

      const id = `b${form.book}-l${form.number}`
      const lesson: Lesson = {
        id,
        book: form.book,
        number: form.number,
        topic: `b${form.book}-t${Math.ceil(form.number / 7)}`,
        topicAr: form.topicAr || `موضوع ${Math.ceil(form.number / 7)}`,
        title: form.title,
        titleAr: form.titleAr,
        wordCount: words.length,
        hasOriginal: Boolean(form.originalStory.trim()),
        original: form.originalStory.trim() ? { storyText: form.originalStory } : undefined,
        source: 'مُدخل يدويًا من الكتاب',
        updatedAt: new Date().toISOString(),
        teaching: {
          words,
          story,
          grammarNotes: form.grammar.split('\n').map((s) => s.trim()).filter(Boolean),
          drills: questions.filter((q) => ['mc', 'tf', 'fill', 'order', 'short'].includes(q.kind)),
          production: questions.filter((q) => q.kind === 'produce'),
          quiz: questions.length ? questions : words.slice(0, 10).map((w, i) => ({
            id: `aq-${i}`,
            kind: 'mc' as const,
            prompt: w.en,
            promptAr: 'اختار المعنى الصح',
            options: [w.ar, ...words.filter((x) => x.id !== w.id).slice(0, 2).map((x) => x.ar)].sort(() => Math.random() - 0.5),
            answer: w.ar,
            wordId: w.id,
          })),
        },
      }
      saveContent({ ...content, lessons: { ...content.lessons, [id]: lesson } })
      toast('الدرس اتحفظ ✓')
      setPreview(null)
    } catch (e) {
      toast((e as Error).message, 'err')
    }
  }

  function importFile(file: File) {
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result))
        const incoming: Lesson[] = data.content?.lessons
          ? Object.values(data.content.lessons)
          : data.lessons
            ? Object.values(data.lessons)
            : Array.isArray(data)
              ? data
              : [data]
        if (!incoming.length || !incoming[0]?.id) throw new Error('صيغة الملف غير معروفة')
        const map = { ...content.lessons }
        incoming.forEach((l) => (map[l.id] = l))
        saveContent({ ...content, lessons: map })
        toast(`تم استيراد ${incoming.length} درس ✓`)
      } catch (e) {
        toast((e as Error).message || 'الملف مش صالح', 'err')
      }
    }
    reader.readAsText(file)
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-[22px] font-extrabold text-navy">لوحة إدارة المحتوى</h1>
        <p className="mt-1 text-[13px] leading-6 text-muted">
          المحتوى الأصلي بيتسجل من الكتاب بس. اللي مش مُدخل بيظهر «غير جاهز» في المنصة، ومفيش أي كلمة أو قصة بتتولّد من عند المنصة.
        </p>
      </div>

      <Card>
        <SectionTitle sub={`${entered.length} درس مُدخل`}>الدروس المُدخلة</SectionTitle>
        <div className="space-y-2">
          {entered.map((l) => (
            <div key={l.id} className="flex items-center justify-between rounded-xl border border-line px-3 py-2.5">
              <div className="min-w-0">
                <p className="truncate text-[12.5px] font-semibold text-navy">
                  الكتاب {l.book} · الدرس {l.number} — {l.titleAr}
                </p>
                <p className="text-[10.5px] text-muted">
                  {l.teaching?.words.length ?? 0} كلمة · {l.teaching?.story.length ?? 0} جملة · {l.original?.storyText ? 'فيه نص أصلي' : 'بدون نص أصلي'}
                </p>
              </div>
              <div className="flex shrink-0 gap-1.5">
                <Link to={`/lesson/${l.id}`}>
                  <Button size="sm" variant="soft">
                    افتح
                  </Button>
                </Link>
                <Button
                  size="sm"
                  variant="danger"
                  onClick={() => {
                    if (!confirm(`حذف درس ${l.titleAr}؟`)) return
                    const map = { ...content.lessons }
                    delete map[l.id]
                    saveContent({ ...content, lessons: map })
                    toast('اتحذف', 'info')
                  }}
                >
                  حذف
                </Button>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <SectionTitle sub="الصيغة: كل سطر عنصر">إضافة درس جديد</SectionTitle>
        <div className="grid grid-cols-2 gap-2">
          <label className="block">
            <span className="text-[11px] font-semibold text-muted">الكتاب</span>
            <input
              type="number"
              min={1}
              max={5}
              value={form.book}
              onChange={(e) => setForm({ ...form, book: Number(e.target.value) })}
              className="mt-1 w-full rounded-xl border border-line bg-surface-2 px-3 py-2 text-[13px]"
            />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-muted">رقم الدرس</span>
            <input
              type="number"
              min={1}
              max={35}
              value={form.number}
              onChange={(e) => setForm({ ...form, number: Number(e.target.value) })}
              className="mt-1 w-full rounded-xl border border-line bg-surface-2 px-3 py-2 text-[13px]"
            />
          </label>
          <label className="col-span-2 block">
            <span className="text-[11px] font-semibold text-muted">عنوان الدرس بالعربي</span>
            <input
              value={form.titleAr}
              onChange={(e) => setForm({ ...form, titleAr: e.target.value })}
              placeholder="مثال: السوبر ماركت والأكل"
              className="mt-1 w-full rounded-xl border border-line bg-surface-2 px-3 py-2 text-[13px]"
            />
          </label>
          <label className="col-span-2 block">
            <span className="text-[11px] font-semibold text-muted">العنوان بالإنجليزي</span>
            <input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Supermarket & Food"
              dir="ltr"
              className="en mt-1 w-full rounded-xl border border-line bg-surface-2 px-3 py-2 text-left text-[13px]"
            />
          </label>
        </div>

        <label className="mt-3 block">
          <span className="text-[11px] font-semibold text-muted">الكلمات — كل سطر: كلمة | معنى | نطق | مثال | ترجمة المثال</span>
          <textarea
            value={form.words}
            onChange={(e) => setForm({ ...form, words: e.target.value })}
            rows={5}
            placeholder={'shelf | رف | شِلف | The shelf was high. | كان الرف عاليًا.'}
            className="mt-1 w-full rounded-xl border border-line bg-surface-2 px-3 py-2 text-[12.5px] leading-6"
          />
        </label>

        <label className="mt-2 block">
          <span className="text-[11px] font-semibold text-muted">القصة المبسطة — كل سطر: جملة إنجليزي | الترجمة</span>
          <textarea
            value={form.story}
            onChange={(e) => setForm({ ...form, story: e.target.value })}
            rows={5}
            placeholder={'He read the price tag. | قرأ بطاقة السعر.'}
            className="mt-1 w-full rounded-xl border border-line bg-surface-2 px-3 py-2 text-[12.5px] leading-6"
          />
        </label>

        <label className="mt-2 block">
          <span className="text-[11px] font-semibold text-muted">نص القصة الأصلي (اختياري — بيتعرض في Original Reading)</span>
          <textarea
            value={form.originalStory}
            onChange={(e) => setForm({ ...form, originalStory: e.target.value })}
            rows={3}
            className="mt-1 w-full rounded-xl border border-line bg-surface-2 px-3 py-2 text-[12.5px] leading-6"
          />
        </label>

        <label className="mt-2 block">
          <span className="text-[11px] font-semibold text-muted">ملاحظات قواعد (كل سطر ملاحظة)</span>
          <textarea
            value={form.grammar}
            onChange={(e) => setForm({ ...form, grammar: e.target.value })}
            rows={2}
            className="mt-1 w-full rounded-xl border border-line bg-surface-2 px-3 py-2 text-[12.5px] leading-6"
          />
        </label>

        <label className="mt-2 block">
          <span className="text-[11px] font-semibold text-muted">الأسئلة (JSON اختياري)</span>
          <textarea
            value={form.questions}
            onChange={(e) => setForm({ ...form, questions: e.target.value })}
            rows={4}
            dir="ltr"
            placeholder={'[{"kind":"mc","prompt":"shelf = ?","options":["رف","إيصال","خصم"],"answer":"رف"}]'}
            className="en mt-1 w-full rounded-xl border border-line bg-surface-2 px-3 py-2 text-left text-[11.5px] leading-6"
          />
        </label>

        <div className="mt-3 flex gap-2">
          <Button variant="soft" onClick={doPreview} className="flex-1">
            معاينة
          </Button>
          <Button onClick={save} className="flex-[2]">
            حفظ الدرس
          </Button>
        </div>

        {preview && (
          <div className="anim-rise mt-3 rounded-xl bg-surface-2 p-3 text-[12px] leading-6 text-muted">
            <p className="font-bold text-navy">معاينة</p>
            <p>كلمات: {preview.words.map((w) => w.en).join(' · ')}</p>
            <p className="mt-1">قصة: {preview.story.length} جملة</p>
            <p className="mt-1">أسئلة: {preview.questions.length}</p>
          </div>
        )}
      </Card>

      <Card>
        <SectionTitle>استيراد وتصدير</SectionTitle>
        <div className="flex flex-col gap-2">
          <Button variant="soft" full onClick={() => fileRef.current?.click()}>
            استيراد دروس من ملف JSON
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) importFile(f)
              e.target.value = ''
            }}
          />
          <Button variant="soft" full onClick={() => downloadJSON({ app: '5000-words', kind: 'content', version: 1, exportedAt: new Date().toISOString(), content }, 'rehla5000-content.json')}>
            تصدير كل المحتوى
          </Button>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          <Chip tone="muted">{lessons.length} خانة في المنهج</Chip>
          <Chip tone="green">{entered.length} مُدخل</Chip>
          <Chip tone="danger">{lessons.length - entered.length} غير جاهز</Chip>
        </div>
      </Card>
    </div>
  )
}
