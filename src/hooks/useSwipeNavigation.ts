import { useEffect, useRef, type RefObject } from 'react'

type SwipeDirection = 'next' | 'prev'

const IGNORE_SELECTOR = [
  'input',
  'textarea',
  'select',
  'form',
  'label',
  '[contenteditable="true"]',
  '[role="dialog"]',
  '[aria-modal="true"]',
  '[data-swipe-ignore]',
].join(',')

function insideHorizontalScroller(target: Element): boolean {
  let node: Element | null = target
  while (node && node !== document.body) {
    const style = window.getComputedStyle(node)
    const overflowX = style.overflowX
    if ((overflowX === 'auto' || overflowX === 'scroll') && node.scrollWidth > node.clientWidth + 4) return true
    node = node.parentElement
  }
  return false
}

interface Track {
  x: number
  y: number
  startedAt: number
  axis: 'x' | 'y' | null
  dx: number
  dy: number
}

/**
 * Adds an Instagram-style horizontal swipe gesture to an authenticated page area.
 * Vertical movement stays with native scrolling; form controls, dialogs and
 * horizontally scrollable carousels are ignored so their own drags still work.
 * Both touch events and touch pointer events are supported.
 */
export function useSwipeNavigation(
  ref: RefObject<HTMLElement>,
  onSwipe: (direction: SwipeDirection) => void,
  enabled = true,
) {
  const onSwipeRef = useRef(onSwipe)
  onSwipeRef.current = onSwipe

  useEffect(() => {
    const el = ref.current
    if (!el || !enabled) return
    let track: Track | null = null
    let touchMode = false
    let pointerTouchActive = false

    const begin = (target: EventTarget | null, x: number, y: number) => {
      if (!(target instanceof Element)) {
        track = null
        return
      }
      if (target.closest(IGNORE_SELECTOR) || insideHorizontalScroller(target)) {
        track = null
        return
      }
      track = { x, y, startedAt: Date.now(), axis: null, dx: 0, dy: 0 }
    }

    const moveTo = (x: number, y: number) => {
      if (!track) return
      const dx = x - track.x
      const dy = y - track.y
      if (!track.axis) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return
        if (Math.abs(dy) >= Math.abs(dx)) {
          track.axis = 'y'
          return
        }
        track.axis = 'x'
      }
      track.dx = dx
      track.dy = dy
    }

    const finish = () => {
      const finished = track
      track = null
      if (!finished || finished.axis !== 'x') return
      const elapsed = Date.now() - finished.startedAt
      const threshold = Math.min(90, Math.max(56, window.innerWidth * 0.18))
      const horizontal = Math.abs(finished.dx)
      if (elapsed > 900 || horizontal < threshold) return
      if (horizontal <= Math.abs(finished.dy) * 1.4) return
      onSwipeRef.current(finished.dx < 0 ? 'next' : 'prev')
    }

    const cancel = () => { track = null }

    const onTouchStart = (event: TouchEvent) => {
      // Touch events are the primary path: browsers may cancel the parallel
      // touch pointer stream as soon as a pan gesture is recognized, while
      // touchmove/touchend keep reporting the horizontal swipe.
      touchMode = true
      pointerTouchActive = false
      if (event.touches.length !== 1) {
        track = null
        return
      }
      const touch = event.touches[0]
      begin(event.target, touch.clientX, touch.clientY)
    }

    const onTouchMove = (event: TouchEvent) => {
      if (!touchMode) return
      if (!track || event.touches.length !== 1) {
        track = null
        return
      }
      const touch = event.touches[0]
      moveTo(touch.clientX, touch.clientY)
    }

    const onTouchEnd = () => {
      if (!touchMode) return
      touchMode = false
      finish()
    }

    const onTouchCancel = () => {
      if (!touchMode) return
      touchMode = false
      cancel()
    }

    const onPointerDown = (event: PointerEvent) => {
      // Touch events already own this gesture on browsers that dispatch them first.
      if (event.pointerType !== 'touch' || touchMode) return
      pointerTouchActive = true
      begin(event.target, event.clientX, event.clientY)
    }

    const onPointerMove = (event: PointerEvent) => {
      if (touchMode || !pointerTouchActive) return
      moveTo(event.clientX, event.clientY)
    }

    const onPointerUp = () => {
      if (touchMode || !pointerTouchActive) return
      pointerTouchActive = false
      finish()
    }

    const onPointerCancel = () => {
      if (touchMode || !pointerTouchActive) return
      pointerTouchActive = false
      cancel()
    }

    el.addEventListener('touchstart', onTouchStart, { passive: true })
    el.addEventListener('touchmove', onTouchMove, { passive: true })
    el.addEventListener('touchend', onTouchEnd, { passive: true })
    el.addEventListener('touchcancel', onTouchCancel, { passive: true })
    el.addEventListener('pointerdown', onPointerDown, { passive: true })
    el.addEventListener('pointermove', onPointerMove, { passive: true })
    el.addEventListener('pointerup', onPointerUp, { passive: true })
    el.addEventListener('pointercancel', onPointerCancel, { passive: true })
    return () => {
      el.removeEventListener('touchstart', onTouchStart)
      el.removeEventListener('touchmove', onTouchMove)
      el.removeEventListener('touchend', onTouchEnd)
      el.removeEventListener('touchcancel', onTouchCancel)
      el.removeEventListener('pointerdown', onPointerDown)
      el.removeEventListener('pointermove', onPointerMove)
      el.removeEventListener('pointerup', onPointerUp)
      el.removeEventListener('pointercancel', onPointerCancel)
    }
  }, [ref, enabled])
}
