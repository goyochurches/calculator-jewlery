import type { SavedQuote } from '@/types'
import { Avatar } from '@/components/Avatar'
import { formatDateTime } from '@/lib/formatDate'
import { Check, CreditCard, Link2, ShieldCheck } from 'lucide-react'

/** How the approval happened, in words a jeweler would use. The wording is
 *  deliberately explicit about the two cases where nobody clicked Approve —
 *  an admin's own quote and a payment — because those look identical to a
 *  real approval if you only read the status badge. */
const VIA = {
  IN_APP:        { label: 'Approved in the app',        Icon: Check },
  APPROVAL_LINK: { label: 'Approved from the link',     Icon: Link2 },
  AUTO_ADMIN:    { label: 'Automatic · own quote',      Icon: ShieldCheck },
  PAYMENT:       { label: 'Automatic · payment landed', Icon: CreditCard },
} as const

type ApprovalFields = Pick<SavedQuote,
  'status' | 'approvedByName' | 'approvedByAvatar' | 'approvedByPhoto'
  | 'approvedAt' | 'approvedVia' | 'approvedByLabel'>

type Props = { quote: ApprovalFields }

const APPROVED_STATES = ['approved', 'processing', 'fully_paid']

/** Nothing recorded means nothing to show: quotes approved before this was
 *  tracked have no attribution, and inventing one would be worse than none. */
function hasApproval(q: ApprovalFields) {
  return APPROVED_STATES.includes(q.status) && (q.approvedAt != null || q.approvedByLabel != null)
}

/** The display name. `approvedByName` is only set when a signed-in user did
 *  it; the label is the reliable one, so it carries the display otherwise. */
function whoApproved(q: ApprovalFields) {
  return q.approvedByName ?? q.approvedByLabel ?? 'Unknown'
}

/**
 * The face beside the name. Only a real signed-in approver gets an avatar —
 * a link approval, a payment or a bulk label has no user behind it, and
 * initialising those strings would produce nonsense like "B2" from
 * "Bulk approval · …", so those keep the icon that says how it happened.
 */
function ApprovalFace({ quote, tone, size }: {
  quote: ApprovalFields
  tone: 'emerald' | 'slate'
  size?: string
}) {
  const Icon = (quote.approvedVia ? VIA[quote.approvedVia] : null)?.Icon ?? Check
  if (quote.approvedByName) {
    return (
      <Avatar
        name={quote.approvedByName}
        photo={quote.approvedByPhoto}
        avatar={quote.approvedByAvatar}
        tone={tone}
        {...(size ? { size } : {})}
      />
    )
  }
  return (
    <span className={`${size ?? 'h-7 w-7'} flex shrink-0 items-center justify-center rounded-full ${
      tone === 'emerald' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'
    }`}>
      <Icon className="h-3.5 w-3.5" aria-hidden />
    </span>
  )
}

/** Who approved a quote — the full card, under the Created by / Status pair. */
export function ApprovedByCard({ quote }: Props) {
  if (!hasApproval(quote)) return null

  const via = quote.approvedVia ? VIA[quote.approvedVia] : null
  const who = whoApproved(quote)
  const automatic = quote.approvedVia === 'AUTO_ADMIN' || quote.approvedVia === 'PAYMENT'

  return (
    <div className="rounded-2xl bg-emerald-50/70 px-4 py-3 ring-1 ring-emerald-100">
      <p className="text-[11px] font-semibold uppercase tracking-widest text-emerald-700/70">
        Approved by
      </p>
      <div className="mt-2 flex items-center gap-2">
        <ApprovalFace quote={quote} tone="emerald" />
        <p className="min-w-0 flex-1 truncate text-sm font-semibold text-slate-900" title={who}>
          {who}
        </p>
      </div>
      <p className="mt-1.5 text-xs text-slate-500">
        {via && (
          <span className={automatic ? 'font-medium text-amber-700' : undefined}>{via.label}</span>
        )}
        {via && quote.approvedAt && ' · '}
        {quote.approvedAt && formatDateTime(quote.approvedAt)}
      </p>
    </div>
  )
}

/**
 * The same attribution, compressed to one line for the Status card — so the
 * badge that says "Approved" also says by whom, without having to read
 * further down the panel.
 */
export function ApprovedByInline({ quote }: Props) {
  if (!hasApproval(quote)) return null
  const who = whoApproved(quote)
  return (
    <div className="mt-2 flex items-center gap-1.5" title={who}>
      <ApprovalFace quote={quote} tone="slate" size="h-6 w-6" />
      <p className="min-w-0 truncate text-xs text-slate-600">
        <span className="text-slate-400">by </span>
        <span className="font-semibold text-slate-800">{who}</span>
      </p>
    </div>
  )
}
