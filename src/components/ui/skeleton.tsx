import * as React from 'react'
import { cn } from '@/lib/utils'

/**
 * Loading placeholder. A sheen travelling across the shape reads as "coming",
 * where a pulsing grey block reads as "broken" — and it keeps the page's
 * layout from jumping when the data lands.
 *
 * Defaults to a rounded bar; pass `rounded-*` to match whatever it stands in
 * for. `sj-skeleton` (see index.css) carries the animation, and switches
 * itself off under prefers-reduced-motion.
 */
export function Skeleton({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      className={cn('sj-skeleton rounded-full', className)}
      aria-hidden
      {...props}
    />
  )
}
