import { useEffect, useRef, useState, type DragEvent } from 'react'
import { Activity, AlertTriangle, Check, EyeOff, Lightbulb, Loader2, PawPrint, RotateCcw, Sparkles, UploadCloud, Video } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import { useToast } from '../context/ToastContext'
import { apiForm, errorText } from '../lib/api'
import { EMOTIONS } from '../data'
import type { VideoAnalysis } from '../types'

const MAX_VIDEO_MB = 25
const MAX_VIDEO_BYTES = MAX_VIDEO_MB * 1024 * 1024
const MAX_PROMPT_CHARS = 500
const ACCEPT = 'video/mp4,video/quicktime,video/webm,video/x-m4v,.mp4,.mov,.m4v,.webm'
const STAGES = [
  'Uploading your video securely',
  'Watching body posture and movement',
  'Reading behaviour and activity',
  'Writing up the mood signals',
]

const emotionMeta = (key: string) => EMOTIONS.find((e) => e.key === key)

function sizeLabel(bytes: number) {
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`
  return `${Math.max(1, Math.round(bytes / 1024))} KB`
}

export default function AIAnalyzer({ embedded = false }: { embedded?: boolean }) {
  const toast = useToast()
  const input = useRef<HTMLInputElement>(null)
  const abortRef = useRef<AbortController | null>(null)
  const animTimer = useRef<number | undefined>(undefined)
  const [file, setFile] = useState<File | null>(null)
  const [url, setUrl] = useState('')
  const [drag, setDrag] = useState(false)
  const [running, setRunning] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [result, setResult] = useState<VideoAnalysis | null>(null)
  const [prompt, setPrompt] = useState('')
  const [submittedPrompt, setSubmittedPrompt] = useState('')
  const [error, setError] = useState('')
  const [animate, setAnimate] = useState(false)

  useEffect(() => () => {
    if (url) URL.revokeObjectURL(url)
  }, [url])

  useEffect(() => () => {
    abortRef.current?.abort()
    window.clearTimeout(animTimer.current)
  }, [])

  useEffect(() => {
    if (!running) return
    setElapsed(0)
    const timer = window.setInterval(() => setElapsed((n) => n + 1), 1000)
    return () => window.clearInterval(timer)
  }, [running])

  const pick = (f?: File) => {
    if (!f || running) return
    const looksLikeVideo = f.type.startsWith('video/') || /\.(mp4|m4v|mov|webm)$/i.test(f.name)
    if (!looksLikeVideo) {
      toast('Please choose a video file (MP4, MOV or WebM)', 'error')
      return
    }
    if (f.size > MAX_VIDEO_BYTES) {
      toast(`Video is too large. Please choose one under ${MAX_VIDEO_MB} MB.`, 'error')
      return
    }
    window.clearTimeout(animTimer.current)
    setFile(f)
    setUrl(URL.createObjectURL(f))
    setResult(null)
    setSubmittedPrompt('')
    setError('')
    setAnimate(false)
  }

  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setDrag(false)
    pick(e.dataTransfer.files[0])
  }

  const analyze = async () => {
    if (!file || running) return
    window.clearTimeout(animTimer.current)
    const controller = new AbortController()
    abortRef.current = controller
    const cleanPrompt = prompt.trim()
    setRunning(true)
    setElapsed(0)
    setError('')
    setResult(null)
    setSubmittedPrompt(cleanPrompt)
    setAnimate(false)

    const form = new FormData()
    form.append('video', file)
    if (cleanPrompt) form.append('prompt', cleanPrompt)

    try {
      const data = await apiForm<{ analysis: VideoAnalysis }>('/ai/analyze-video', form, controller.signal)
      setResult(data.analysis)
      animTimer.current = window.setTimeout(() => setAnimate(true), 80)
    } catch (err) {
      if (controller.signal.aborted) return
      const message = errorText(err)
      setError(message)
      toast(message, 'error')
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null
        setRunning(false)
      }
    }
  }

  const cancel = () => {
    abortRef.current?.abort()
    abortRef.current = null
    setRunning(false)
  }

  const stage = elapsed < 2 ? 0 : elapsed < 10 ? 1 : elapsed < 24 ? 2 : 3
  const progress = Math.min(94, 8 + elapsed * 3.2)
  const primary = result && result.primaryEmotion !== 'unknown' ? emotionMeta(result.primaryEmotion) : undefined
  const answerBlock = result?.answer ? (
    <div className="mt-5 rounded-2xl border border-brand-100 bg-brand-50/60 p-4">
      {submittedPrompt && <p className="text-xs font-semibold text-brand-700">You asked: &ldquo;{submittedPrompt}&rdquo;</p>}
      <p className={`${submittedPrompt ? 'mt-1.5 ' : ''}text-sm leading-relaxed text-ink-800`}>{result.answer}</p>
    </div>
  ) : null

  return (
    <div className={embedded ? '' : 'container-x py-10'}>
      {!embedded && <PageHeader icon={Sparkles} title="AI emotion analyzer" subtitle="Upload a short video of your pet and see what their body language suggests about their mood." />}

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card animate-fade-up p-5 sm:p-6">
          {!file ? (
            <div
              onClick={() => input.current?.click()}
              onDragOver={(e) => { e.preventDefault(); setDrag(true) }}
              onDragLeave={() => setDrag(false)}
              onDrop={onDrop}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && input.current?.click()}
              className={`flex min-h-72 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition ${drag ? 'border-brand-500 bg-brand-50' : 'border-ink-200 hover:border-brand-500 hover:bg-ink-50'}`}
            >
              <UploadCloud className="h-10 w-10 text-brand-500" />
              <p className="mt-3 font-bold">Drop a video here or tap to choose</p>
              <p className="mt-1 text-sm text-ink-500">MP4, MOV or WebM, up to {MAX_VIDEO_MB} MB.</p>
              <p className="mt-1 text-xs text-ink-500">Best with 10 to 30 seconds and one pet clearly in frame.</p>
            </div>
          ) : (
            <div>
              <video src={url} controls playsInline className="aspect-video w-full rounded-2xl bg-ink-900" />
              <div className="mt-3 flex items-center justify-between gap-3 text-sm">
                <span className="flex min-w-0 items-center gap-2 text-ink-700">
                  <Video className="h-4 w-4 shrink-0" />
                  <span className="truncate">{file.name}</span>
                  <span className="shrink-0 text-xs text-ink-500">{sizeLabel(file.size)}</span>
                </span>
                <button type="button" className="shrink-0 font-semibold text-brand-600 hover:underline disabled:cursor-not-allowed disabled:opacity-50" onClick={() => input.current?.click()} disabled={running}>
                  Change
                </button>
              </div>
            </div>
          )}

          <div className="mt-4">
            <label htmlFor="analyzer-prompt" className="flex items-center justify-between gap-3 text-xs font-semibold text-ink-700">
              <span>Ask something about this video <span className="font-normal text-ink-500">(optional)</span></span>
              <span className="shrink-0 text-[11px] font-normal tabular-nums text-ink-300">{prompt.length}/{MAX_PROMPT_CHARS}</span>
            </label>
            <input
              id="analyzer-prompt"
              type="text"
              className="input mt-1.5"
              maxLength={MAX_PROMPT_CHARS}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && file && !running) { e.preventDefault(); analyze() } }}
              placeholder="e.g. Why is my dog doing this? Or give a funny caption"
              disabled={running}
              autoComplete="off"
            />
            <p className="mt-1.5 text-xs text-ink-500">Gemini replies in your language: English, Tamil, or Tanglish.</p>
          </div>

          {file && (
            <div>
              <button className="btn-primary mt-4 w-full py-3" onClick={analyze} disabled={running}>
                {running ? <><Loader2 className="h-4 w-4 animate-spin" /> Analyzing…</> : result ? <><RotateCcw className="h-4 w-4" /> Analyze again</> : <><Sparkles className="h-4 w-4" /> Analyze video</>}
              </button>
              {running ? (
                <button type="button" className="mt-2 w-full text-center text-xs font-semibold text-ink-500 transition hover:text-ink-900" onClick={cancel}>
                  Cancel analysis
                </button>
              ) : (
                <p className="mt-3 text-center text-xs text-ink-500">Powered by Google Gemini. Your video is sent to the AI service only for this analysis.</p>
              )}
            </div>
          )}
          <input
            ref={input}
            type="file"
            accept={ACCEPT}
            className="hidden"
            onChange={(e) => { pick(e.target.files?.[0]); e.target.value = '' }}
          />
        </div>

        <div className="card animate-fade-up p-5 sm:p-6" style={{ animationDelay: '100ms' }}>
          {running ? (
            <div className="animate-fade-in">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-lg font-bold">Analyzing your video…</h2>
                <span className="text-xs font-semibold text-ink-500">{elapsed}s</span>
              </div>
              <div
                className="mt-4 h-2 overflow-hidden rounded-full bg-ink-100"
                role="progressbar"
                aria-label="Analysis in progress"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(progress)}
              >
                <div className="h-full rounded-full bg-brand-500 transition-all duration-700" style={{ width: `${progress}%` }} />
              </div>
              <ul className="mt-5 space-y-3">
                {STAGES.map((s, i) => (
                  <li key={s} className={`flex items-center gap-3 text-sm transition ${i <= stage ? 'text-ink-900' : 'text-ink-300'}`}>
                    {i < stage ? <Check className="h-4 w-4 text-leaf-500" /> : i === stage ? <Loader2 className="h-4 w-4 animate-spin text-brand-500" /> : <span className="h-4 w-4 rounded-full border border-ink-200" />}
                    {s}
                  </li>
                ))}
              </ul>
              <p className="mt-5 text-xs leading-relaxed text-ink-500">Gemini is reviewing the clip frame by frame. This usually takes 10 to 40 seconds.</p>
            </div>
          ) : error ? (
            <div className="flex min-h-72 flex-col items-center justify-center text-center" role="alert">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-red-50 text-red-600">
                <AlertTriangle className="h-6 w-6" />
              </span>
              <h2 className="mt-4 text-lg font-bold">Could not analyze this video</h2>
              <p className="mt-2 max-w-sm text-sm text-ink-700">{error}</p>
              <button className="btn-primary mt-5" onClick={analyze} disabled={!file || running}>
                <RotateCcw className="h-4 w-4" /> Try again
              </button>
            </div>
          ) : result ? (
            result.petDetected ? (
              <div className="animate-fade-in">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold text-ink-500">Most likely mood</p>
                  {result.petType && <span className="chip bg-ink-50 text-ink-700">{result.petType}</span>}
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-2">
                  <h2 className="text-4xl font-extrabold">{primary?.label ?? 'Unclear'}</h2>
                  <span className={`chip ${primary?.chip ?? 'bg-ink-100 text-ink-700'}`}>{result.confidence}% confidence</span>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-ink-700">{result.summary}</p>
                {answerBlock}

                <div className="mt-6 space-y-4">
                  {result.emotions.map((e) => {
                    const meta = emotionMeta(e.emotion)
                    const label = meta?.label ?? e.emotion
                    return (
                      <div key={e.emotion}>
                        <div className="mb-1.5 flex justify-between gap-3 text-sm font-semibold">
                          <span>{label}</span>
                          <span className="tabular-nums">{e.score}/100</span>
                        </div>
                        <div
                          className="h-2.5 overflow-hidden rounded-full bg-ink-100"
                          role="progressbar"
                          aria-label={`${label} score`}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-valuenow={e.score}
                        >
                          <div className={`h-full rounded-full ${meta?.bar ?? 'bg-brand-500'} transition-all duration-700 ease-out`} style={{ width: animate ? `${e.score}%` : '0%' }} />
                        </div>
                        {e.evidence && <p className="mt-1.5 text-xs leading-relaxed text-ink-500">{e.evidence}</p>}
                      </div>
                    )
                  })}
                </div>

                {(result.behaviors.length > 0 || result.activities.length > 0) && (
                  <div className="mt-7 grid gap-4 sm:grid-cols-2">
                    {result.behaviors.length > 0 && (
                      <section className="rounded-2xl border border-ink-100 p-4">
                        <h3 className="flex items-center gap-2 text-sm font-bold"><PawPrint className="h-4 w-4 text-brand-500" /> Body-language cues</h3>
                        <ul className="mt-2.5 space-y-1.5 text-sm text-ink-700">
                          {result.behaviors.map((b) => (
                            <li key={b} className="flex gap-2"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" />{b}</li>
                          ))}
                        </ul>
                      </section>
                    )}
                    {result.activities.length > 0 && (
                      <section className="rounded-2xl border border-ink-100 p-4">
                        <h3 className="flex items-center gap-2 text-sm font-bold"><Activity className="h-4 w-4 text-leaf-500" /> Activities</h3>
                        <ul className="mt-2.5 space-y-1.5 text-sm text-ink-700">
                          {result.activities.map((a) => (
                            <li key={a} className="flex gap-2"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-leaf-500" />{a}</li>
                          ))}
                        </ul>
                      </section>
                    )}
                  </div>
                )}

                <div className="mt-5 rounded-2xl bg-brand-50 p-4">
                  <p className="flex items-center gap-2 text-sm font-bold text-brand-700"><Lightbulb className="h-4 w-4" /> What you can do</p>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-800">{result.advice}</p>
                </div>

                <p className="mt-5 rounded-xl bg-amber-50 p-3 text-xs leading-relaxed text-amber-800">
                  AI estimate based on visible cues only. It is not a veterinary or behavioural diagnosis. If your pet seems unwell or this behaviour continues, talk to a veterinarian.
                </p>
              </div>
            ) : (
              <div className="animate-fade-in">
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-ink-100 text-ink-700">
                  <EyeOff className="h-6 w-6" />
                </span>
                <p className="mt-4 text-sm font-semibold text-ink-500">No pet detected</p>
                <h2 className="mt-1 text-2xl font-extrabold sm:text-3xl">We couldn&rsquo;t see a pet clearly</h2>
                <p className="mt-3 text-sm leading-relaxed text-ink-700">{result.summary}</p>
                {answerBlock}
                <div className="mt-5 rounded-2xl bg-ink-50 p-4">
                  <p className="text-sm font-bold">For a better reading</p>
                  <p className="mt-1.5 text-sm text-ink-700">{result.advice}</p>
                  <ul className="mt-3 space-y-1.5 text-sm text-ink-700">
                    <li>Keep one pet clearly in frame for 10 to 30 seconds.</li>
                    <li>Use good lighting and film at your pet&rsquo;s level.</li>
                    <li>Avoid heavy camera shake or lots of background action.</li>
                  </ul>
                </div>
                <button className="btn-ghost mt-5 w-full" onClick={() => input.current?.click()}>
                  <Video className="h-4 w-4" /> Choose another video
                </button>
              </div>
            )
          ) : (
            <div className="grid min-h-72 place-items-center text-center">
              <div>
                <Sparkles className="mx-auto h-10 w-10 text-ink-300" />
                <p className="mt-3 font-bold">Results will show here</p>
                <p className="mt-1 text-sm text-ink-500">Upload a pet video and press Analyze video.</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
