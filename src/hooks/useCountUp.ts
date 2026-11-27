import { useEffect, useRef, useState } from 'react'

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Ease-out cubic — fast off the mark, settling on the final figure, which
 *  is what makes a counted number feel like it is being tallied rather than
 *  scrolling at a constant rate. */
const easeOut = (t: number) => 1 - (1 - t) ** 3

/**
 * Counts from 0 up to `target` once `active` is true, on requestAnimationFrame
 * (never a setInterval, which drifts and keeps running in a background tab).
 * Returns the live value; the caller formats it.
 *
 * Re-runs when `target` changes, so a counter wired to live figures re-tallies
 * when they land.
 *
 * The "don't animate" cases (not started yet, reduced motion, zero duration)
 * are answered from the RETURN value rather than by setting state in the
 * effect — a synchronous setState in an effect body costs an extra render
 * pass, and here it would be one per counter on the page.
 */
export function useCountUp(target: number, active: boolean, durationMs = 1400) {
  const [reduced] = useState(prefersReducedMotion)
  const [value, setValue] = useState(0)
  const frameRef = useRef<number | null>(null)

  const animated = active && !reduced && durationMs > 0

  useEffect(() => {
    if (!animated) return

    const start = performance.now()
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs)
      setValue(target * easeOut(t))
      if (t < 1) frameRef.current = requestAnimationFrame(tick)
    }
    frameRef.current = requestAnimationFrame(tick)

    return () => {
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current)
    }
  }, [target, animated, durationMs])

  if (!active) return 0
  if (!animated) return target
  return value
}
