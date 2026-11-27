import * as React from "react"
import { Slot } from "radix-ui"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

/**
 * Status chips. The tinted variants (success / warning / danger / info) are
 * the ones a list of quotes or stock actually needs — they were being
 * hand-written as `bg-emerald-50 text-emerald-700` in page after page.
 * A chip is a quiet tint with readable ink, never a saturated block.
 */
const badgeVariants = cva(
  "inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold leading-none ring-1 ring-inset",
  {
    variants: {
      variant: {
        default: "bg-[var(--theme-primary)] text-white ring-transparent",
        brand: "bg-brand-100 text-brand-700 ring-brand-200/70",
        secondary: "bg-slate-100 text-slate-700 ring-slate-200/70",
        success: "bg-emerald-50 text-emerald-700 ring-emerald-200/70",
        warning: "bg-amber-50 text-amber-700 ring-amber-200/70",
        danger: "bg-rose-50 text-rose-700 ring-rose-200/70",
        info: "bg-sky-50 text-sky-700 ring-sky-200/70",
        gold: "bg-gold-100 text-gold-600 ring-gold-200/70",
        destructive: "bg-rose-100 text-rose-700 ring-rose-200/70",
        outline: "border border-slate-200 bg-white/80 text-slate-700 ring-transparent",
        ghost: "bg-transparent text-slate-700 ring-transparent",
        link: "bg-transparent p-0 text-slate-900 underline-offset-4 ring-transparent hover:underline",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function Badge({
  className,
  variant,
  asChild = false,
  ...props
}: React.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "span"

  return <Comp className={cn(badgeVariants({ variant }), className)} {...props} />
}

export { Badge, badgeVariants }
