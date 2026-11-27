import { useEffect, useRef, useState } from 'react'

/**
 * True once the element has been seen, and stays true. Used to start the
 * dashboard's counters only when their band is actually on screen, rather
 * than running (and finishing, unwatched) at page load.
 *
 * Where there is no IntersectionObserver at all — an older browser, or a test
 * environment — the answer is "yes, it's visible" from the first render, set
 * in the state initializer rather than from inside the effect so no extra
 * render pass is spent on it.
 */
export function useInView<T extends HTMLElement = HTMLDivElement>(threshold = 0.25) {
  const ref = useRef<T>(null)
  const [seen, setSeen] = useState(() => typeof IntersectionObserver === 'undefined')

  useEffect(() => {
    const el = ref.current
    if (!el || seen || typeof IntersectionObserver === 'undefined') return

    const observer = new IntersectionObserver(
      entries => {
        if (entries.some(e => e.isIntersecting)) setSeen(true)
      },
      { threshold },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [seen, threshold])

  return [ref, seen] as const
}
