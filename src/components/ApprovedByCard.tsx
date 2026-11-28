import type { SavedQuote } from '@/types'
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

type Props = { quote: Pick<SavedQuote,
  'status' | 'approvedByName' | 'approvedByAvatar' | 'approvedAt' | 'approvedVia' | 'approvedByLabel'> }

/**
 * Who approved a quote. Renders nothing unless the quote is approved AND
 * something was actually recorded — quotes approved before this was tracked
 * have no attribution, and inventing one would be worse than showing none.
 */
export function ApprovedByCard({ quote }: Props) {
  const approvedStates = ['approved', 'processing', 'fully_paid']
  if (!approvedStates.includes(quote.status)) return null
  if (!quote.approvedAt && !quote.approvedByLabel) return null

  const via = quote.approvedVia ? VIA[quote.approvedVia] : null
  const Icon = via?.Icon ?? Check
  // approvedByName is only set when a signed-in user did it; the label is the
  // reliable one, so it carries the display when there's no name.
  const who = quote.approvedByName ?? quote.approvedByLabel ?? 'Unknown'
  const automatic = quote.approvedVia === 'AUTO_ADMIN' || quote.approvedVia === 'PAYMENT'

  return (
    <div className="rounded-2xl bg-emerald-50/70 px-4 py-3 ring-1 ring-emerald-100">
      <p className="text-[11px] font-semibold uppercase tracking-widest text-emerald-700/70">
        Approved by
      </p>
      <div className="mt-2 flex items-center gap-2">
        {quote.approvedByAvatar ? (
          <img
            src={quote.approvedByAvatar}
            alt=""
            className="h-7 w-7 shrink-0 rounded-full object-cover ring-1 ring-emerald-200"
          />
        ) : (
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            <Icon className="h-3.5 w-3.5" aria-hidden />
          </span>
        )}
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
