import * as React from "react"
import { cn } from "@/lib/utils"

/**
 * The workspace's surface. One definition, used by every page — a near-white
 * glass panel over the page's own gradient, with a hairline highlight along
 * the top edge so it reads as a raised sheet rather than a flat rectangle.
 *
 * Pages that pass their own `rounded-*`, `bg-*`, `border-*` or `shadow-*`
 * still win (tailwind-merge resolves in favour of the caller), so this is a
 * better default, not a lock.
 */
function Card({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "rounded-card border border-[var(--surface-border)] bg-[var(--surface)]",
        "text-slate-950 shadow-card backdrop-blur-[2px]",
        "[box-shadow:0_20px_55px_-24px_rgba(29,22,49,0.28),inset_0_1px_0_0_rgba(255,255,255,0.75)]",
        className
      )}
      {...props}
    />
  )
}

function CardHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("px-6 py-5", className)} {...props} />
}

function CardTitle({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("text-lg font-semibold leading-tight tracking-tight text-slate-900", className)}
      {...props}
    />
  )
}

function CardDescription({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("text-sm leading-5 text-slate-500", className)} {...props} />
}

function CardAction({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("", className)} {...props} />
}

function CardContent({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("px-6 pb-6", className)} {...props} />
}

function CardFooter({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("flex items-center px-6 pb-6", className)} {...props} />
}

export {
  Card,
  CardHeader,
  CardFooter,
  CardTitle,
  CardAction,
  CardDescription,
  CardContent,
}
