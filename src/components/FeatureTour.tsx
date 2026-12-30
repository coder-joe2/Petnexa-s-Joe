import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, Sparkles } from 'lucide-react'
import type { SignupRole } from '../types'

interface TourStep {
  target: string
  title: string
  body: string
  /** Force the card above/below the target or in the middle of the screen. */
  placement?: 'auto' | 'center'
}

const PET_OWNER_STEPS: TourStep[] = [
  {
    target: 'tour-main',
    title: 'Your pet home',
    body: 'This is where your pets live. Open a pet to update its profile, or tap Add pet to create a new one.',
  },
  {
    target: 'tour-vaccination',
    title: 'Never miss a care date',
    body: 'Calendar keeps vaccines and reminders in one place. Pinned dates show up here with unviewed badges.',
  },
  {
    target: 'tour-emergency',
    title: 'Emergency QR, ready when needed',
    body: 'Build a collar tag with your pet’s medical notes and contact details. Anyone who scans it can reach you fast.',
  },
  {
    target: 'tour-community',
    title: 'Ask the community',
    body: 'Share stories, ask questions, browse newborn alerts and discover local pet products.',
  },
  {
    target: 'tour-profile',
    title: 'Your profile and settings',
    body: 'Manage your account, switch your workspace and control security settings from Profile.',
  },
]

const FARMER_STEPS: TourStep[] = [
  {
    target: 'tour-main',
    title: 'Your farm workspace',
    body: 'Keep every farm animal, breed and care record together. Add animals here and open one to edit its details.',
  },
  {
    target: 'tour-farm-addpet',
    title: 'Add farm animals quickly',
    body: 'Use the Add Farm Pet tab whenever a new animal joins your farm.',
  },
  {
    target: 'tour-calendar',
    title: 'Plan care with the farm calendar',
    body: 'Track vaccinations, deworming, hoof trimming and other care dates with reminders and unviewed badges.',
  },
  {
    target: 'tour-activity',
    title: 'Track daily farm activity',
    body: 'Record milk, egg and livestock income by day, then review totals and export records.',
  },
  {
    target: 'tour-community',
    title: 'Connect with other farmers',
    body: 'Share updates, ask questions and browse the community feed and store.',
  },
]

function stepsForRole(role: SignupRole): TourStep[] {
  return role === 'farmer' ? FARMER_STEPS : PET_OWNER_STEPS
}

function findVisibleTarget(selector: string): HTMLElement | null {
  const vw = window.innerWidth
  const vh = window.innerHeight
  const nodes = Array.from(document.querySelectorAll<HTMLElement>(selector)).filter((el) => {
    if (!el.isConnected) return false
    const rect = el.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) return false
    const style = window.getComputedStyle(el)
    return (
      style.display !== 'none' &&
      style.visibility !== 'hidden' &&
      Number(style.opacity) !== 0 &&
      el.getClientRects().length > 0
    )
  })
  if (nodes.length <= 1) return nodes[0] ?? null
  // Desktop and mobile navigation can both exist in the DOM; pick the one that is
  // actually visible in the viewport.
  const visibleArea = (el: HTMLElement) => {
    const rect = el.getBoundingClientRect()
    const width = Math.max(0, Math.min(rect.right, vw) - Math.max(rect.left, 0))
    const height = Math.max(0, Math.min(rect.bottom, vh) - Math.max(rect.top, 0))
    return width * height
  }
  return nodes.reduce((best, el) => (visibleArea(el) > visibleArea(best) ? el : best))
}

function scrollTargetIntoView(selector: string) {
  const target = findVisibleTarget(selector)
  if (!target) return
  // Sticky header and fixed bottom navigation are already pinned in the viewport.
  if (target.closest('header, nav[aria-label="Mobile bottom navigation"]')) return
  const root = document.documentElement
  const previous = root.style.scrollBehavior
  // Override the global smooth scrolling so the measurement below is immediate.
  root.style.scrollBehavior = 'auto'
  target.scrollIntoView({ block: 'center', inline: 'center', behavior: 'auto' })
  root.style.scrollBehavior = previous
}

interface Layout {
  spotlight: { top: number; left: number; width: number; height: number } | null
  card: { top: number; left: number; width: number }
}

function sameLayout(a: Layout, b: Layout) {
  const spotA = a.spotlight
  const spotB = b.spotlight
  const sameSpot =
    spotA === spotB ||
    (spotA !== null &&
      spotB !== null &&
      Math.abs(spotA.top - spotB.top) < 0.5 &&
      Math.abs(spotA.left - spotB.left) < 0.5 &&
      Math.abs(spotA.width - spotB.width) < 0.5 &&
      Math.abs(spotA.height - spotB.height) < 0.5)
  return (
    sameSpot &&
    Math.abs(a.card.top - b.card.top) < 0.5 &&
    Math.abs(a.card.left - b.card.left) < 0.5 &&
    Math.abs(a.card.width - b.card.width) < 0.5
  )
}

interface Props {
  role: SignupRole
  /** Persists onboarding completion. Resolve true when the tour can close. */
  onComplete: () => Promise<boolean> | boolean
}

export default function FeatureTour({ role, onComplete }: Props) {
  const steps = useMemo(() => stepsForRole(role), [role])
  const [index, setIndex] = useState(0)
  const [busy, setBusy] = useState(false)
  const [layout, setLayout] = useState<Layout>({ spotlight: null, card: { top: 24, left: 24, width: 360 } })
  const layoutRef = useRef(layout)
  const cardRef = useRef<HTMLDivElement>(null)
  const step = steps[index]
  const last = index === steps.length - 1

  const applyLayout = useCallback((next: Layout) => {
    if (sameLayout(layoutRef.current, next)) return
    layoutRef.current = next
    setLayout(next)
  }, [])

  const updateLayout = useCallback(() => {
    const vw = window.innerWidth
    const vh = window.innerHeight
    const margin = 16
    const width = Math.min(360, Math.max(0, vw - margin * 2))
    const target = findVisibleTarget(`[data-tour="${step.target}"]`)
    const cardHeight = cardRef.current?.offsetHeight ?? 210

    if (!target) {
      applyLayout({
        spotlight: null,
        card: { top: Math.max(margin, vh / 2 - cardHeight / 2), left: Math.max(margin, (vw - width) / 2), width },
      })
      return
    }

    const rect = target.getBoundingClientRect()
    const pad = 10
    const left = Math.max(0, rect.left - pad)
    const top = Math.max(0, rect.top - pad)
    const right = Math.min(vw, rect.right + pad)
    const bottom = Math.min(vh, rect.bottom + pad)
    const spotlight = {
      top,
      left,
      width: Math.max(0, right - left),
      height: Math.max(0, bottom - top),
    }

    const gap = 14
    let cardTop: number
    if (step.placement === 'center') {
      cardTop = vh / 2 - cardHeight / 2
    } else {
      const below = spotlight.top + spotlight.height + gap
      const above = spotlight.top - gap - cardHeight
      const spaceBelow = vh - margin - below
      const spaceAbove = above - margin
      if (spaceBelow >= cardHeight) cardTop = below
      else if (spaceAbove >= cardHeight) cardTop = above
      else if (spaceBelow >= spaceAbove) cardTop = below
      else cardTop = above
    }
    cardTop = Math.min(Math.max(margin, cardTop), Math.max(margin, vh - cardHeight - margin))
    const cardLeft = Math.min(
      Math.max(margin, spotlight.left + spotlight.width / 2 - width / 2),
      Math.max(margin, vw - width - margin),
    )

    applyLayout({ spotlight, card: { top: cardTop, left: cardLeft, width } })
  }, [applyLayout, step])

  // Scroll the current target into view before measuring, then keep the cutout
  // anchored while the page slides in, resizes or scrolls.
  useLayoutEffect(() => {
    const selector = `[data-tour="${step.target}"]`
    scrollTargetIntoView(selector)

    let frame = 0
    let settleFrame = 0
    let scheduled = 0
    const measure = () => updateLayout()
    measure()
    frame = requestAnimationFrame(measure)

    // Route changes animate <main> for ~280ms; keep measuring until the target
    // rect stops moving so the spotlight never lags behind the element.
    const startedAt = performance.now()
    let lastKey = ''
    let stableFrames = 0
    const settle = () => {
      measure()
      const target = findVisibleTarget(selector)
      const rect = target?.getBoundingClientRect()
      const key = rect
        ? `${rect.top.toFixed(1)}:${rect.left.toFixed(1)}:${rect.width.toFixed(1)}:${rect.height.toFixed(1)}:${window.scrollY}`
        : ''
      if (key === lastKey) stableFrames += 1
      else {
        stableFrames = 0
        lastKey = key
      }
      if (stableFrames < 4 && performance.now() - startedAt < 900) {
        settleFrame = requestAnimationFrame(settle)
      }
    }
    settleFrame = requestAnimationFrame(settle)

    const onViewportChange = () => {
      if (scheduled) cancelAnimationFrame(scheduled)
      scheduled = requestAnimationFrame(() => {
        scheduled = 0
        measure()
      })
    }
    window.addEventListener('resize', onViewportChange)
    window.addEventListener('scroll', onViewportChange, true)
    const viewport = window.visualViewport
    viewport?.addEventListener('resize', onViewportChange)
    viewport?.addEventListener('scroll', onViewportChange)

    let observer: ResizeObserver | undefined
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(onViewportChange)
      if (cardRef.current) observer.observe(cardRef.current)
      const target = findVisibleTarget(selector)
      if (target) observer.observe(target)
    }

    return () => {
      cancelAnimationFrame(frame)
      cancelAnimationFrame(settleFrame)
      if (scheduled) cancelAnimationFrame(scheduled)
      window.removeEventListener('resize', onViewportChange)
      window.removeEventListener('scroll', onViewportChange, true)
      viewport?.removeEventListener('resize', onViewportChange)
      viewport?.removeEventListener('scroll', onViewportChange)
      observer?.disconnect()
    }
  }, [step, updateLayout])

  const finish = async () => {
    if (busy) return
    setBusy(true)
    const done = await onComplete()
    if (!done) setBusy(false)
  }

  const next = () => {
    if (busy) return
    if (last) {
      void finish()
      return
    }
    setIndex((current) => Math.min(steps.length - 1, current + 1))
  }

  const back = () => {
    if (busy) return
    setIndex((current) => Math.max(0, current - 1))
  }

  return (
    <div className="fixed inset-0 z-[80]" role="dialog" aria-modal="true" aria-label="Feature tour">
      <div
        className={`absolute inset-0 cursor-default ${layout.spotlight ? '' : 'bg-ink-900/70'}`}
        aria-hidden="true"
      />
      {layout.spotlight && (
        <div
          aria-hidden="true"
          data-tour-spotlight
          className="pointer-events-none fixed rounded-2xl border-2 border-brand-500"
          style={{
            top: layout.spotlight.top,
            left: layout.spotlight.left,
            width: layout.spotlight.width,
            height: layout.spotlight.height,
            boxShadow: '0 0 0 9999px rgba(14, 42, 48, 0.72)',
          }}
        />
      )}
      <div
        ref={cardRef}
        data-tour-card
        className="fixed animate-fade-up rounded-3xl border border-ink-100 bg-white p-5 text-ink-900 shadow-2xl"
        style={{ top: layout.card.top, left: layout.card.left, width: layout.card.width }}
      >
        <div className="flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-brand-700">
            <Sparkles className="h-3.5 w-3.5" /> Tour
          </span>
          <span className="text-xs font-semibold text-ink-500" data-tour-progress>
            {index + 1} of {steps.length}
          </span>
        </div>

        <h2 className="mt-3 text-xl font-extrabold leading-tight">{step.title}</h2>
        <p className="mt-1.5 text-sm leading-relaxed text-ink-600">{step.body}</p>

        <div className="mt-4 flex items-center gap-1.5" aria-hidden="true">
          {steps.map((item, i) => (
            <span
              key={item.target + item.title}
              className={`h-1.5 flex-1 rounded-full transition ${
                i === index ? 'bg-brand-500' : i < index ? 'bg-brand-200' : 'bg-ink-100'
              }`}
            />
          ))}
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => void finish()}
            disabled={busy}
            className="btn-ghost px-3 py-2 text-xs"
          >
            Skip
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={back}
              disabled={index === 0 || busy}
              className="btn-ghost px-3 py-2 text-xs disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ArrowLeft className="h-4 w-4" /> Back
            </button>
            <button
              type="button"
              onClick={next}
              disabled={busy}
              className="btn-primary px-4 py-2 text-xs"
            >
              {busy ? 'Finishing…' : last ? 'Finish' : 'Next'}
              {!busy && (last ? <Check className="h-4 w-4" /> : <ArrowRight className="h-4 w-4" />)}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
