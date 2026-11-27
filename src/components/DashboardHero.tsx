import { Link } from 'react-router-dom'
import { ArrowUpRight, Calculator, Contact, Sparkles } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useCountUp } from '@/hooks/useCountUp'
import { useDashboardAnalytics } from '@/hooks/useDashboardAnalytics'
import { useFeatures } from '@/hooks/useFeatures'
import { useInView } from '@/hooks/useInView'

const money = (n: number) =>
  `$${n.toLocaleString('en-US', { maximumFractionDigits: 0 })}`

function greeting(hour: number): string {
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

/**
 * The top of the dashboard: who is looking, what day it is, the three figures
 * that decide whether today is a good day, and the two things most likely to
 * be done next.
 *
 * The page had no head at all before this — it opened straight into a grid of
 * equally-weighted white cards, so nothing told you where to start. One dark
 * band fixes that: it is the only piece on the page with the workspace colour
 * behind it, which makes it read first.
 *
 * The figures count up when the band comes into view, which is also what
 * tells you they are live rather than a printed header.
 */
export function DashboardHero() {
  const { user } = useAuth()
  const { data } = useDashboardAnalytics()
  const { isEnabled } = useFeatures()
  const [ref, seen] = useInView<HTMLElement>(0.2)

  const now = new Date()
  const firstName = user?.name?.trim().split(/\s+/)[0] ?? 'there'

  const approvalRate =
    data && data.quotesApproved + data.quotesRejected + data.quotesPending > 0
      ? Math.round(
          (data.quotesApproved /
            (data.quotesApproved + data.quotesRejected + data.quotesPending + data.quotesDraft)) *
            100,
        )
      : 0

  const collected = useCountUp(data?.collected ?? 0, seen && !!data, 1500)
  const outstanding = useCountUp(data?.outstanding ?? 0, seen && !!data, 1700)
  const rate = useCountUp(approvalRate, seen && !!data, 1300)

  // Money figures only make sense where the payments module is on; elsewhere
  // the band falls back to counts that every workspace has.
  const stats = isEnabled('payments')
    ? [
        { label: 'Collected', value: data ? money(collected) : '—', tone: 'text-emerald-300' },
        { label: 'Outstanding', value: data ? money(outstanding) : '—', tone: 'text-gold-200' },
        { label: 'Approval rate', value: data ? `${Math.round(rate)}%` : '—', tone: 'text-white' },
      ]
    : [
        { label: 'Approved quotes', value: data ? String(data.quotesApproved) : '—', tone: 'text-emerald-300' },
        { label: 'Pending', value: data ? String(data.quotesPending) : '—', tone: 'text-gold-200' },
        { label: 'Approval rate', value: data ? `${Math.round(rate)}%` : '—', tone: 'text-white' },
      ]

  return (
    <section
      ref={ref}
      className="relative overflow-hidden rounded-panel px-6 py-7 text-white shadow-lifted sm:px-8"
      style={{
        background:
          'radial-gradient(620px 300px at 4% -20%, rgba(250,204,21,0.22), transparent 64%),'
          + ' radial-gradient(520px 320px at 100% 120%, rgba(167,139,250,0.3), transparent 62%),'
          + ' linear-gradient(135deg, color-mix(in srgb, var(--theme-primary) 92%, white) 0%,'
          + ' var(--theme-primary) 46%, color-mix(in srgb, var(--theme-primary) 70%, #0b0718) 100%)',
      }}
    >
      <div className="relative flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-200/80">
            <Sparkles className="h-3 w-3" />
            {now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
          </p>
          <h2 className="mt-2 text-[26px] font-semibold leading-tight tracking-tight sm:text-[32px]">
            {greeting(now.getHours())}, {firstName}
          </h2>
          <p className="mt-1.5 max-w-lg text-sm leading-6 text-white/60">
            Here is where the business stands today — the money, the funnel and the people worth a call.
          </p>

          <div className="mt-5 flex flex-wrap gap-2.5">
            <Link
              to="/quotes"
              className="inline-flex items-center gap-2 rounded-xl bg-gold-300 px-4 py-2.5 text-sm font-bold text-slate-950 shadow-[0_14px_30px_-14px_rgba(252,211,77,0.9)] transition hover:brightness-105 active:scale-[0.985]"
            >
              <Calculator className="h-4 w-4" />
              New quote
            </Link>
            <Link
              to="/clients"
              className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-sm font-semibold text-white ring-1 ring-inset ring-white/20 transition hover:bg-white/[0.18] active:scale-[0.985]"
            >
              <Contact className="h-4 w-4" />
              Clients
            </Link>
          </div>
        </div>

        {/* The three figures, carved into the band rather than stacked on it. */}
        <dl className="grid shrink-0 grid-cols-3 gap-2 sm:gap-3">
          {stats.map(stat => (
            <div
              key={stat.label}
              className="rounded-2xl bg-white/[0.07] px-4 py-3.5 ring-1 ring-inset ring-white/10 backdrop-blur-sm sm:px-5"
            >
              <dt className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/45">
                {stat.label}
              </dt>
              <dd className={`mt-1.5 text-xl font-semibold tabular-nums tracking-tight sm:text-2xl ${stat.tone}`}>
                {stat.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      {/* A quiet link out to the detail, bottom-right, for when a figure
          raises a question. */}
      <Link
        to="/quotes-list"
        className="group absolute right-5 top-5 hidden items-center gap-1 rounded-full bg-white/[0.08] px-3 py-1.5 text-[11px] font-semibold text-white/70 ring-1 ring-inset ring-white/15 transition hover:bg-white/15 hover:text-white lg:inline-flex"
      >
        All quotes
        <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
      </Link>
    </section>
  )
}
