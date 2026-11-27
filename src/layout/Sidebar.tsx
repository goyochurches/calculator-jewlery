import { cn } from '@/lib/utils'
import { useAuth } from '@/context/AuthContext'
import { useBrand } from '@/context/BrandContext'
import { canAccess, type NavKey } from '@/constants/permissions'
import { FEATURES, isFeatureKey } from '@/lib/featureFlags'
import { canSeePayments } from '@/lib/paymentsAccess'
import { useFeatures } from '@/hooks/useFeatures'
import { useInboxUnread } from '@/hooks/useInboxUnread'
import { useTourOnce } from '@/hooks/useTourOnce'
import type { TourStep } from '@/lib/tour'
import { useMemo } from 'react'
import {
  Calculator,
  ClipboardList,
  CircleDollarSign,
  Compass,
  Contact,
  CreditCard,
  Diamond,
  FileText,
  LayoutDashboard,
  LogOut,
  MessageCircle,
  Menu,
  Package,
  Settings,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
  X,
} from 'lucide-react'
import { NavLink, useNavigate } from 'react-router-dom'

const navItems: { to: string; label: string; icon: typeof LayoutDashboard; key: NavKey; hidden?: boolean }[] = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, key: 'dashboard' },
  { to: '/metals', label: 'Metals', icon: CircleDollarSign, key: 'metals' },
  { to: '/quotes', label: 'Quote Builder', icon: Calculator, key: 'quotes' },
  { to: '/quotes-wizard', label: 'Quote Wizard', icon: Sparkles, key: 'quotes-wizard' },
  { to: '/quotes-list', label: 'Quotes', icon: FileText, key: 'quotes-list' },
  { to: '/stock', label: 'Stock Builder', icon: Package, key: 'stock' },
  { to: '/stock-list', label: 'Stock', icon: Package, key: 'stock-list' },
  { to: '/messages', label: 'Messages', icon: MessageCircle, key: 'messages' },
  { to: '/clients', label: 'Clients', icon: Contact, key: 'clients' },
  { to: '/gemstones', label: 'Gemstones', icon: Diamond, key: 'gemstones' },
  { to: '/users', label: 'Users', icon: Users, key: 'users' },
  // Gated by the payments feature flag — drops out of the list entirely
  // when disabled so the link doesn't show even to admins.
  { to: '/payments', label: 'Payments', icon: CreditCard, key: 'payments', hidden: !FEATURES.payments },
  { to: '/reviews', label: 'Reviews', icon: Star, key: 'reviews' },
  { to: '/configuration', label: 'Configuration', icon: Settings, key: 'configuration' },
  { to: '/master-tables', label: 'Master Tables', icon: ClipboardList, key: 'master-tables' },
]

// One line per section, shown as the tour walks the sidebar top to bottom.
const navTourCopy: Partial<Record<NavKey, string>> = {
  dashboard: 'Reports and activity across your business at a glance.',
  metals: 'Live metal pricing and market context for your quotes.',
  quotes: 'The classic quote builder — full control over every field.',
  'quotes-wizard': 'The same pricing engine, guided one step at a time.',
  'quotes-list': 'Every saved quote, with status and full breakdown.',
  stock: 'Price and catalog pieces the store already has in stock.',
  'stock-list': 'Every stock piece, with quantity and status.',
  messages: 'WhatsApp and SMS conversations with your clients, in one inbox.',
  clients: 'Your client list and each client\'s quote history.',
  gemstones: 'Reference prices for diamonds and gemstones.',
  users: 'Manage who has access, and what role they have.',
  payments: 'Track payment plans and installment status.',
  reviews: 'Customer feedback and ratings.',
  configuration: 'Workspace settings — branding, API, preferences.',
  'master-tables': 'Reference data for metals, gemstones and price history.',
}

/** The panel itself: the workspace colour deepening towards the floor, with
 *  a warm glow behind the brand mark at the top. A flat fill made a 288px
 *  column of solid plum read as a wall; the gradient gives it a light
 *  source, and it still follows whatever --theme-primary is set to. */
const SIDEBAR_SURFACE = [
  'radial-gradient(420px 220px at 12% 0%, rgba(250, 204, 21, 0.12), transparent 70%)',
  'linear-gradient(180deg, color-mix(in srgb, var(--theme-primary) 94%, white) 0%,'
    + ' var(--theme-primary) 38%,'
    + ' color-mix(in srgb, var(--theme-primary) 74%, #0b0718) 100%)',
].join(', ')

const ROLE_LABELS: Record<string, string> = {
  ADMIN: 'Administrator',
  MANAGER: 'Store Manager',
  JEWELER: 'Jeweler',
  SALES: 'Sales',
  VIEWER: 'Viewer',
}

interface SidebarProps {
  mobileOpen?: boolean
  onMobileClose?: () => void
  collapsed?: boolean
  onToggleCollapsed?: () => void
}

function SidebarContent({
  onNavigate,
  collapsed = false,
  onToggleCollapsed,
  // The sidebar is rendered twice (desktop `aside` + mobile drawer) — only
  // one instance should carry tour target ids / auto-start the tour, or
  // `document.querySelector` would hit whichever copy comes first in the DOM.
  tourIds = false,
}: {
  onNavigate?: () => void
  collapsed?: boolean
  onToggleCollapsed?: () => void
  tourIds?: boolean
}) {
  const { user, logout } = useAuth()
  const { companyName, logo } = useBrand()
  const { isEnabled } = useFeatures()
  const navigate = useNavigate()
  const visibleNavItems = navItems.filter((item) => {
    if (item.hidden) return false
    // Runtime feature flag — keys outside the catalog (e.g. configuration)
    // are always allowed so the Configuration page can't be hidden. CAD
    // Design is in the catalog (defaultOn: false) so it starts hidden for
    // everyone until toggled on from Configuration, same as Quote PDF.
    if (isFeatureKey(item.key) && !isEnabled(item.key)) return false
    // Payments is gated on the specific shop-owner email, not on role.
    // Hide the sidebar entry for anyone else, even other ADMIN accounts.
    if (item.key === 'payments' && !canSeePayments(user)) return false
    return canAccess(user?.role, item.key)
  })
  const goToProfile = () => { onNavigate?.(); navigate('/profile') }

  // Built from the *visible* nav items so a role that can't see e.g. "Users"
  // never gets a step pointing at a hidden link.
  const navTourSteps = useMemo<TourStep[]>(() => [
    {
      element: '#tour-sidebar-brand',
      popover: {
        title: 'Welcome!',
        description: 'Quick tour of the workspace — where everything lives and what it\'s for.',
      },
    },
    ...visibleNavItems.map(({ key, label }) => ({
      element: `#tour-nav-${key}`,
      popover: {
        title: label,
        description: navTourCopy[key] ?? '',
      },
    })),
    {
      element: '#tour-sidebar-help',
      popover: {
        title: 'Replay anytime',
        description: 'Click here whenever you want to see this tour again.',
      },
    },
  ], [visibleNavItems])

  const { replay: replayNavTour } = useTourOnce('app-navigation', navTourSteps, { enabled: tourIds })

  return (
    <div className="flex min-h-full flex-col">
      <div
        id={tourIds ? 'tour-sidebar-brand' : undefined}
        className={cn(
          'relative py-6',
          collapsed ? 'px-3' : 'px-5'
        )}
      >
        {/* Hairline rather than a full border — a 1px white line at 8% reads
            as a fold in the panel instead of a drawn box. */}
        <div className="absolute inset-x-5 bottom-0 h-px bg-gradient-to-r from-transparent via-white/15 to-transparent" />

        <div
          className={cn(
            'flex gap-3',
            collapsed ? 'flex-col items-center' : 'items-center'
          )}
        >
          {logo ? (
            <img
              src={logo}
              alt="Company logo"
              className="h-11 w-11 shrink-0 rounded-2xl bg-white/10 object-contain p-1 ring-1 ring-white/15"
            />
          ) : (
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-gold-200 via-gold-400 to-gold-600 text-slate-950 shadow-[0_10px_26px_-10px_rgba(250,204,21,0.9)]">
              <ShieldCheck className="h-5 w-5" />
            </div>
          )}
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-semibold leading-tight tracking-tight text-white">
                {companyName}
              </p>
              <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.22em] text-gold-200/70">
                Jewelry workspace
              </p>
            </div>
          )}
        </div>

        {/* Panel controls sit UNDER the brand, not beside it — side by side
            they squeezed the company name into an ellipsis at 288px wide. */}
        <div className={cn('mt-4 flex gap-1.5', collapsed ? 'flex-col items-center' : '')}>
          {onToggleCollapsed && (
            <button
              onClick={onToggleCollapsed}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/[0.07] text-white/55 transition hover:bg-white/15 hover:text-white lg:flex"
            >
              <Menu className="h-4 w-4" />
            </button>
          )}
          {tourIds && (
            <button
              id="tour-sidebar-help"
              type="button"
              onClick={replayNavTour}
              aria-label="Replay workspace tour"
              title="Replay workspace tour"
              className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/[0.07] text-white/55 transition hover:bg-white/15 hover:text-white lg:flex"
            >
              <Compass className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      <div className={cn('py-5', collapsed ? 'px-2' : 'px-3')}>
        {!collapsed && (
          <p className="px-3 pb-3 text-[10px] font-semibold uppercase tracking-[0.24em] text-white/35">
            Navigation
          </p>
        )}
        <nav className={cn('flex flex-col gap-0.5')}>
          {visibleNavItems.map(({ to, label, icon: Icon, key }) => (
            <NavLink
              key={to}
              id={tourIds ? `tour-nav-${key}` : undefined}
              to={to}
              end={to === '/'}
              onClick={onNavigate}
              title={collapsed ? label : undefined}
              className={({ isActive }) =>
                cn(
                  'group relative flex items-center rounded-xl text-sm transition-all duration-200',
                  collapsed ? 'justify-center px-2 py-2' : 'gap-3 px-2.5 py-2',
                  isActive
                    // The active row is a soft white wash with a gold rail at
                    // its left edge, not a hard white slab — the slab
                    // out-shouted the page content next to it.
                    ? 'bg-white/[0.14] font-semibold text-white shadow-[inset_0_1px_0_0_rgba(255,255,255,0.12)]'
                    : 'text-white/55 hover:bg-white/[0.06] hover:text-white'
                )
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-gold-300 shadow-[0_0_12px_rgba(252,211,77,0.8)]" />
                  )}
                  <span
                    className={cn(
                      'relative flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition',
                      isActive
                        ? 'bg-gold-300/20 text-gold-200'
                        : 'bg-white/[0.06] text-white/60 group-hover:bg-white/10 group-hover:text-white'
                    )}
                  >
                    <Icon className="h-[17px] w-[17px]" />
                    {key === 'messages' && <InboxBadge collapsed={collapsed} />}
                  </span>
                  {!collapsed && <span className="truncate">{label}</span>}
                  {key === 'quotes-wizard' && !collapsed && (
                    <span className="ml-auto inline-flex items-center rounded-full bg-gold-300/90 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-slate-900">
                      Beta
                    </span>
                  )}
                  {key === 'messages' && !collapsed && <InboxBadgeInline />}
                </>
              )}
            </NavLink>
          ))}
        </nav>
      </div>

      <div className={cn('mt-auto space-y-2', collapsed ? 'p-2' : 'p-3')}>
        {user && !collapsed && (
          <button
            type="button"
            onClick={goToProfile}
            title="Edit your profile"
            className="block w-full rounded-2xl bg-white/[0.07] p-3 text-left ring-1 ring-inset ring-white/10 transition hover:bg-white/[0.12] hover:ring-white/20"
          >
            <div className="flex items-center gap-3">
              {user.photo ? (
                <img src={user.photo} alt={user.name}
                  className="h-9 w-9 shrink-0 rounded-xl object-cover ring-1 ring-white/20" />
              ) : (
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-white/25 to-white/5 text-xs font-bold text-white ring-1 ring-white/15">
                  {user.avatar}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold leading-tight text-white">{user.name}</p>
                <p className="mt-0.5 text-[11px] text-white/45">{ROLE_LABELS[user.role] ?? user.role}</p>
              </div>
            </div>
          </button>
        )}

        {user && collapsed && (
          <button
            type="button"
            onClick={goToProfile}
            title={`Edit profile — ${user.name} · ${ROLE_LABELS[user.role] ?? user.role}`}
            className="block mx-auto transition hover:opacity-80"
          >
            {user.photo ? (
              <img src={user.photo} alt={user.name}
                className="h-9 w-9 rounded-2xl object-cover ring-1 ring-white/20" />
            ) : (
              <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-white/10 text-xs font-bold text-white">
                {user.avatar}
              </div>
            )}
          </button>
        )}

        <button
          onClick={() => {
            onNavigate?.()
            logout()
          }}
          title={collapsed ? 'Sign out' : undefined}
          className={cn(
            'group flex w-full items-center rounded-xl text-sm text-white/45 transition hover:bg-rose-500/15 hover:text-rose-200',
            collapsed ? 'justify-center px-2 py-2' : 'gap-3 px-2.5 py-2'
          )}
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/[0.06] transition group-hover:bg-rose-500/20">
            <LogOut className="h-[17px] w-[17px]" />
          </span>
          {!collapsed && <span className="font-medium">Sign out</span>}
        </button>
      </div>
    </div>
  )
}

export function Sidebar({
  mobileOpen = false,
  onMobileClose,
  collapsed = false,
  onToggleCollapsed,
}: SidebarProps) {
  return (
    <>
      {/* Desktop sidebar */}
      <aside
        className={cn(
          'hidden shrink-0 border-r border-white/10 text-slate-100 transition-[width] duration-200 ease-out lg:block',
          collapsed ? 'w-20' : 'w-72'
        )}
        style={{ background: SIDEBAR_SURFACE }}
      >
        <div className="sticky top-0 min-h-screen">
          <SidebarContent collapsed={collapsed} onToggleCollapsed={onToggleCollapsed} tourIds />
        </div>
      </aside>

      {/* Mobile drawer + backdrop */}
      <div
        className={cn(
          'fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-sm transition-opacity lg:hidden',
          mobileOpen ? 'opacity-100' : 'pointer-events-none opacity-0'
        )}
        onClick={onMobileClose}
        aria-hidden="true"
      />
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] border-r border-white/10 text-slate-100 shadow-2xl transition-transform duration-300 ease-out lg:hidden',
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        )}
        style={{ background: SIDEBAR_SURFACE }}
        role="dialog"
        aria-modal="true"
        aria-label="Navigation menu"
      >
        <button
          onClick={onMobileClose}
          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white transition hover:bg-white/20"
          aria-label="Close menu"
        >
          <X className="h-4 w-4" />
        </button>
        <div className="h-full overflow-y-auto">
          <SidebarContent onNavigate={onMobileClose} />
        </div>
      </aside>
    </>
  )
}

/** Small dot on top of the icon when the sidebar is collapsed. */
function InboxBadge({ collapsed }: { collapsed: boolean }) {
  const { unread } = useInboxUnread()
  if (!collapsed || unread <= 0) return null
  return (
    <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white ring-2 ring-[var(--theme-primary)]">
      {unread > 99 ? '99+' : unread}
    </span>
  )
}

/** Numeric chip aligned at the end of the row when sidebar is expanded. */
function InboxBadgeInline() {
  const { unread } = useInboxUnread()
  if (unread <= 0) return null
  return (
    <span className="ml-auto inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1.5 text-[10px] font-bold text-white">
      {unread > 99 ? '99+' : unread}
    </span>
  )
}
