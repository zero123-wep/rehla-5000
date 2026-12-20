/* محرّك الصوت — طبقة مجرّدة.
   المحرك الافتراضي: speechSynthesis بتاع المتصفح (شغال بدون مفاتيح).
   ElevenLabs / Azure: نفس الواجهة، بينادوا على backend آمن عبر VITE_TTS_ENDPOINT.
   ممنوع أي مفتاح API هنا: المفاتيح على السيرفر فقط. */

export interface VoiceOptions {
  rate?: number
  accent?: 'us' | 'uk'
  voiceName?: string
  pitch?: number
}

export interface VoiceEngine {
  readonly id: string
  readonly label: string
  readonly ready: boolean
  speak(text: string, opts?: VoiceOptions): Promise<void>
  stop(): void
  voices(): Promise<{ name: string; lang: string }[]>
}

class BrowserEngine implements VoiceEngine {
  id = 'browser'
  label = 'صوت المتصفح'
  ready = typeof window !== 'undefined' && 'speechSynthesis' in window

  voices(): Promise<{ name: string; lang: string }[]> {
    return new Promise((resolve) => {
      if (!this.ready) return resolve([])
      const list = () => speechSynthesis.getVoices().map((v) => ({ name: v.name, lang: v.lang }))
      const got = list()
      if (got.length) return resolve(got)
      speechSynthesis.onvoiceschanged = () => resolve(list())
      setTimeout(() => resolve(list()), 800)
    })
  }

  private pick(opts?: VoiceOptions): SpeechSynthesisVoice | undefined {
    const all = speechSynthesis.getVoices()
    const want = opts?.accent === 'uk' ? 'en-GB' : 'en-US'
    if (opts?.voiceName) {
      const named = all.find((v) => v.name === opts.voiceName)
      if (named) return named
    }
    return (
      all.find((v) => v.lang === want && /natural|google|samantha|aria|jenny/i.test(v.name)) ??
      all.find((v) => v.lang === want) ??
      all.find((v) => v.lang.startsWith('en'))
    )
  }

  speak(text: string, opts?: VoiceOptions): Promise<void> {
    if (!this.ready) return Promise.reject(new Error('الصوت مش مدعوم في المتصفح ده'))
    return new Promise((resolve, reject) => {
      try {
        speechSynthesis.cancel()
        const u = new SpeechSynthesisUtterance(text)
        const v = this.pick(opts)
        if (v) u.voice = v
        u.lang = v?.lang ?? (opts?.accent === 'uk' ? 'en-GB' : 'en-US')
        u.rate = opts?.rate ?? 0.85
        u.pitch = opts?.pitch ?? 1
        u.onend = () => resolve()
        u.onerror = (e) => (e.error === 'interrupted' || e.error === 'canceled' ? resolve() : reject(new Error(e.error)))
        speechSynthesis.speak(u)
      } catch (err) {
        reject(err as Error)
      }
    })
  }

  stop() {
    if (this.ready) speechSynthesis.cancel()
  }
}

/** محرك سحابي جاهز للتوصيل — يرجع ملف صوت من الـbackend ثم يشغّله */
class RemoteEngine implements VoiceEngine {
  id: string
  label: string
  ready: boolean
  private endpoint: string
  private audio: HTMLAudioElement | null = null

  constructor(id: string, label: string, endpoint: string) {
    this.id = id
    this.label = label
    this.endpoint = endpoint
    this.ready = Boolean(endpoint)
  }

  voices() {
    return Promise.resolve([
      { name: 'Rachel (ElevenLabs)', lang: 'en-US' },
      { name: 'Aria (Azure)', lang: 'en-US' },
    ])
  }

  async speak(text: string, opts?: VoiceOptions): Promise<void> {
    if (!this.endpoint) throw new Error('محرك الصوت السحابي غير مُهيّأ')
    const res = await fetch(this.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, voice: opts?.voiceName, rate: opts?.rate ?? 0.85, accent: opts?.accent ?? 'us' }),
    })
    if (!res.ok) throw new Error('خدمة الصوت رجّعت خطأ')
    const blob = await res.blob()
    const url = URL.createObjectURL(blob)
    this.stop()
    const audio = new Audio(url)
    audio.playbackRate = 1
    this.audio = audio
    await new Promise<void>((resolve, reject) => {
      audio.onended = () => {
        URL.revokeObjectURL(url)
        resolve()
      }
      audio.onerror = () => reject(new Error('الملف الصوتي مش اتشغّل'))
      audio.play().catch(reject)
    })
  }

  stop() {
    if (this.audio) {
      this.audio.pause()
      this.audio = null
    }
  }
}

const remoteEndpoint = (import.meta.env.VITE_TTS_ENDPOINT as string) || ''

/* المتصفح بيمنع التشغيل التلقائي قبل لمسة من المستخدم.
   بنفتح محرك الصوت بأول لمسة (صوت صامت قصير)، وبعد كده التشغيل التلقائي شغال. */
let audioUnlocked = false
let unlockInstalled = false

export function isAudioUnlocked() {
  return audioUnlocked
}

export function installAudioUnlock() {
  if (unlockInstalled || typeof window === 'undefined') return
  unlockInstalled = true
  const handler = () => {
    try {
      const u = new SpeechSynthesisUtterance(' ')
      u.volume = 0
      speechSynthesis.speak(u)
      audioUnlocked = true
    } catch {
      audioUnlocked = false
    }
    window.removeEventListener('pointerdown', handler)
    window.removeEventListener('keydown', handler)
    window.removeEventListener('touchstart', handler)
  }
  window.addEventListener('pointerdown', handler, { once: true })
  window.addEventListener('keydown', handler, { once: true })
  window.addEventListener('touchstart', handler, { once: true })
}

export const engines: Record<string, VoiceEngine> = {
  browser: new BrowserEngine(),
  elevenlabs: new RemoteEngine('elevenlabs', 'ElevenLabs (سحابي)', remoteEndpoint),
  azure: new RemoteEngine('azure', 'Azure Speech (سحابي)', remoteEndpoint),
}

export const activeEngine = (): VoiceEngine => {
  const wanted = (import.meta.env.VITE_TTS_ENGINE as string) || 'browser'
  const e = engines[wanted] ?? engines.browser
  return e.ready ? e : engines.browser
}

export async function speak(text: string, opts?: VoiceOptions) {
  const engine = activeEngine()
  try {
    await engine.speak(text, opts)
  } catch {
    if (engine.id !== 'browser') await engines.browser.speak(text, opts)
  }
}

export function stopSpeaking() {
  Object.values(engines).forEach((e) => e.stop())
}
