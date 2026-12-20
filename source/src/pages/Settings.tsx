import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '../state/AppContext'
import { Button, Card, Chip, SectionTitle, SpeakButton } from '../components/ui'
import { downloadJSON, exportBackup, parseBackup } from '../data/db'
import { activeEngine } from '../audio/voiceEngine'
import { DEFAULT_INTERVALS, intervalsOf } from '../data/srs'

export default function Settings() {
  const { user, update, toast, replaceUser, resetProgress, content, saveContent } = useApp()
  const [voices, setVoices] = useState<{ name: string; lang: string }[]>([])
  const fileRef = useRef<HTMLInputElement>(null)
  const [draft, setDraft] = useState<string[]>(() => intervalsOf(user.settings).map(String))

  useEffect(() => {
    void activeEngine()
      .voices()
      .then((v) => setVoices(v.filter((x) => x.lang.startsWith('en'))))
  }, [])

  const s = user.settings
  const setS = (patch: Partial<typeof s>) => update((u) => { u.settings = { ...u.settings, ...patch } })

  function applyIntervals() {
    const nums = draft
      .map((d) => Math.round(Number(d)))
      .filter((n) => Number.isFinite(n) && n >= 1)
      .sort((a, b) => a - b)
    if (nums.length < 2) {
      toast('لازم خطوتين على الأقل في السلم', 'err')
      return
    }
    const unique = Array.from(new Set(nums)).slice(0, 8)
    setS({ intervals: unique })
    setDraft(unique.map(String))
    toast('تم تحديث سلم المراجعة ✓')
  }

  function onImport(file: File) {
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const data = parseBackup(String(reader.result))
        if (data.kind === 'progress' && data.user) {
          replaceUser(data.user)
          toast('تم استيراد تقدمك ✓')
        } else if (data.kind === 'content' && data.content) {
          saveContent(data.content)
          toast('تم استيراد المحتوى ✓')
        } else toast('الملف مفيهوش بيانات معروفة', 'err')
      } catch {
        toast('الملف مش صالح', 'err')
      }
    }
    reader.readAsText(file)
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-[22px] font-extrabold text-navy">الإعدادات</h1>
        <p className="mt-1 text-[13px] text-muted">كل حاجة هنا بتتحفظ على جهازك فورًا.</p>
      </div>

      <Card>
        <SectionTitle sub={activeEngine().label}>الصوت</SectionTitle>

        <Row label="تشغيل الصوت" desc="لو قفلته، النطق التلقائي وأي زرار سماع هيسكتوا.">
          <Toggle on={s.voiceEnabled} onChange={(v) => setS({ voiceEnabled: v })} />
        </Row>

        <Row label="نطق تلقائي للكلمة" desc="بينطق الكلمة أول ما تظهر في مرحلة التعرّف.">
          <Toggle on={s.autoSpeak} onChange={(v) => setS({ autoSpeak: v })} />
        </Row>

        <div className="mt-3">
          <div className="mb-1 flex items-center justify-between text-[12.5px]">
            <span className="font-semibold text-navy">سرعة النطق</span>
            <span className="text-muted">{s.rate.toFixed(2)}×</span>
          </div>
          <input
            type="range"
            min={0.5}
            max={1.2}
            step={0.05}
            value={s.rate}
            onChange={(e) => setS({ rate: Number(e.target.value) })}
            className="w-full accent-[#10233f]"
          />
          <div className="flex justify-between text-[10px] text-muted">
            <span>بطيء للتعلم</span>
            <span>طبيعي</span>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between">
          <div>
            <p className="text-[12.5px] font-semibold text-navy">اللهجة</p>
            <p className="text-[11px] text-muted">أمريكي أو بريطاني</p>
          </div>
          <div className="flex gap-1.5">
            <Button size="sm" variant={s.accent === 'us' ? 'primary' : 'soft'} onClick={() => setS({ accent: 'us' })}>
              أمريكي
            </Button>
            <Button size="sm" variant={s.accent === 'uk' ? 'primary' : 'soft'} onClick={() => setS({ accent: 'uk' })}>
              بريطاني
            </Button>
          </div>
        </div>

        {voices.length > 0 && (
          <div className="mt-3">
            <label className="mb-1 block text-[12.5px] font-semibold text-navy">صوت الجهاز</label>
            <select
              value={s.voiceName ?? ''}
              onChange={(e) => setS({ voiceName: e.target.value || undefined })}
              className="w-full rounded-xl border border-line bg-surface-2 px-3 py-2.5 text-[12.5px]"
            >
              <option value="">تلقائي (أفضل صوت إنجليزي متاح)</option>
              {voices.map((v) => (
                <option key={v.name} value={v.name}>
                  {v.name} — {v.lang}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="mt-3 flex items-center gap-2">
          <SpeakButton text="The cashier read the barcode." label="جرّب الصوت" />
          <SpeakButton text="The cashier read the barcode." size="sm" slow />
          <span className="text-[11px] text-muted">جرّب قبل ما تبدأ</span>
        </div>
      </Card>

      <Card>
        <SectionTitle sub="بيحدد إمتى الكلمة ترجعلك">سلم المراجعة</SectionTitle>
        <p className="text-[12px] leading-6 text-muted">
          الكلمة اللي تجاوبها صح بتتنقل خطوة فوق، واللي تتردد فيها بتفضل مكانها، واللي تغلط فيها بترجع للبداية.
          الأرقام دي هي الفترة بالأيام.
        </p>
        <div className="mt-3 grid grid-cols-6 gap-1.5">
          {draft.map((d, i) => (
            <div key={i} className="text-center">
              <input
                value={d}
                inputMode="numeric"
                onChange={(e) => {
                  const next = [...draft]
                  next[i] = e.target.value.replace(/[^0-9]/g, '')
                  setDraft(next)
                }}
                className="w-full rounded-xl border border-line bg-surface-2 px-1 py-2 text-center text-[13px] font-bold text-navy"
              />
              <span className="mt-1 block text-[9.5px] text-muted">خطوة {i + 1}</span>
            </div>
          ))}
        </div>
        <div className="mt-3 flex gap-2">
          <Button size="sm" onClick={applyIntervals}>
            حفظ السلم
          </Button>
          <Button
            size="sm"
            variant="soft"
            onClick={() => {
              setDraft(DEFAULT_INTERVALS.map(String))
              setS({ intervals: [...DEFAULT_INTERVALS] })
              toast('رجع للسلم الافتراضي', 'info')
            }}
          >
            رجّع الافتراضي
          </Button>
        </div>
        <p className="mt-2 text-[11px] text-muted">السلم الحالي: {intervalsOf(s).join(' ← ')} يوم</p>
      </Card>

      <Card>
        <SectionTitle sub="قد إيه كل يوم">الجلسة اليومية</SectionTitle>
        <Row label="عدد الكلمات الجديدة في اليوم" desc="٠ = كلمات الدرس كاملة (٢٩ كلمة).">
          <div className="flex gap-1.5">
            {[0, 15, 10].map((n) => (
              <Button key={n} size="sm" variant={s.newPerDay === n ? 'primary' : 'soft'} onClick={() => setS({ newPerDay: n })}>
                {n === 0 ? 'الدرس كامل' : n}
              </Button>
            ))}
          </div>
        </Row>
        <Row label="هدف الجلسة (دقايق)" desc="بيستخدم في التقدير بس، مفيش مؤقت بيقطع عليك.">
          <div className="flex gap-1.5">
            {[15, 25, 35].map((n) => (
              <Button key={n} size="sm" variant={s.dailyMinutes === n ? 'primary' : 'soft'} onClick={() => setS({ dailyMinutes: n })}>
                {n}
              </Button>
            ))}
          </div>
        </Row>
      </Card>

      <Card>
        <SectionTitle>التجربة</SectionTitle>
        <Row label="تقليل الحركة" desc="بيوقف الأنيميشن لو بيشوّشك أو بيبطّأ جهازك.">
          <Toggle on={s.reduceMotion} onChange={(v) => setS({ reduceMotion: v })} />
        </Row>
      </Card>

      <Card>
        <SectionTitle sub="نسخة تقدر تحتفظ بها أو تنقلها لجهاز تاني">بياناتك</SectionTitle>
        <div className="flex flex-col gap-2">
          <Button variant="soft" full onClick={() => downloadJSON(exportBackup(user), `rehla5000-progress-${new Date().toISOString().slice(0, 10)}.json`)}>
            تصدير التقدم (JSON)
          </Button>
          <Button variant="soft" full onClick={() => downloadJSON(exportBackup(user, content), 'rehla5000-content.json')}>
            تصدير المحتوى المُدخل (JSON)
          </Button>
          <Button variant="soft" full onClick={() => fileRef.current?.click()}>
            استيراد ملف (تقدم أو محتوى)
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) onImport(f)
              e.target.value = ''
            }}
          />
          <Button
            variant="danger"
            full
            onClick={() => {
              if (confirm('هيتم مسح كل تقدمك نهائيًا (الكلمات، المواعيد، النتائج). متأكد؟')) {
                resetProgress()
                toast('تم تصفير التقدم', 'info')
              }
            }}
          >
            تصفير التقدم
          </Button>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          <Chip tone="muted">تخزين محلي: IndexedDB + localStorage</Chip>
          <Chip tone="muted">{Object.keys(user.words).length} كلمة</Chip>
          <Chip tone="muted">{user.attempts.length} جلسة</Chip>
        </div>
        <p className="mt-2 text-[11px] leading-6 text-muted">
          تقدمك محفوظ على الجهاز ده. للنقل لجهاز تاني استخدم «تصدير» ثم «استيراد».
        </p>
      </Card>

      <Card>
        <SectionTitle sub="للمشرف">متقدم</SectionTitle>
        <Link to="/admin" className="flex items-center justify-between rounded-xl border border-line px-3 py-2.5 text-[12.5px] font-semibold text-navy">
          <span>إدارة المحتوى (إدخال الدروس)</span>
          <span className="text-muted">›</span>
        </Link>
      </Card>

      <Card>
        <SectionTitle sub="عشان تعرف انت على أي نسخة">النسخة</SectionTitle>
        <div className="flex items-center justify-between rounded-xl bg-surface-2 px-3 py-2.5">
          <span className="text-[12.5px] font-semibold text-navy">نسخة المنصة</span>
          <span dir="ltr" className="en text-[12px] font-bold text-muted">
            v{__APP_VERSION__} · {__BUILD_ID__}
          </span>
        </div>
        <Button
          variant="soft"
          full
          className="mt-2"
          onClick={async () => {
            const reg = await navigator.serviceWorker?.getRegistration()
            await reg?.update().catch(() => {})
            const base = window.location.href.split('?')[0].split('#')[0]
            window.location.replace(`${base}?v=${Date.now()}#/settings`)
          }}
        >
          حدّث لأحدث نسخة
        </Button>
      </Card>

      <Card>
        <SectionTitle>عن المنصة</SectionTitle>
        <p className="text-[12.5px] leading-6 text-muted">
          «رحلة الـ5000 كلمة» نظام حفظ ومراجعة لكلمات كتاب «أهم 5000 كلمة في اللغة الإنجليزية» — د. إبراهيم عادل.
          الكلمات والترتيب والمعاني من الكتاب، والمنصة بتدير الاسترجاع النشط والتكرار المتباعد لحد ما الكلمة تثبت في الذاكرة طويلة المدى.
        </p>
        <p className="mt-2 text-[11.5px] leading-6 text-muted">
          مش كورس قواعد ولا قصص — كل دقيقة هنا بتصرف على كلمة هتفضل معاك.
        </p>
      </Card>
    </div>
  )
}

function Row({ label, desc, children }: { label: string; desc?: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2">
      <div className="min-w-0">
        <p className="text-[12.5px] font-semibold text-navy">{label}</p>
        {desc && <p className="text-[11px] leading-5 text-muted">{desc}</p>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  )
}

function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      onClick={() => onChange(!on)}
      role="switch"
      aria-checked={on}
      className={`tap relative h-6 w-11 rounded-full transition-colors ${on ? 'bg-green' : 'bg-[#dfe4ec]'}`}
    >
      <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${on ? 'right-0.5' : 'right-[22px]'}`} />
    </button>
  )
}
