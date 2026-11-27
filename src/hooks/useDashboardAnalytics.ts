import { useEffect, useState } from 'react'
import { dashboardService, type DashboardAnalytics } from '@/services/dashboardService'

/**
 * The dashboard's consolidated analytics, fetched once per page visit and
 * shared by everything that needs it.
 *
 * The greeting band and the analytics strip both read these numbers. Without
 * the cache below they would each call `/api/dashboard/analytics` on mount —
 * two identical round trips to a backend that can be cold-starting, for one
 * set of figures. The promise (not the result) is cached, so components that
 * mount in the same tick share the one in-flight request rather than racing.
 *
 * Cleared on unmount of the last consumer is deliberately NOT done: a
 * dashboard revisit within the same session showing figures a few minutes old
 * is better than a blank card while it refetches, and `refreshAnalytics()` is
 * there for when something has actually changed.
 */
let inFlight: Promise<DashboardAnalytics> | null = null

function load(): Promise<DashboardAnalytics> {
  if (!inFlight) {
    inFlight = dashboardService.getAnalytics().catch(err => {
      // Don't cache a failure — the next mount should be able to retry.
      inFlight = null
      throw err
    })
  }
  return inFlight
}

/** Drops the cache so the next consumer refetches. */
export function refreshAnalytics() {
  inFlight = null
}

export function useDashboardAnalytics(): {
  data: DashboardAnalytics | null
  error: string | null
} {
  const [data, setData] = useState<DashboardAnalytics | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    load()
      .then(d => { if (!cancelled) setData(d) })
      .catch(err => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load analytics')
      })
    return () => { cancelled = true }
  }, [])

  return { data, error }
}
