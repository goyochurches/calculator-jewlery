import * as React from "react"
import { Slot } from "radix-ui"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

/**
 * The default button is the WORKSPACE's colour (--theme-primary), not black —
 * so the primary action on every page belongs to the brand, and follows it
 * when the theme colour is changed in Configuration.
 *
 * Every variant shares the same three behaviours: a visible focus ring, a
 * small press (active:scale), and a shadow that grows on hover for the solid
 * ones only — an outline button that lifts looks like it is coming loose.
 */
const buttonVariants = cva(
  [
    "inline-flex items-center justify-center gap-2 rounded-xl text-sm font-semibold",
    "transition-all duration-200 will-change-transform",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--theme-primary)]/45 focus-visible:ring-offset-2 focus-visible:ring-offset-white",
    "active:scale-[0.985]",
    "disabled:pointer-events-none disabled:opacity-50",
    "[&_svg]:shrink-0",
  ].join(" "),
  {
    variants: {
      variant: {
        default:
          "bg-[var(--theme-primary)] text-white shadow-[0_12px_28px_-14px_rgba(60,46,96,0.9)] hover:brightness-110 hover:shadow-[0_18px_34px_-14px_rgba(60,46,96,0.95)]",
        gold:
          "bg-gold-400 text-slate-950 shadow-[0_12px_28px_-14px_rgba(250,204,21,0.9)] hover:brightness-105",
        outline:
          "border border-slate-200 bg-white/80 text-slate-900 backdrop-blur-sm hover:border-brand-200 hover:bg-white",
        secondary:
          "bg-brand-100 text-brand-700 hover:bg-brand-200/80",
        ghost: "text-slate-600 hover:bg-slate-900/5 hover:text-slate-900",
        destructive:
          "bg-rose-600 text-white shadow-[0_12px_28px_-14px_rgba(225,29,72,0.9)] hover:bg-rose-500",
        link: "text-[var(--theme-primary)] underline-offset-4 hover:underline",
      },
      size: {
        default: "h-10 px-4 py-2",
        xs: "h-7 px-2.5 text-xs",
        sm: "h-8 px-3 text-xs",
        lg: "h-11 px-5",
        icon: "h-10 w-10",
        "icon-xs": "h-7 w-7",
        "icon-sm": "h-8 w-8",
        "icon-lg": "h-11 w-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  )
}

export { Button, buttonVariants }
