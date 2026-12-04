import { api } from '@/api/apiClient'

/**
 * The owner's figures. Money is in dollars.
 *
 * "Quoted" counts every quote written in the window, whatever its status —
 * how much work was priced. Approved revenue is a different question and
 * comes from /api/quotes/stats/revenue-per-month.
 */
export interface DashboardAnalytics {
  monthQuoted: number
  monthCount: number
  prevMonthQuoted: number
  prevMonthCount: number
  /** Signed change against last month, in percent. Null when last month
   *  was empty — a share of nothing says nothing. */
  monthChangePercent: number | null
  yearQuoted: number
  avgTicket: number
  maxTicket: number
  avgMarkup: number
  /** Quotes whose customer price was typed in by hand. */
  overrideCount: number
  quotesTotal: number
  /** How many times the computed total those hand-set prices came out at. */
  avgOverrideMultiple: number
  quotesDraft: number
  quotesPending: number
  quotesApproved: number
  quotesRejected: number
  clientsTotal: number
}

export const dashboardService = {
  getAnalytics(): Promise<DashboardAnalytics> {
    return api.get<DashboardAnalytics>('/api/dashboard/analytics')
  },
}
