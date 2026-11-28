import { DashboardAnalytics } from '@/components/DashboardAnalytics'
import { DashboardHero } from '@/components/DashboardHero'
import { MarketDashboardWidget } from '@/components/MarketDashboardWidget'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { AXIS, SERIES_RAMP, SERIES_RAMP_ALT, STATUS, tooltipLabelStyle, tooltipStyle } from '@/lib/chartTheme'
import { JEWELRY_TYPE_OPTIONS } from '@/hooks/useQuoteBuilder'
import { useInternalPreview } from '@/lib/internalPreview'
import { formatDate } from '@/lib/formatDate'
import { clientService } from '@/services/clientService'
import { quotesService, type UserQuoteStats } from '@/services/quotesService'
import { stockService } from '@/services/stockService'
import type { CategoryMargin, ColdClient, StaleQuote, UpcomingClientDate } from '@/types'
import { Cake, CalendarHeart, DollarSign, FileText, Heart, PieChart as PieChartIcon, Snowflake, Timer, TrendingUp, Users } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Link } from 'react-router-dom'

function jewelryTypeLabel(key: string): string {
  if (key === 'other') return 'Other'
  return JEWELRY_TYPE_OPTIONS.find(j => j.key === key)?.label ?? key
}

interface ChartDay { day: string; value: number; isToday: boolean }

interface DailyWidgetProps {
  label: string
  tooltipLabel: string
  icon: React.ReactNode
  iconBg: string
  fetcher: () => Promise<{ today: number; yesterday: number; perDay: Record<string, number> }>
  /** Single-hue ramp for the bars: every day in `base`, today in `accent`.
   *  One series, one hue — see src/lib/chartTheme.ts. */
  ramp?: { base: string; accent: string }
}

function DailyWidget({ label, tooltipLabel, icon, iconBg, fetcher, ramp = SERIES_RAMP }: DailyWidgetProps) {
  const [todayCount, setTodayCount] = useState(0)
  const [yesterdayCount, setYesterdayCount] = useState(0)
  const [chartData, setChartData] = useState<ChartDay[]>([])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    fetcher()
      .then(({ today, yesterday, perDay }) => {
        if (cancelled) return
        setError(null)
        setTodayCount(today)
        setYesterdayCount(yesterday)
        const localISO = (offset = 0) => {
          const d = new Date()
          d.setDate(d.getDate() + offset)
          return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
        }
        const todayKey = localISO(0)
        const yesterdayKey = localISO(-1)
        const entries = Object.entries(perDay).sort(([a], [b]) => a.localeCompare(b))
        const sorted = entries.map(([date, count]) => {
          const isToday = date === todayKey
          const d = new Date(date + 'T12:00:00')
          const dayLabel = isToday
            ? 'Today'
            : date === yesterdayKey
            ? 'Yesterday'
            : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
          return { day: dayLabel, value: Number(count), isToday }
        })
        setChartData(sorted)
      })
      .catch(err => {
        if (cancelled) return
        console.error(err)
        setError(String(err?.message ?? err))
      })
    return () => { cancelled = true }
  }, [fetcher])

  const diff = todayCount - yesterdayCount
  const allZero = chartData.length > 0 && chartData.every(c => c.value === 0)

  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">{label}</p>
            <p className="mt-3 text-5xl font-semibold tracking-tight text-slate-950">{todayCount}</p>
            <div className="mt-2 flex items-center gap-2">
              <span className={`flex items-center gap-1 text-sm font-medium ${diff >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                <TrendingUp className="h-3.5 w-3.5" />
                {diff >= 0 ? '+' : ''}{diff} vs yesterday
              </span>
              <span className="text-sm text-slate-400">({yesterdayCount} yesterday)</span>
            </div>
          </div>
          <div className={`rounded-2xl p-3 ${iconBg}`}>
            {icon}
          </div>
        </div>

        <div className="mt-6 h-28">
          {error ? (
            <div className="flex h-full items-center justify-center rounded-2xl bg-rose-50 px-4 text-center text-xs text-rose-700">
              Couldn't load data — {error}
            </div>
          ) : allZero ? (
            <div className="flex h-full items-center justify-center text-center text-xs text-slate-400">
              No activity in the last {chartData.length} days.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} barSize={22}>
                <XAxis
                  dataKey="day"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 10, fill: AXIS.tick }}
                />
                <Tooltip
                  cursor={false}
                  contentStyle={tooltipStyle}
                  labelStyle={tooltipLabelStyle}
                  formatter={((v: number) => [v, tooltipLabel]) as never}
                />
                <Bar dataKey="value" radius={[4, 4, 0, 0]} label={false}>
                  {chartData.map((d, i) => (
                    <Cell key={i} fill={d.isToday ? ramp.accent : ramp.base} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

// Module-level fetchers keep their reference stable across renders so the
// useEffect inside DailyWidget doesn't re-fire whenever the parent re-renders.
const fetchQuotesDaily = async () => {
  const [today, yesterday, perDay] = await Promise.all([
    quotesService.countToday(),
    quotesService.countYesterday(),
    quotesService.countPerDay(7),
  ])
  return { today, yesterday, perDay }
}

const fetchClientsDaily = async () => {
  const [today, yesterday, perDay] = await Promise.all([
    clientService.countToday(),
    clientService.countYesterday(),
    clientService.countPerDay(7),
  ])
  return { today, yesterday, perDay }
}

function QuotesWidget() {
  return (
    <DailyWidget
      label="Quotes today"
      tooltipLabel="Quotes"
      icon={<FileText className="h-5 w-5" />}
      iconBg="bg-violet-50 text-violet-600"
      fetcher={fetchQuotesDaily}
    />
  )
}

function ClientsWidget() {
  return (
    <DailyWidget
      label="New clients today"
      tooltipLabel="New clients"
      icon={<Users className="h-5 w-5" />}
      iconBg="bg-sky-50 text-sky-600"
      ramp={SERIES_RAMP_ALT}
      fetcher={fetchClientsDaily}
    />
  )
}

// Drawn from the shared STATUS palette, so a reader learns "amber = pending"
// once and it holds across every widget on the page.
const STATUS_COLORS = {
  approved: STATUS.approved,
  pending: STATUS.pending,
  rejected: STATUS.rejected,
  draft: STATUS.draft,
} as const

type StatusKey = keyof typeof STATUS_COLORS

const MONTH_LABELS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']

function RevenueWidget() {
  const [year] = useState(() => new Date().getFullYear())
  const [yearTotal, setYearTotal] = useState(0)
  const [monthly, setMonthly] = useState<Array<{ month: string; revenue: number; isCurrent: boolean }>>([])

  useEffect(() => {
    const currentMonth = new Date().getMonth() // 0-indexed
    Promise.all([
      quotesService.revenueYear(year),
      quotesService.revenuePerMonth(year),
    ])
      .then(([total, perMonth]) => {
        setYearTotal(total.total)
        const entries = Object.entries(perMonth).sort(([a], [b]) => a.localeCompare(b))
        setMonthly(entries.map(([key, revenue], idx) => ({
          month: MONTH_LABELS[idx] ?? key.slice(5),
          revenue: Number(revenue) || 0,
          isCurrent: idx === currentMonth,
        })))
      })
      .catch(console.error)
  }, [year])

  const bestMonth = monthly.reduce(
    (best, m) => (m.revenue > best.revenue ? m : best),
    { month: '', revenue: 0, isCurrent: false },
  )

  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">
              Approved revenue · {year}
            </p>
            <p className="mt-3 text-5xl font-semibold tracking-tight text-slate-950">
              ${yearTotal.toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </p>
            <p className="mt-2 text-sm text-slate-500">
              {bestMonth.revenue > 0
                ? <>Best month: <strong className="text-slate-900">{bestMonth.month}</strong> · ${bestMonth.revenue.toLocaleString('en-US', { minimumFractionDigits: 2 })}</>
                : 'No approved quotes yet this year.'}
            </p>
          </div>
          <div className="rounded-2xl bg-emerald-50 p-3 text-emerald-600">
            <DollarSign className="h-5 w-5" />
          </div>
        </div>

        <div className="mt-6 h-40">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthly} barSize={18}>
              <XAxis
                dataKey="month"
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 10, fill: AXIS.tick }}
              />
              <Tooltip
                cursor={false}
                contentStyle={tooltipStyle}
                labelStyle={tooltipLabelStyle}
                formatter={((v: number) => [`$${v.toLocaleString('en-US', { minimumFractionDigits: 2 })}`, 'Revenue']) as never}
              />
              <Bar dataKey="revenue" radius={[4, 4, 0, 0]}>
                {monthly.map((m, idx) => (
                  <Cell key={idx} fill={m.isCurrent ? SERIES_RAMP.accent : SERIES_RAMP.base} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  )
}

function ClientsMonthlyWidget() {
  const [year] = useState(() => new Date().getFullYear())
  const [yearTotal, setYearTotal] = useState(0)
  const [monthly, setMonthly] = useState<Array<{ month: string; clients: number; isCurrent: boolean }>>([])

  useEffect(() => {
    const currentMonth = new Date().getMonth()
    clientService.countPerMonth(year)
      .then(perMonth => {
        const entries = Object.entries(perMonth).sort(([a], [b]) => a.localeCompare(b))
        const data = entries.map(([key, count], idx) => ({
          month: MONTH_LABELS[idx] ?? key.slice(5),
          clients: Number(count) || 0,
          isCurrent: idx === currentMonth,
        }))
        setMonthly(data)
        setYearTotal(data.reduce((acc, m) => acc + m.clients, 0))
      })
      .catch(console.error)
  }, [year])

  const bestMonth = monthly.reduce(
    (best, m) => (m.clients > best.clients ? m : best),
    { month: '', clients: 0, isCurrent: false },
  )

  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">
              New clients · {year}
            </p>
            <p className="mt-3 text-5xl font-semibold tracking-tight text-slate-950">
              {yearTotal}
            </p>
            <p className="mt-2 text-sm text-slate-500">
              {bestMonth.clients > 0
                ? <>Best month: <strong className="text-slate-900">{bestMonth.month}</strong> · {bestMonth.clients} new client{bestMonth.clients === 1 ? '' : 's'}</>
                : 'No new clients yet this year.'}
            </p>
          </div>
          <div className="rounded-2xl bg-sky-50 p-3 text-sky-600">
            <Users className="h-5 w-5" />
          </div>
        </div>

        <div className="mt-6 h-40">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthly} barSize={18}>
              <XAxis
                dataKey="month"
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 10, fill: AXIS.tick }}
              />
              <Tooltip
                cursor={false}
                contentStyle={tooltipStyle}
                labelStyle={tooltipLabelStyle}
                formatter={((v: number) => [v, 'New clients']) as never}
              />
              <Bar dataKey="clients" radius={[4, 4, 0, 0]}>
                {monthly.map((m, idx) => (
                  <Cell key={idx} fill={m.isCurrent ? SERIES_RAMP_ALT.accent : SERIES_RAMP_ALT.base} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  )
}

function QuoteStatusWidget() {
  const [stats, setStats] = useState<UserQuoteStats[]>([])

  useEffect(() => {
    quotesService.statsPerUser().then(setStats).catch(console.error)
  }, [])

  const totals = stats.reduce(
    (acc, s) => {
      acc.approved += s.approved
      acc.pending  += s.pending
      acc.rejected += s.rejected
      acc.draft    += s.draft
      return acc
    },
    { approved: 0, pending: 0, rejected: 0, draft: 0 } as Record<StatusKey, number>,
  )
  const total = totals.approved + totals.pending + totals.rejected + totals.draft

  const data = (Object.keys(STATUS_COLORS) as StatusKey[])
    .map(key => ({ name: key.charAt(0).toUpperCase() + key.slice(1), key, value: totals[key] }))
    .filter(d => d.value > 0)

  const pct = (n: number) => (total > 0 ? Math.round((n / total) * 100) : 0)

  return (
    <Card>
      <CardHeader className="border-b border-slate-100">
        <CardTitle className="text-base font-semibold text-slate-900">Quote status breakdown</CardTitle>
        <p className="text-sm text-slate-500">Approved vs pending vs rejected vs draft — all-time.</p>
      </CardHeader>
      <CardContent className="p-6">
        {total === 0 ? (
          <p className="rounded-2xl border border-dashed border-slate-200 px-4 py-10 text-center text-sm text-slate-400">
            No quotes yet.
          </p>
        ) : (
          <div className="flex flex-col items-center gap-6 sm:flex-row">
            <div className="relative h-44 w-44 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={2}
                    stroke="none"
                  >
                    {data.map(d => (
                      <Cell key={d.key} fill={STATUS_COLORS[d.key]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={tooltipStyle}
                  labelStyle={tooltipLabelStyle}
                    formatter={((v: number, name: string) => [`${v} (${pct(v)}%)`, name]) as never}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-3xl font-semibold text-slate-900">{total}</span>
                <span className="text-xs text-slate-400">total</span>
              </div>
            </div>
            <div className="grid w-full flex-1 grid-cols-2 gap-3">
              {(Object.keys(STATUS_COLORS) as StatusKey[]).map(key => (
                <div key={key} className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: STATUS_COLORS[key] }} />
                    <span className="text-sm capitalize text-slate-600">{key}</span>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-slate-900 tabular-nums">{totals[key]}</p>
                    <p className="text-[10px] text-slate-400 tabular-nums">{pct(totals[key])}%</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

const MEDALS = ['🥇', '🥈', '🥉']

const RANK_BG = [
  'bg-gradient-to-r from-amber-50/70 to-transparent',
  'bg-gradient-to-r from-slate-50/80 to-transparent',
  'bg-gradient-to-r from-orange-50/60 to-transparent',
]

const AVATAR_COLORS = [
  'bg-amber-100 text-amber-700',
  'bg-slate-200 text-slate-700',
  'bg-orange-100 text-orange-700',
  'bg-violet-100 text-violet-700',
  'bg-sky-100 text-sky-700',
]

function initials(name: string) {
  return name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()
}

function TeamQuotesWidget() {
  const [stats, setStats] = useState<UserQuoteStats[]>([])

  useEffect(() => {
    quotesService.statsPerUser().then(setStats).catch(console.error)
  }, [])

  if (!stats.length) return null

  const sorted = [...stats].sort((a, b) => {
    const diff = b.approved - a.approved
    if (diff !== 0) return diff
    const totalA = a.approved + a.pending + a.rejected + a.draft
    const totalB = b.approved + b.pending + b.rejected + b.draft
    return totalB - totalA
  })

  const maxTotal = Math.max(...sorted.map(s => s.approved + s.pending + s.rejected + s.draft), 1)

  return (
    <Card>
      <CardHeader className="border-b border-slate-100">
        <div className="flex items-start justify-between">
          <div>
            <CardTitle className="text-base font-semibold text-slate-900">Team leaderboard</CardTitle>
            <p className="text-sm text-slate-500">Ranked by approved quotes — bars scaled to team max.</p>
          </div>
          <div className="flex items-center gap-3 text-xs text-slate-400">
            <span className="flex items-center gap-1"><span className="inline-block h-2 w-2 rounded-sm bg-emerald-500" />Approved</span>
            <span className="flex items-center gap-1"><span className="inline-block h-2 w-2 rounded-sm bg-amber-400" />Pending</span>
            <span className="flex items-center gap-1"><span className="inline-block h-2 w-2 rounded-sm bg-rose-500" />Rejected</span>
            <span className="flex items-center gap-1"><span className="inline-block h-2 w-2 rounded-sm bg-slate-300" />Draft</span>
          </div>
        </div>
      </CardHeader>

      <CardContent className="divide-y divide-slate-50/80 p-0">
        {sorted.map((s, i) => {
          const total    = s.approved + s.pending + s.rejected + s.draft
          const rate     = total > 0 ? Math.round((s.approved / total) * 100) : 0
          const barWidth = (n: number) => `${(n / maxTotal) * 100}%`
          const rateColor = rate >= 60
            ? 'bg-emerald-50 text-emerald-700'
            : rate >= 35
            ? 'bg-amber-50 text-amber-700'
            : 'bg-rose-50 text-rose-700'

          return (
            <div key={s.userName} className={`px-6 py-4 ${i < 3 ? RANK_BG[i] : ''}`}>
              <div className="flex items-center gap-4">

                {/* Rank */}
                <div className="w-7 shrink-0 text-center">
                  {i < 3
                    ? <span className="text-lg leading-none">{MEDALS[i]}</span>
                    : <span className="text-xs font-bold text-slate-300">#{i + 1}</span>
                  }
                </div>

                {/* Avatar */}
                <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ${AVATAR_COLORS[i % AVATAR_COLORS.length]}`}>
                  {initials(s.userName)}
                </div>

                {/* Bars + info */}
                <div className="min-w-0 flex-1">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-semibold text-slate-900">{s.userName}</span>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="tabular-nums text-xs text-slate-400">{total} quotes</span>
                      <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${rateColor}`}>
                        {rate}% approved
                      </span>
                    </div>
                  </div>

                  {/* Stacked bar — absolute scale (relative to team max) */}
                  <div className="flex h-3 w-full overflow-hidden rounded-full bg-slate-100">
                    {s.approved  > 0 && <div className="bg-emerald-500 transition-all" style={{ width: barWidth(s.approved)  }} />}
                    {s.pending   > 0 && <div className="bg-amber-400  transition-all" style={{ width: barWidth(s.pending)   }} />}
                    {s.rejected  > 0 && <div className="bg-rose-500   transition-all" style={{ width: barWidth(s.rejected)  }} />}
                    {s.draft     > 0 && <div className="bg-slate-300  transition-all" style={{ width: barWidth(s.draft)     }} />}
                  </div>

                  {/* Counts */}
                  <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-slate-400">
                    {s.approved  > 0 && <span className="text-emerald-600 font-medium">{s.approved} approved</span>}
                    {s.pending   > 0 && <span className="text-amber-600  font-medium">{s.pending} pending</span>}
                    {s.rejected  > 0 && <span className="text-rose-600   font-medium">{s.rejected} rejected</span>}
                    {s.draft     > 0 && <span>{s.draft} draft</span>}
                  </div>
                </div>
              </div>
            </div>
          )
        })}
      </CardContent>
    </Card>
  )
}

function daysLabel(n: number): string {
  if (n === 0) return 'Today'
  if (n === 1) return 'Tomorrow'
  return `In ${n} days`
}

function UpcomingDatesWidget() {
  const [dates, setDates] = useState<UpcomingClientDate[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    clientService.getUpcomingDates(30)
      .then(setDates)
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  return (
    <Card>
      <CardHeader className="border-b border-slate-100">
        <div className="flex items-center gap-2">
          <CalendarHeart className="h-4 w-4 text-rose-500" />
          <CardTitle className="text-base font-semibold text-slate-900">Upcoming dates</CardTitle>
        </div>
        <p className="text-sm text-slate-500">Birthdays & anniversaries in the next 30 days — a good reason to reach out.</p>
      </CardHeader>
      <CardContent className="p-0">
        {loading ? (
          <div className="space-y-2 px-6 py-5">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="sj-skeleton h-11 rounded-xl" />
            ))}
          </div>
        ) : dates.length === 0 ? (
          <div className="px-6 py-10 text-center text-sm text-slate-400">
            No birthdays or anniversaries on file for the next 30 days.
          </div>
        ) : (
          <div className="divide-y divide-slate-50">
            {dates.slice(0, 8).map((d, i) => (
              <Link
                key={`${d.clientId}-${d.type}-${i}`}
                to={`/clients/${d.clientId}`}
                className="flex items-center justify-between gap-3 px-6 py-3.5 transition hover:bg-slate-50/80"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${d.type === 'BIRTHDAY' ? 'bg-amber-100 text-amber-700' : 'bg-rose-100 text-rose-700'}`}>
                    {d.type === 'BIRTHDAY' ? <Cake className="h-4 w-4" /> : <Heart className="h-4 w-4" />}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">{d.clientName}</p>
                    <p className="text-xs text-slate-400">{d.type === 'BIRTHDAY' ? 'Birthday' : 'Anniversary'}</p>
                  </div>
                </div>
                <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${d.daysUntil <= 1 ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                  {daysLabel(d.daysUntil)}
                </span>
              </Link>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function ColdClientsWidget() {
  const [clients, setClients] = useState<ColdClient[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    clientService.getColdClients(90)
      .then(setClients)
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  return (
    <Card>
      <CardHeader className="border-b border-slate-100">
        <div className="flex items-center gap-2">
          <Snowflake className="h-4 w-4 text-sky-500" />
          <CardTitle className="text-base font-semibold text-slate-900">Cold clients</CardTitle>
        </div>
        <p className="text-sm text-slate-500">No new quote in 90+ days — worth a check-in before they go elsewhere.</p>
      </CardHeader>
      <CardContent className="p-0">
        {loading ? (
          <div className="space-y-2 px-6 py-5">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="sj-skeleton h-11 rounded-xl" />
            ))}
          </div>
        ) : clients.length === 0 ? (
          <div className="px-6 py-10 text-center text-sm text-slate-400">
            Every client with a quote history has ordered in the last 90 days.
          </div>
        ) : (
          <div className="divide-y divide-slate-50">
            {clients.slice(0, 8).map(c => (
              <Link
                key={c.clientId}
                to={`/clients/${c.clientId}`}
                className="flex items-center justify-between gap-3 px-6 py-3.5 transition hover:bg-slate-50/80"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-700">
                    <Snowflake className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">{c.clientName}</p>
                    <p className="text-xs text-slate-400">Last quote {formatDate(c.lastQuoteAt)}</p>
                  </div>
                </div>
                <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                  {c.daysSinceLastQuote}d silent
                </span>
              </Link>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function StaleQuotesWidget() {
  const [quotes, setQuotes] = useState<StaleQuote[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    quotesService.staleQuotes(14)
      .then(setQuotes)
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  return (
    <Card>
      <CardHeader className="border-b border-slate-100">
        <div className="flex items-center gap-2">
          <Timer className="h-4 w-4 text-amber-500" />
          <CardTitle className="text-base font-semibold text-slate-900">Stale quotes</CardTitle>
        </div>
        <p className="text-sm text-slate-500">Pending 14+ days without a decision — a nudge might close them.</p>
      </CardHeader>
      <CardContent className="p-0">
        {loading ? (
          <div className="space-y-2 px-6 py-5">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="sj-skeleton h-11 rounded-xl" />
            ))}
          </div>
        ) : quotes.length === 0 ? (
          <div className="px-6 py-10 text-center text-sm text-slate-400">
            No pending quote has been sitting 14+ days.
          </div>
        ) : (
          <div className="divide-y divide-slate-50">
            {quotes.slice(0, 8).map(q => (
              <Link
                key={q.id}
                to={`/quotes-list?quoteId=${q.id}`}
                className="flex items-center justify-between gap-3 px-6 py-3.5 transition hover:bg-slate-50/80"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                    <Timer className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">{q.title}</p>
                    <p className="truncate text-xs text-slate-400">
                      {q.clientName ?? 'No client'} · ${q.total.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </p>
                  </div>
                </div>
                <span className="shrink-0 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
                  {q.daysPending}d pending
                </span>
              </Link>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

const MARGIN_BAR_COLOR = SERIES_RAMP.mid

function MarginByCategoryWidget() {
  const [categories, setCategories] = useState<CategoryMargin[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    stockService.getMarginByCategory()
      .then(setCategories)
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  const data = categories.map(c => ({
    name: jewelryTypeLabel(c.jewelryType),
    margin: Math.round(c.avgMarginPct),
    count: c.count,
  }))
  // Recharts needs some vertical room per bar to stay legible — grow with
  // the category count instead of a fixed height that gets cramped.
  const chartHeight = Math.max(160, data.length * 44)

  return (
    <Card>
      <CardHeader className="border-b border-slate-100">
        <div className="flex items-center gap-2">
          <PieChartIcon className="h-4 w-4 text-violet-500" />
          <CardTitle className="text-base font-semibold text-slate-900">Margin by category</CardTitle>
        </div>
        <p className="text-sm text-slate-500">Average retail margin per jewelry type, across all non-archived stock.</p>
      </CardHeader>
      <CardContent className="p-6">
        {loading ? (
          <div className="space-y-2.5 py-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="sj-skeleton h-7 rounded-lg" />
            ))}
          </div>
        ) : data.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-slate-200 px-4 py-10 text-center text-sm text-slate-400">
            No stock pieces yet.
          </p>
        ) : (
          <div style={{ height: chartHeight }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} layout="vertical" margin={{ left: 8, right: 24 }}>
                <XAxis type="number" hide domain={[0, (max: number) => Math.max(100, max)]} />
                <YAxis type="category" dataKey="name" width={110} axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#475569' }} />
                <Tooltip
                  cursor={{ fill: AXIS.cursor }}
                  contentStyle={tooltipStyle}
                  labelStyle={tooltipLabelStyle}
                  formatter={((v: number, _name: string, item: { payload: { count: number } }) =>
                    [`${v}% margin · ${item.payload.count} piece${item.payload.count === 1 ? '' : 's'}`, '']) as never}
                />
                <Bar dataKey="margin" radius={[0, 4, 4, 0]} fill={MARGIN_BAR_COLOR} barSize={18} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export function Dashboard() {
  const internalPreview = useInternalPreview()
  return (
    <div className="space-y-7 pb-4">
      {/* Who's looking, what day it is, and the three figures that decide
          whether today is a good day. The page's only dark surface, so it
          reads first. */}
      <DashboardHero />

      {/* Business analytics — money, funnel, calls, clients, reviews. */}
      <DashboardAnalytics />

      <section className="space-y-4">
        <p className="sj-eyebrow">Today</p>
        <div className="sj-stagger grid gap-4 xl:grid-cols-2">
          <QuotesWidget />
          <ClientsWidget />
        </div>
      </section>

      <section className="space-y-4">
        <p className="sj-eyebrow">This year</p>
        <div className="sj-stagger grid gap-4 xl:grid-cols-2">
          <RevenueWidget />
          <ClientsMonthlyWidget />
        </div>
      </section>

      {internalPreview && (
        <section className="space-y-4">
          <p className="sj-eyebrow">Worth a call</p>
          <div className="sj-stagger grid gap-4 xl:grid-cols-3">
            <UpcomingDatesWidget />
            <ColdClientsWidget />
            <StaleQuotesWidget />
          </div>
          <MarginByCategoryWidget />
        </section>
      )}

      <section className="space-y-4">
        <p className="sj-eyebrow">The book</p>
        <div className="sj-stagger space-y-4">
          <QuoteStatusWidget />
          <MarketDashboardWidget />
          <TeamQuotesWidget />
        </div>
      </section>
    </div>
  )
}
