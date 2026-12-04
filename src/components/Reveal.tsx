import type { ReactNode } from 'react'
import { useInView } from '@/hooks/useInView'

/**
 * Fades its child up as it scrolls into view. Wrap a section, not a page —
 * the point is that each part of a long page arrives as the reader gets to
 * it, which is what makes a share link feel composed rather than dumped.
 *
 * `delay` staggers siblings. Keep it under ~250ms: past that the reader has
 * already looked at the gap and noticed the wait.
 */
export function Reveal({
  children,
  delay = 0,
  className = '',
}: {
  children: ReactNode
  delay?: number
  className?: string
}) {
  const [ref, inView] = useInView<HTMLDivElement>(0.12)

  return (
    <div
      ref={ref}
      className={`sj-reveal${inView ? ' is-in' : ''}${className ? ` ${className}` : ''}`}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
    >
      {children}
    </div>
  )
}
