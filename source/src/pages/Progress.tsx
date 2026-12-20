import { Link } from 'react-router-dom'
import { useApp } from '../state/AppContext'
import { hasContent } from '../data/curriculum'
import { computeStats, wordState } from '../data/srs'
import { lessonMastery } from '../data/plan'
import { Button, Card, Chip, ProgressBar, SectionTitle, Stat } from '../components/ui'
import { Icon } from '../components/Icon'

export default function Progress() {
  const { user, lessons } = useApp()
  const stats = computeStats(user, lessons)
  const ready = lessons.filter(hasContent).sort((a, b) => a.book - b.book || a.number - b.number)
  const learned = Object.values(user.words)
  const now = new Date()

  const masteredPct = stats.wordsSeen ? Math.round(((stats.wordsMastered + stats.wordsLongterm) / stats.wordsSeen) * 100) : 0

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-[22px] font-extrabold text-navy">التقدم</h1>
        <p className="mt-1 text-[13px] text-muted">
          المقياس هنا مش عدد الكلمات اللي شفتها — المقياس هو الكلمات اللي بقت متقنة فعلًا.
        </p>
      </div>

      <Card className="text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-green-soft text-green">
          <Icon name="diamond" size={26} />
        </div>
        <div className="mt-2 text-[30px] font-extrabold leading-none text-navy">{masteredPct}%</div>
        <p className="mt-1 text-[12.5px] text-muted">
          {stats.wordsMastered + stats.wordsLongterm} كلمة متقنة من {stats.wordsSeen} كلمة دخلت نظام المراجعة
        </p>
        <div className="mt-3">
          <ProgressBar value={masteredPct} height={9} tone="green" />
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <Stat icon={<Icon name="list" size={18} />} value={stats.wordsSeen} label="كلمة متعلَّمة" tone="navy" />
        <Stat icon={<Icon name="diamond" size={18} />} value={stats.wordsMastered + stats.wordsLongterm} label="متقنة" tone="green" />
        <Stat icon={<Icon name="repeat" size={18} />} value={stats.wordsDue} label="تحتاج مراجعة" tone="gold" />
        <Stat icon={<Icon name="target" size={18} />} value={`${stats.accuracy}%`} label="دقة الإجابات" tone="navy" />
        <Stat icon={<Icon name="flame" size={18} />} value={stats.streak} label="يوم متتالي" tone="gold" />
        <Stat icon={<Icon name="clock" size={18} />} value={stats.minutes} label="دقيقة تعلّم" tone="navy" />
        <Stat icon={<Icon name="chart" size={18} />} value={stats.answers} label="إجابة مسجّلة" tone="green" />
        <Stat icon={<Icon name="seed" size={18} />} value={stats.wordsLearning} label="قيد التعلم" tone="navy" />
      </div>

      <Card>
        <SectionTitle sub="السبع أيام الجاية">المراجعة القادمة</SectionTitle>
        <div className="flex items-end justify-between gap-1.5">
          {stats.forecast.map((d) => (
            <div key={d.key} className="flex flex-1 flex-col items-center gap-1">
              <span className="text-[10px] font-semibold text-navy">{d.count || ''}</span>
              <div className="flex h-16 w-full items-end justify-center">
                <div
                  className={`w-full rounded-t-md ${d.count ? 'bg-gold' : 'bg-[#eef1f6]'}`}
                  style={{ height: `${Math.max(6, Math.min(100, d.count * 10))}%` }}
                />
              </div>
              <span className="text-[9.5px] text-muted">{d.label}</span>
            </div>
          ))}
        </div>
        <p className="mt-2 text-[11.5px] text-muted">
          المستحق بيتوزّع على الأيام حسب أدائك: اللي تعرفه بسهولة بيفضل غايب أطول.
        </p>
      </Card>

      <Card>
        <SectionTitle sub={`${learned.length} كلمة`}>حالة الكلمات</SectionTitle>
        <div className="space-y-2">
          <StateRow label="متقنة على المدى الطويل (٦٠ يوم+)" value={stats.states.longterm} total={learned.length} tone="green" />
          <StateRow label="متقنة (١٤ يوم+)" value={stats.states.mastered} total={learned.length} tone="green" />
          <StateRow label="قيد التعلم" value={stats.states.learning} total={learned.length} tone="navy" />
          <StateRow label="تحتاج مراجعة" value={stats.states.review} total={learned.length} tone="gold" />
        </div>
      </Card>

      <div>
        <SectionTitle sub={`${ready.length} درس متاح`}>الدروس</SectionTitle>
        <div className="space-y-2">
          {ready.map((l) => {
            const m = lessonMastery(user, l, now)
            const dueCount = (l.teaching?.words ?? []).filter((w) => wordState(user.words[w.id], now) === 'review').length
            return (
              <Card key={l.id} className="py-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-bold text-navy">{l.titleAr}</p>
                    <p className="mt-0.5 text-[11px] text-muted">
                      {m.introduced}/{m.total} كلمة دخلت · {m.mastered + m.longterm} متقنة
                      {dueCount ? ` · ${dueCount} مستحقة` : ''}
                    </p>
                  </div>
                  <Chip tone={m.pct >= 70 ? 'green' : m.pct > 0 ? 'navy' : 'muted'}>{m.pct}%</Chip>
                </div>
                <div className="mt-2">
                  <ProgressBar value={m.pct} height={6} tone={m.pct >= 70 ? 'green' : 'navy'} />
                </div>
              </Card>
            )
          })}
        </div>
        <Link to="/journey" className="mt-2 block text-center text-[12.5px] font-semibold text-navy-2">
          خريطة الكتاب كاملة ←
        </Link>
      </div>

      <Card>
        <SectionTitle sub="آخر 7 أيام">نشاطك اليومي</SectionTitle>
        <div className="flex items-end justify-between gap-1.5">
          {stats.weekly.map((d) => (
            <div key={d.key} className="flex flex-1 flex-col items-center gap-1">
              <div className="flex h-16 w-full items-end justify-center">
                <div
                  className={`w-full rounded-t-md ${d.questions ? 'bg-navy' : 'bg-[#eef1f6]'}`}
                  style={{ height: `${Math.max(6, Math.min(100, d.questions * 8))}%` }}
                  title={`${d.questions} سؤال · ${d.words} كلمة`}
                />
              </div>
              <span className="text-[9.5px] text-muted">{d.label}</span>
            </div>
          ))}
        </div>
        <div className="mt-3 flex items-center justify-between text-[11.5px] text-muted">
          <span>{stats.weekly.reduce((s, d) => s + d.questions, 0)} سؤال الأسبوع ده</span>
          <span className="font-semibold text-navy-2">{stats.masteredThisWeek} كلمة وصلت إتقان الأسبوع ده</span>
        </div>
      </Card>

      {user.attempts.length > 0 && (
        <Card>
          <SectionTitle sub={`${user.attempts.length} جلسة`}>آخر الجلسات</SectionTitle>
          <div className="space-y-1.5">
            {user.attempts
              .slice(-6)
              .reverse()
              .map((a) => (
                <div key={a.id} className="flex items-center justify-between rounded-xl bg-surface-2 px-3 py-2 text-[12px]">
                  <span className="text-muted">
                    {new Date(a.at).toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'short' })} —{' '}
                    {KIND_LABEL[a.kind] ?? a.kind}
                  </span>
                  <span className="font-semibold text-navy">
                    {a.score}/{a.total}
                  </span>
                </div>
              ))}
          </div>
        </Card>
      )}

      {!learned.length && (
        <Card className="text-center">
          <p className="text-[13px] font-semibold text-navy">لسه مفيش بيانات</p>
          <p className="mt-1 text-[12px] text-muted">أول جلسة كلمات هتبدأ تملأ الصفحة دي بأرقام حقيقية.</p>
          <Link to="/lesson" className="mt-3 block">
            <Button full>ابدأ كلمات اليوم</Button>
          </Link>
        </Card>
      )}
    </div>
  )
}

const KIND_LABEL: Record<string, string> = {
  learn: 'جلسة تعلّم',
  test: 'اختبار',
  review: 'مراجعة',
  mixed: 'مختلط',
  free: 'مراجعة حرة',
}

function StateRow({ label, value, total, tone }: { label: string; value: number; total: number; tone: 'navy' | 'green' | 'gold' }) {
  return (
    <div>
      <div className="flex items-center justify-between text-[11.5px] text-muted">
        <span>{label}</span>
        <span className="font-semibold text-navy">{value}</span>
      </div>
      <ProgressBar value={total ? (value / total) * 100 : 0} height={6} tone={tone} />
    </div>
  )
}
