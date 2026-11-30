/**
 * Everyone's face, in one place.
 *
 * Three fallbacks, in this order: the uploaded photo, the short avatar string
 * the user picked in their profile, and initials computed from the name. The
 * last one matters — `avatar` is a 5-char column and is often empty, and a
 * bubble with nothing in it reads as a bug.
 *
 * Never point `photo` at a user's `avatar` field: it isn't a URL, and the
 * browser renders a broken image.
 */

export function initials(name: string) {
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

const TONES = {
  violet: { bubble: 'bg-violet-100 text-violet-700', ring: 'ring-slate-200' },
  emerald: { bubble: 'bg-emerald-100 text-emerald-700', ring: 'ring-emerald-200' },
  slate: { bubble: 'bg-slate-200 text-slate-700', ring: 'ring-slate-200' },
} as const

export function Avatar({
  name,
  photo,
  avatar,
  tone = 'violet',
  size = 'h-7 w-7',
}: {
  name: string
  /** The uploaded image URL — `user.photo`, never `user.avatar`. */
  photo?: string | null
  /** The short profile string, used when there's no photo. */
  avatar?: string | null
  tone?: keyof typeof TONES
  /** Tailwind height/width pair, so a row can shrink the bubble. */
  size?: string
}) {
  const t = TONES[tone] ?? TONES.violet
  if (photo) {
    return (
      <img
        src={photo}
        alt={name}
        className={`${size} shrink-0 rounded-full object-cover ring-1 ${t.ring}`}
      />
    )
  }
  return (
    <span
      title={name}
      className={`${size} inline-flex shrink-0 items-center justify-center rounded-full text-xs font-bold ${t.bubble}`}
    >
      {avatar?.trim() || initials(name)}
    </span>
  )
}
