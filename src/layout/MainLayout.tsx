import { ChatWidget } from '@/components/ChatWidget'
import { NotificationPanel } from '@/components/NotificationPanel'
import { Toast } from '@/components/Toast'
import { useNotifications } from '@/hooks/useNotifications'
import { Bell, Menu, Sparkles } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Sidebar } from './Sidebar'

const pageCopy: Record<string, { title: string; subtitle: string }> = {
  '/': {
    title: 'Dashboard',
    subtitle: 'Reports and activity across your business at a glance.',
  },
  '/metals': {
    title: 'Metals overview',
    subtitle: 'Track pricing, momentum and market context across your desk.',
  },
  '/quotes': {
    title: 'Quote builder',
    subtitle: 'Estimate jewelry pricing from metal reference, design work and labor.',
  },
  '/quotes-wizard': {
    title: 'Quote wizard',
    subtitle: 'Step-by-step quote creation.',
  },
  '/gemstones': {
    title: 'Gemstone pricing',
    subtitle: 'Review stones, grades and reference prices for your jewelry quotes.',
  },
  '/charts': {
    title: 'Market charts',
    subtitle: 'Review trend direction with clean historical views.',
  },
  '/history': {
    title: 'Trading history',
    subtitle: 'Monitor recent entries, signals and day-over-day change.',
  },
  '/users': {
    title: 'Team access',
    subtitle: 'Manage operators, analysts and read-only members.',
  },
  '/configuration': {
    title: 'Workspace settings',
    subtitle: 'Keep API, refresh cadence and reporting preferences aligned.',
  },
  '/quotes-list': {
    title: 'All quotes',
    subtitle: 'Browse every saved quote, see who created it and review the full breakdown.',
  },
  '/stock': {
    title: 'Stock builder',
    subtitle: 'Price and catalog a piece the store already has in stock.',
  },
  '/stock-list': {
    title: 'Stock',
    subtitle: 'Browse every piece in stock, with quantity and status.',
  },
  '/messages': {
    title: 'Messages',
    subtitle: 'WhatsApp and SMS conversations with your clients — all in one inbox.',
  },
  '/master-tables': {
    title: 'Master tables',
    subtitle: 'Reference data for metals, gemstones and price history.',
  },
  '/clients': {
    title: 'Clients',
    subtitle: 'Manage your client list and view their quote history.',
  },
  '/reviews': {
    title: 'Reviews',
    subtitle: 'Customer feedback and ratings.',
  },
  '/payments': {
    title: 'Payments',
    subtitle: 'Track payment plans and installment status.',
  },
  '/profile': {
    title: 'My profile',
    subtitle: 'Update your name, photo and account settings.',
  },
}

const dynamicPageCopy: Array<{ pattern: RegExp; title: string; subtitle: string }> = [
  {
    pattern: /^\/quotes-list\/\d+$/,
    title: 'Quote detail',
    subtitle: 'Full breakdown, pricing, market comparison and client share link.',
  },
  {
    pattern: /^\/stock-list\/\d+$/,
    title: 'Stock detail',
    subtitle: 'Full breakdown, pricing and status for this piece.',
  },
  {
    pattern: /^\/clients\/\d+$/,
    title: 'Client detail',
    subtitle: 'Client profile, quote history and contact info.',
  },
]

function resolvePageCopy(pathname: string) {
  const exact = pageCopy[pathname]
  if (exact) return exact
  for (const { pattern, title, subtitle } of dynamicPageCopy) {
    if (pattern.test(pathname)) return { title, subtitle }
  }
  return pageCopy['/']
}

const SIDEBAR_COLLAPSED_KEY = 'sidebar-collapsed'

export function MainLayout() {
  const location = useLocation()
  const current = resolvePageCopy(location.pathname)
  const [panelOpen, setPanelOpen] = useState(false)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    return localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === 'true'
  })
  const navigate = useNavigate()
  const { notifications, unreadCount, markRead, markAllRead, lastPush, dismissLastPush } = useNotifications()

  useEffect(() => {
    localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(sidebarCollapsed))
  }, [sidebarCollapsed])

  // Close mobile nav on route change
  useEffect(() => {
    setMobileNavOpen(false)
  }, [location.pathname])

  // Lock body scroll while mobile nav is open
  useEffect(() => {
    if (mobileNavOpen) {
      const original = document.body.style.overflow
      document.body.style.overflow = 'hidden'
      return () => {
        document.body.style.overflow = original
      }
    }
  }, [mobileNavOpen])

  return (
    <div className="min-h-screen bg-transparent text-slate-900">
      <div className="flex min-h-screen">
        <Sidebar
          mobileOpen={mobileNavOpen}
          onMobileClose={() => setMobileNavOpen(false)}
          collapsed={sidebarCollapsed}
          onToggleCollapsed={() => setSidebarCollapsed((v) => !v)}
        />

        <div className="flex min-h-screen flex-1 flex-col min-w-0">
          {/* The bar floats over the page's gradient rather than sitting on
              a white strip: heavy blur, a translucent wash, and a hairline
              that fades out at both ends instead of a ruled border. */}
          <header className="sticky top-0 z-20 bg-white/60 backdrop-blur-xl backdrop-saturate-150">
            <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:gap-4 sm:px-6 sm:py-4 lg:px-8">
              <div className="flex min-w-0 items-center gap-3">
                <button
                  onClick={() => setMobileNavOpen(true)}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/70 bg-white/80 text-slate-600 shadow-soft transition hover:text-slate-900 lg:hidden"
                  aria-label="Open navigation menu"
                >
                  <Menu className="h-5 w-5" />
                </button>

                <div className="min-w-0">
                  <p className="hidden items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-600 sm:flex">
                    <Sparkles className="h-3 w-3" />
                    Admin workspace
                  </p>
                  <h1 className="truncate text-lg font-semibold tracking-tight text-slate-950 sm:mt-0.5 sm:text-[26px]">
                    {current.title}
                  </h1>
                  <p className="mt-0.5 hidden text-sm leading-5 text-slate-500 sm:block">
                    {current.subtitle}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2 sm:gap-3">
                <div className="relative">
                  <button
                    onClick={() => setPanelOpen(o => !o)}
                    aria-label={unreadCount > 0 ? `Notifications — ${unreadCount} unread` : 'Notifications'}
                    className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-white/70 bg-white/80 text-slate-500 shadow-soft transition hover:-translate-y-0.5 hover:text-slate-900 hover:shadow-card sm:h-11 sm:w-11"
                  >
                    <Bell className="h-[18px] w-[18px]" />
                    {unreadCount > 0 && (
                      <span className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white ring-2 ring-white">
                        {unreadCount > 9 ? '9+' : unreadCount}
                      </span>
                    )}
                  </button>

                  {panelOpen && (
                    <NotificationPanel
                      notifications={notifications}
                      onMarkRead={markRead}
                      onMarkAllRead={markAllRead}
                      onClose={() => setPanelOpen(false)}
                    />
                  )}
                </div>
              </div>
            </div>
            <div className="h-px bg-gradient-to-r from-transparent via-slate-900/10 to-transparent" />
          </header>

          <main className="flex-1">
            <div className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6 sm:py-6 lg:px-8 lg:py-8">
              <Outlet />
            </div>
          </main>
        </div>
      </div>

      {/* Real-time WebSocket push → transient bottom-right toast. Keyed by
          notification id so a rapid second push replaces the previous one. */}
      {lastPush && (
        <Toast
          key={lastPush.id}
          title="New notification"
          description={lastPush.message}
          variant={lastPush.type === 'DANGER' ? 'error' : 'success'}
          actionLabel={lastPush.link ? 'Open' : undefined}
          onAction={lastPush.link ? () => navigate(lastPush.link!) : undefined}
          onClose={dismissLastPush}
        />
      )}

      <ChatWidget />
    </div>
  )
}
