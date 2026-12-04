import { Card, CardContent } from '@/components/ui/card'
import { useFeatures } from '@/hooks/useFeatures'
import { useDashboardAnalytics } from '@/hooks/useDashboardAnalytics'
import { reviewsService, type GoogleReviews } from '@/services/reviewsService'
import {
  AlertTriangle, CalendarRange, Gem, Hand, Star, TrendingUp, Users,
} from 'lucide-react'
import { useEffect, useState } from 'react'

/** Whole dollars — for the headline figures, where the cents are noise. */
const dollars = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`

const MONTH_NOW = new Date().toLocaleDateString('en-US', { month: 'long' })
const MONTH_PREV = new Date(new Date().getFullYear(), new Date().getMonth() - 1, 1)
  .toLocaleDateString('en-US', { month: 'long' })


/** The owner's figures: how much was quoted this month against last, what a
 *  typical quote looks like, how often the price is set by hand, plus clients
 *  and the Google rating. */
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
        <div className="sj-skeleton h-[196px] rounded-card" />
      </section>
    )
  }

  return (
    <section className="space-y-4">
      <p className="sj-eyebrow">Business analytics</p>

      {/* ── Quoted value: this month against last ── */}
      <div className="sj-stagger grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi
          icon={<TrendingUp className="h-4 w-4" />}
          tone="emerald"
          label={`Quoted · ${MONTH_NOW}`}
          value={dollars(a.monthQuoted)}
          hint={`${a.monthCount} quote${a.monthCount === 1 ? '' : 's'} so far`}
          delta={a.monthChangePercent}
          deltaLabel={`vs ${MONTH_PREV}`}
        />
        <Kpi
          icon={<CalendarRange className="h-4 w-4" />}
          tone="sky"
          label={`Quoted · ${MONTH_PREV}`}
          value={dollars(a.prevMonthQuoted)}
          hint={`${a.prevMonthCount} quote${a.prevMonthCount === 1 ? '' : 's'} · ${dollars(a.yearQuoted)} this year`}
        />
        <Kpi
          icon={<Gem className="h-4 w-4" />}
          tone="violet"
          label="Average quote"
          value={dollars(a.avgTicket)}
          hint={`Biggest ever ${dollars(a.maxTicket)} · markup ${a.avgMarkup.toFixed(2)}x`}
        />
        <Kpi
          icon={<Hand className="h-4 w-4" />}
          tone="amber"
          label="Price set by hand"
          value={a.quotesTotal > 0 ? `${Math.round((a.overrideCount / a.quotesTotal) * 100)}%` : '—'}
          hint={a.overrideCount > 0
            ? `${a.overrideCount} of ${a.quotesTotal} quotes, at ${a.avgOverrideMultiple.toFixed(2)}x the calculated total`
            : 'Every price came from the calculator'}
        />
      </div>

      {/* ── Clients · reviews ── (per-flag) */}
      {(() => {
        const kpis: React.ReactNode[] = []
        kpis.push(
          <Kpi key="clients" icon={<Users className="h-4 w-4" />} tone="sky" label="Clients" value={String(a.clientsTotal)} />,
        )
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

function Kpi({ icon, tone, label, value, hint, delta, deltaLabel }: {
  icon: React.ReactNode
  tone: keyof typeof TONES | string
  label: string
  value: string
  hint?: string
  /** Signed percent change. Null when there is nothing to compare against,
   *  which is why it reads "no comparison" rather than 0%. */
  delta?: number | null
  deltaLabel?: string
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
        <div className="mt-2.5 flex items-baseline gap-2">
          <p className="sj-figure text-[26px] font-semibold leading-none text-slate-950">{value}</p>
          {delta !== undefined && (
            delta === null
              ? <span className="text-xs text-slate-400">no comparison</span>
              : <span className={`text-xs font-semibold ${delta >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                  {delta >= 0 ? '+' : ''}{Math.round(delta)}% {deltaLabel}
                </span>
          )}
        </div>
        {hint && <p className="mt-1.5 text-xs text-slate-500">{hint}</p>}
      </CardContent>
    </Card>
  )
}

