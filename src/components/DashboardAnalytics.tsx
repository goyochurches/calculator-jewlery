import { Card, CardContent } from '@/components/ui/card'
import { useFeatures } from '@/hooks/useFeatures'
import { useDashboardAnalytics } from '@/hooks/useDashboardAnalytics'
import { STATUS } from '@/lib/chartTheme'
import { reviewsService, type GoogleReviews } from '@/services/reviewsService'
import {
  AlertTriangle, BanknoteIcon, Clock, MessageCircle, Phone, PhoneMissed,
  RotateCcw, Smartphone, Star, Wallet,
} from 'lucide-react'
import { useEffect, useState } from 'react'

const money = (n: number) =>
  `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

function duration(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600)
  const m = Math.floor((totalSeconds % 3600) / 60)
  if (h > 0) return `${h}h ${m}m`
  const s = totalSeconds % 60
  return m > 0 ? `${m}m ${s}s` : `${s}s`
}

/** Analyst-grade KPIs: money collected vs outstanding/overdue, the quote
 *  funnel, call activity, client channel split and Google rating. */
export function DashboardAnalytics() {
  const { isEnabled } = useFeatures()
  // Shared with the greeting band above — one request for both (see the hook).
  const { data: a, error } = useDashboardAnalytics()
  const [reviews, setReviews] = useState<GoogleReviews | null>(null)

  useEffect(() => {
    reviewsService.get().then(setReviews).catch(() => { /* reviews are optional */ })
  }, [])

  if (error) {
    return (
      <Card className="border-rose-200/80 bg-rose-50/70">
        <CardContent className="flex items-start gap-3 p-5 text-sm text-rose-700">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>Couldn't load analytics — {error}</span>
        </CardContent>
      </Card>
    )
  }
  if (!a) {
    return (
      <section className="space-y-4">
        <p className="sj-eyebrow">Business analytics</p>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="sj-skeleton h-[106px] rounded-card" />
          ))}
        </div>
        <div className="grid gap-3 lg:grid-cols-2">
          <div className="sj-skeleton h-[196px] rounded-card" />
          <div className="sj-skeleton h-[196px] rounded-card" />
        </div>
      </section>
    )
  }

  // Quote states use the shared STATUS palette here and in every other chart
  // on the page, so the colours mean one thing throughout.
  const funnel: { label: string; value: number; color: string }[] = [
    { label: 'Draft', value: a.quotesDraft, color: STATUS.draft },
    { label: 'Pending', value: a.quotesPending, color: STATUS.pending },
    { label: 'Approved', value: a.quotesApproved, color: STATUS.approved },
    { label: 'Fully paid', value: a.quotesFullyPaid, color: STATUS.fullyPaid },
    { label: 'Rejected', value: a.quotesRejected, color: STATUS.rejected },
  ]
  const funnelMax = Math.max(1, ...funnel.map(f => f.value))
  const answerRate = a.callsTotal > 0 ? Math.round((a.callsAnswered / a.callsTotal) * 100) : 0

  return (
    <section className="space-y-4">
      <p className="sj-eyebrow">Business analytics</p>

      {/* ── Money ── gated by the payments feature flag */}
      {isEnabled('payments') && (
        <div className="sj-stagger grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Kpi icon={<Wallet className="h-4 w-4" />} tone="emerald" label="Collected" value={money(a.collected)}
            hint={a.processing > 0 ? `${money(a.processing)} processing (ACH)` : undefined} />
          <Kpi icon={<BanknoteIcon className="h-4 w-4" />} tone="amber" label="Outstanding" value={money(a.outstanding)} />
          <Kpi icon={<AlertTriangle className="h-4 w-4" />} tone="rose" label="Overdue" value={money(a.overdue)}
            hint={`${a.overdueCount} installment${a.overdueCount === 1 ? '' : 's'} past due`} />
          <Kpi icon={<RotateCcw className="h-4 w-4" />} tone="violet" label="Refunded" value={money(a.refunded)} />
        </div>
      )}

      {/* ── Funnel + activity ── (call activity gated by the messages flag) */}
      <div className={`sj-stagger grid gap-3 ${isEnabled('messages') ? 'lg:grid-cols-2' : ''}`}>
        <Card>
          <CardContent className="space-y-3.5 p-5">
            <p className="sj-eyebrow">Quote funnel</p>
            <div className="space-y-2.5">
              {funnel.map(f => (
                <div key={f.label} className="group flex items-center gap-3">
                  <span className="w-20 shrink-0 text-xs font-medium text-slate-500">{f.label}</span>
                  {/* The track is the sunken surface, the fill the status
                      colour — each bar is directly labelled at both ends,
                      which is what lets the lighter hues be used at all. */}
                  <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-900/[0.06]">
                    <div
                      className="h-full rounded-full transition-[width] duration-700 ease-out"
                      style={{ width: `${(f.value / funnelMax) * 100}%`, backgroundColor: f.color }}
                    />
                  </div>
                  <span className="sj-figure w-8 shrink-0 text-right text-sm font-semibold text-slate-900">{f.value}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {isEnabled('messages') && (
          <Card>
            <CardContent className="space-y-4 p-5">
              <p className="sj-eyebrow">Call activity</p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <MiniStat icon={<Phone className="h-4 w-4 text-sky-600" />} label="Total" value={a.callsTotal} />
                <MiniStat icon={<Phone className="h-4 w-4 text-emerald-600" />} label="Answered" value={a.callsAnswered} sub={`${answerRate}%`} />
                <MiniStat icon={<PhoneMissed className="h-4 w-4 text-rose-600" />} label="Missed" value={a.callsMissed} />
              </div>
              <div className="sj-well flex items-center gap-2 px-3 py-2.5 text-xs text-slate-500">
                <Clock className="h-3.5 w-3.5 shrink-0" />
                Total talk time:{' '}
                <span className="sj-figure font-semibold text-slate-800">{duration(a.callDurationSeconds)}</span>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* ── Clients channel split · reviews · unread ── (per-flag) */}
      {(() => {
        const kpis: React.ReactNode[] = []
        if (isEnabled('messages')) {
          kpis.push(
            <Kpi key="wa" icon={<MessageCircle className="h-4 w-4" />} tone="emerald" label="Clients · WhatsApp" value={String(a.clientsWhatsapp)}
              hint={`${a.clientsTotal} total clients`} />,
            <Kpi key="sms" icon={<Smartphone className="h-4 w-4" />} tone="sky" label="Clients · SMS" value={String(a.clientsSms)} />,
            <Kpi key="unread" icon={<MessageCircle className="h-4 w-4" />} tone="rose" label="Unread messages" value={String(a.unreadMessages)} />,
          )
        }
        if (isEnabled('reviews')) {
          kpis.push(
            <Kpi
              key="rating"
              icon={<Star className="h-4 w-4" />}
              tone="amber"
              label="Google rating"
              value={reviews?.rating != null ? `${reviews.rating.toFixed(1)} ★` : '—'}
              hint={reviews?.total != null ? `${reviews.total} reviews` : (reviews && !reviews.configured ? 'Not configured' : undefined)}
            />,
          )
        }
        if (kpis.length === 0) return null
        return <div className="sj-stagger grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{kpis}</div>
      })()}
    </section>
  )
}

/** Icon tile tint + the hairline that runs down the card's left edge, so a
 *  row of KPIs can be told apart at a glance rather than only by reading. */
const TONES: Record<string, { tile: string; rail: string }> = {
  emerald: { tile: 'bg-emerald-50 text-emerald-600', rail: 'bg-emerald-400' },
  amber: { tile: 'bg-amber-50 text-amber-600', rail: 'bg-amber-400' },
  rose: { tile: 'bg-rose-50 text-rose-600', rail: 'bg-rose-400' },
  violet: { tile: 'bg-violet-50 text-violet-600', rail: 'bg-violet-400' },
  sky: { tile: 'bg-sky-50 text-sky-600', rail: 'bg-sky-400' },
}

function Kpi({ icon, tone, label, value, hint }: {
  icon: React.ReactNode
  tone: keyof typeof TONES | string
  label: string
  value: string
  hint?: string
}) {
  const t = TONES[tone] ?? TONES.sky
  return (
    <Card className="group relative overflow-hidden transition duration-200 hover:-translate-y-0.5 hover:shadow-lifted">
      <span className={`absolute inset-y-4 left-0 w-[3px] rounded-r-full ${t.rail} opacity-70`} />
      <CardContent className="p-5">
        <div className="flex items-center gap-2">
          <span className={`flex h-7 w-7 items-center justify-center rounded-lg ${t.tile}`}>{icon}</span>
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">{label}</p>
        </div>
        <p className="sj-figure mt-2.5 text-[26px] font-semibold leading-none text-slate-950">{value}</p>
        {hint && <p className="mt-1.5 text-xs text-slate-500">{hint}</p>}
      </CardContent>
    </Card>
  )
}

function MiniStat({ icon, label, value, sub }: {
  icon: React.ReactNode
  label: string
  value: number
  sub?: string
}) {
  return (
    <div className="sj-well px-3 py-3 text-center">
      <div className="mb-1 flex justify-center">{icon}</div>
      <p className="sj-figure text-xl font-semibold text-slate-900">{value}</p>
      <p className="mt-0.5 text-[10px] uppercase tracking-wider text-slate-400">{label}{sub ? ` · ${sub}` : ''}</p>
    </div>
  )
}
