/**
 * One palette for every chart in the workspace.
 *
 * Before this existed each widget reached for whatever Tailwind hue was
 * nearest — the quote funnel's "approved" was sky-500, the donut's was
 * emerald-500, and the daily bars were --theme-secondary, which is a pale
 * lavender that all but vanishes against a white card. Same data, three
 * different colours, and one of them invisible.
 *
 * The values below were validated, not chosen by eye: both sets pass the
 * lightness-band, chroma-floor, colour-vision-deficiency separation and
 * normal-vision checks against a light card surface. The two hues flagged
 * for contrast under 3:1 (amber, violet) are only ever used on marks that
 * carry a visible label beside them, which is the relief that allows them.
 *
 * Rules this file encodes:
 *   · A single-series chart uses ONE hue, light → dark (SERIES_RAMP) — the
 *     highlighted bar is a darker step of the same hue, never a new colour.
 *   · Quote states always use STATUS, everywhere they appear, so a reader
 *     learns the colours once.
 *   · Identity series use CATEGORICAL in order, never cycled.
 */

/** Quote lifecycle. Semantic — never reuse these for an unrelated series. */
export const STATUS = {
  draft: '#a78bfa',
  pending: '#f59e0b',
  approved: '#3b82f6',
  fullyPaid: '#0d9488',
  rejected: '#f43f5e',
} as const

/** Identity series, assigned in this order and never cycled. */
export const CATEGORICAL = ['#3b82f6', '#f59e0b', '#0d9488', '#a78bfa', '#f43f5e'] as const

/** Magnitude for a single series: the workspace's own plum, light → dark.
 *  Monotonic in lightness, which is the check that applies to a ramp. */
export const SERIES_RAMP = {
  /** Every bar that is not the one being pointed at. */
  base: '#bda9d0',
  /** Mid step, for a hovered or secondary mark. */
  mid: '#6f558e',
  /** The bar that matters — today, or the current month. */
  accent: '#3c2e60',
} as const

/** A second single-hue ramp, for a chart shown beside a plum one so the two
 *  are not mistaken for the same measure. */
export const SERIES_RAMP_ALT = {
  base: '#bae6fd',
  mid: '#38bdf8',
  accent: '#0369a1',
} as const

/** Grid, axis and tick ink — recessive by design: the data is the content,
 *  the scaffolding is not. */
export const AXIS = {
  tick: '#94a3b8',
  grid: 'rgba(15, 23, 42, 0.06)',
  cursor: 'rgba(60, 46, 96, 0.06)',
} as const

/** Recharts tooltip chrome, so every tooltip in the app is the same object. */
export const tooltipStyle = {
  borderRadius: 14,
  border: '1px solid rgba(255,255,255,0.8)',
  background: 'rgba(255,255,255,0.96)',
  backdropFilter: 'blur(8px)',
  boxShadow: '0 18px 45px -18px rgba(29,22,49,0.45)',
  fontSize: 12,
  padding: '8px 12px',
} as const

export const tooltipLabelStyle = {
  color: '#0f172a',
  fontWeight: 600,
  marginBottom: 2,
} as const
