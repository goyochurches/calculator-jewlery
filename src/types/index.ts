export interface MetalPrice {
  symbol: string
  name: string
  price: number
  change: number
  changePercent: number
  high: number
  low: number
  open: number
}

export interface HistorialEntry {
  id: string
  date: string
  metal: 'gold' | 'silver'
  price: number
  change: number
  changePercent: number
  signal: 'buy' | 'sell' | 'hold'
}

export interface ChartDataPoint {
  label: string
  gold: number
  silver: number
}

export interface Usuario {
  id: string
  name: string
  email: string
  role: 'admin' | 'manager' | 'jeweler' | 'sales' | 'viewer'
  status: 'active' | 'inactive'
  avatar: string
  /** Free-form biography shown internally and on the public quote link. */
  bio?: string | null
  /** Base64 / URL of the user's profile photo (separate from the
   *  emoji-style `avatar` initial). */
  photo?: string | null
  /** Full international format without "whatsapp:" prefix (e.g. "+34612345678").
   *  Used by backend to send WhatsApp on quote approval. Internal only. */
  phone?: string | null
  /** Full history of invite/reset-password sends for this user, newest
   *  first. Empty if one was never sent (e.g. seeded accounts). */
  inviteHistory: InviteStatus[]
}

export interface InviteStatus {
  createdAt: string
  /** Name of the admin who triggered this send. Null for historic rows
   *  created before this was tracked. */
  requestedByName: string | null
  emailSentAt: string | null
  emailSendFailed: boolean
  /** Why the send/delivery failed — bounce message, spam complaint, or the
   *  error Resend's API returned. Null unless emailSendFailed is true. */
  emailFailureReason: string | null
  /** Best-effort — many mail clients block remote images, so a null here
   *  doesn't necessarily mean the email went unread. */
  emailOpenedAt: string | null
  linkOpenedAt: string | null
  completedAt: string | null
  expired: boolean
}

export interface AppConfig {
  apiUrl: string
  refreshInterval: number
  currency: string
}

export type QuoteComplexity = 'low' | 'medium' | 'high'

export type JewelryMetalOption =
  | 'gold-14k-white'
  | 'gold-14k-yellow'
  | 'gold-14k-rose'
  | 'gold-18k-white'
  | 'gold-18k-yellow'
  | 'gold-18k-rose'
  | 'platinum'
  // legacy values kept so historical quotes still load
  | 'gold-14k'
  | 'gold-18k'
  | 'silver'

export type QuoteStatus = 'draft' | 'pending' | 'approved' | 'processing' | 'rejected' | 'fully_paid'

export type StoneRole = 'MAIN' | 'SIDE' | 'MELEE'

export interface QuoteStone {
  id?: number | null
  role: StoneRole
  stoneType: 'natural' | 'lab-grown'
  /** "DIAMOND" or "GEMSTONE". Only meaningful on MAIN stones — SIDE/MELEE
   *  are always diamond. Defaults to DIAMOND when absent (historical rows). */
  stoneCategory?: 'DIAMOND' | 'GEMSTONE' | null
  /** Pointer + denormalized name into the gemstone catalog, only set when
   *  stoneCategory = GEMSTONE (e.g. a MAIN ruby or tourmaline). */
  gemstoneId?: number | null
  gemstoneName?: string | null
  sizeKey: string
  carats: number
  setterType: string
  /** Overrides the setter_config fee for this stone. Null = use the fee
   *  looked up from setterType. */
  setterFeeOverride?: number | null
  labReport?: string | null
  sortOrder?: number | null
  shape?: string | null
  color?: string | null
  /** GIA cut grade (Excellent … Poor). Entered on the MAIN stone. */
  cut?: string | null
  /** GIA clarity grade (FL … I3). Entered on the MAIN stone. */
  clarity?: string | null
  manualPrice?: number | null
  comments?: string | null
  /** Per-stone markup override. When non-null this stone's (cost + setting
   *  labor) gets marked up by this multiplier instead of the quote-level
   *  markup. Only surfaced on MAIN stones in the UI today. */
  markupMultiplier?: number | null
  /** Pre-computed cost + setting labor in dollars at save time. Stored so the
   *  backend can apply `markupMultiplier` without doing repo lookups. */
  contribution?: number | null
}

export interface QuoteCustomerStone {
  id?: number | null
  gemstoneId?: number | null
  gemstoneName?: string | null
  setterType: string
  /** Overrides the setter_config fee for this stone. Null = use the fee
   *  looked up from setterType. */
  setterFeeOverride?: number | null
  sizeText?: string | null
  quantity: number
  photo?: string | null
  sortOrder?: number | null
  comments?: string | null
}

/** A real gemstone picked from the EMKAY Gemstones Catalog while building
 *  the quote (the shop buys this stone from EMKAY) — distinct from
 *  QuoteCustomerStone, where the client brings their own stone. Denormalized
 *  snapshot of the EMKAY product at the time it was added. */
export interface QuoteEmkayStone {
  id?: number | null
  emkayProductId?: string | null
  model?: string | null
  name: string
  imageUrl?: string | null
  certImageUrl?: string | null
  priceUsd: number
  caratWeight?: number | null
  shape?: string | null
  sizeText?: string | null
  treatment?: string | null
  stoneType?: string | null
  countryOfOrigin?: string | null
  href?: string | null
  /** type_key from setter_config — EMKAY stones still need to be physically
   *  set by the jeweler, same as customer stones. */
  setterType?: string | null
  /** Overrides the setter_config fee for this stone when the jeweler wants
   *  to charge something other than the catalog rate. Null = use the fee
   *  looked up from setterType. */
  setterFeeOverride?: number | null
  quantity: number
  sortOrder?: number | null
  comments?: string | null
}

/** Internal-only photo attachment on a quote — conversation screenshots,
 *  Pinterest references, etc. Never shown on the public link. */
export interface QuoteAttachment {
  id?: number | null
  photo: string
  caption?: string | null
  sortOrder?: number | null
  /** ISO timestamp set by the backend when the attachment is persisted. */
  createdAt?: string | null
}

export interface QuoteMetal {
  id?: number | null
  metalKey: JewelryMetalOption
  weightGrams: number
  position: number
}

export interface SavedQuote {
  id: string
  title: string
  clientName: string
  createdBy: string
  /** Extended creator info — surfaced in the detail panel and on the public
   *  link so customers know who is quoting them. */
  createdByEmail?: string | null
  createdByAvatar?: string | null
  createdByBio?: string | null
  createdByPhoto?: string | null
  createdAt: string
  /** Which screen built it: the classic builder or the step-by-step wizard.
   *  Null on quotes created before this was tracked. */
  createdVia?: 'BUILDER' | 'WIZARD' | null
  status: QuoteStatus
  /** Who approved it, and how. All null until the quote is approved.
   *  `approvedByName` is null on the paths with no signed-in approver (the
   *  emailed link, a Stripe payment) — `approvedByLabel` is always filled in
   *  once approved, so render that and treat the name as an enrichment. */
  approvedByName?: string | null
  approvedByAvatar?: string | null
  approvedAt?: string | null
  approvedVia?: 'IN_APP' | 'APPROVAL_LINK' | 'AUTO_ADMIN' | 'PAYMENT' | null
  approvedByLabel?: string | null
  metal: JewelryMetalOption
  metalRows?: QuoteMetal[] | null
  ringLabor: string
  cadDesign: string
  diamondAmount: number
  diamondCarats?: number | null
  diamondType: 'natural' | 'lab-grown' | 'grunberger'
  diamondSize: string
  stones?: QuoteStone[]
  customerStones?: QuoteCustomerStone[]
  emkayStones?: QuoteEmkayStone[]
  attachments?: QuoteAttachment[]
  weightGrams: number
  ringWidth: number
  fingerSize: number
  laborHours: number
  hourlyRate: number
  extraCosts: number
  total: number
  /** Retail markup applied on top of `total` (cost) when showing the customer
   *  price. Per-quote so each job can override the default 2.5x. */
  markupMultiplier?: number | null
  /** Optional one-off customer discount as a percentage applied on top of the
   *  markup. 0 (or null) = no discount. Quotes above 15% are saved as
   *  PENDING (manager approval); ≤ 15% are auto-approved. */
  discountPercent?: number | null
  /** Manual override for the customer-facing total in dollars. When non-null
   *  the markup/discount/tax pipeline is bypassed — this IS the total. */
  customerPriceOverride?: number | null
  /** Required reason explaining the override. Stored for audit; never shown
   *  to the client on the public share link. */
  customerPriceOverrideReason?: string | null
  /** Free-form internal notes for the jeweler — surfaced only on the
   *  authenticated detail view, NEVER on the public share link. */
  internalNotes?: string | null
  /** Optional customer-facing description / notes — rendered on the public
   *  share link as a short personal message from the jeweler. */
  customerNotes?: string | null
  /** Auto-generated prose description of the piece (metal, stones,
   *  engraving, sizing — never price), built by useQuoteBuilder from the
   *  saved payload and sent at creation time. Rendered as the "About this
   *  piece" paragraph on the public share link. */
  pieceDescription?: string | null
  photo?: string | null
  engraving?: boolean | null
  /** Per-quote hand-engraving surcharge chosen via the builder slider (USD).
   *  Null on legacy quotes — pricing falls back to the flat $150 when
   *  `engraving` is true. 0 = no engraving. */
  engravingFee?: number | null
  setterType?: string | null
  jewelryType?: string | null
  /** When true, adds 7.75% sales tax on top of the customer price. The
   *  PDF and share link show the tax as a separate line. Default false. */
  applyTaxes?: boolean | null
  client?: Client | null
  clientId?: number | null
  publicToken?: string | null
  publicTokenExpiresAt?: string | null
  lastOpenedAt?: string | null
  openCount?: number | null
  /** Set when this quote was created by duplicating another one with the
   *  same client. Points to the ROOT of the chain (revisions stay flat —
   *  there is only one level of nesting in the UI). Null for standalone
   *  quotes. */
  parentQuoteId?: number | null
  /** Pending-approval WhatsApp (admin) — status, recipient, error and when. */
  pendingWhatsappStatus?: string | null
  pendingWhatsappTo?: string | null
  pendingWhatsappError?: string | null
  pendingWhatsappSentAt?: string | null
  /** Approval action taken via the WhatsApp link (token consumption). */
  approvalActionAt?: string | null
  approvalAction?: 'APPROVED' | 'REJECTED' | null
  /** Free-text reason the admin gave when rejecting via the WhatsApp
   *  link. Surfaced in the detail panel so the creator knows why. */
  approvalRejectionReason?: string | null
  /** Approval-notification WhatsApp (creator) — status, error, when. */
  approvalWhatsappStatus?: string | null
  approvalWhatsappError?: string | null
  approvalWhatsappSentAt?: string | null
  /** Customer-opened WhatsApp (creator) — status, error, when. */
  openedWhatsappStatus?: string | null
  openedWhatsappError?: string | null
  openedWhatsappSentAt?: string | null
  /** Payment plan rollup — computed server-side from installments. Absent
   *  (or hasPlan=false) when no plan has been set up. */
  paymentHasPlan?: boolean | null
  paymentTotalDue?: number | null
  paymentTotalPaid?: number | null
  paymentTotalCount?: number | null
  paymentPaidCount?: number | null
  paymentFullyPaid?: boolean | null
}

/** A single product from the live EMKAY Gemstones Catalog proxy — see
 *  emkayService. Read-only reference data, not persisted here. */
export interface EmkayCatalogProduct {
  productId: string
  model: string | null
  name: string | null
  imageUrl: string | null
  certImageUrl: string | null
  price: number | null
  caratWeight: number | null
  shape: string | null
  size: string | null
  treatment: string | null
  stoneType: string | null
  countryOfOrigin: string | null
  pricePerCarat: string | null
  href: string | null
  categoryIds: string[]
  attributes: Record<string, string>
}

export interface EmkayCategory {
  categoryId: string
  name: string | null
}

export interface EmkayCatalogPage {
  items: EmkayCatalogProduct[]
  page: number
  size: number
  total: number
  totalPages: number
}

export interface GemstonePrice {
  id: string
  name: string
  category: 'diamond' | 'precious' | 'semi-precious' | 'organic'
  quality: 'standard' | 'premium' | 'collector'
  unit: 'per ct' | 'per piece'
  price: number
  color: string
  note: string
}

export interface Client {
  id: number
  name: string
  surname: string | null
  phone: string | null
  email: string | null
  /** Preferred channel for sending links: "WHATSAPP" | "SMS". */
  preferredChannel?: string | null
  /** ISO date (YYYY-MM-DD). Only month/day matter — recurs every year. */
  birthday?: string | null
  /** ISO date (YYYY-MM-DD). Only month/day matter — recurs every year. */
  anniversary?: string | null
  notes?: string | null
  createdAt?: string | null
}

/** One upcoming birthday/anniversary for the Dashboard's "Upcoming dates" card. */
export interface UpcomingClientDate {
  clientId: number
  clientName: string
  type: 'BIRTHDAY' | 'ANNIVERSARY'
  /** Next occurrence (ISO date), not the original date on file. */
  date: string
  daysUntil: number
}

/** A client with no new quote in a while, for the Dashboard's "Cold clients" card. */
export interface ColdClient {
  clientId: number
  clientName: string
  /** ISO date of their most recent quote. */
  lastQuoteAt: string
  daysSinceLastQuote: number
}

/** A PENDING quote that's been sitting a while, for the Dashboard's "Stale quotes" card. */
export interface StaleQuote {
  id: number
  title: string
  clientName: string | null
  createdAt: string
  daysPending: number
  total: number
}

/** Average cost/retail/margin for one jewelry-type category, for the
 *  Dashboard's "Margin by category" chart. */
export interface CategoryMargin {
  /** Raw jewelryType key ("ring", "necklace", …) or "other" when unset. */
  jewelryType: string
  count: number
  avgCost: number
  avgRetail: number
  avgMarginPct: number
}

/** ── Shared inbox (WhatsApp + SMS) ───────────────────────────────────── */

export type InboxChannel = 'WHATSAPP' | 'SMS'
export type InboxDirection = 'INBOUND' | 'OUTBOUND'

export interface InboxThread {
  id: number
  channel: InboxChannel
  peerPhone: string
  peerClientId: number | null
  peerClientName: string | null
  /** WhatsApp profile name for unlinked peers (no Client). Null otherwise. */
  peerName: string | null
  lastMessageAt: string
  lastMessagePreview: string | null
  lastMessageDirection: InboxDirection | null
  /** Team member who sent the last outbound message; null otherwise. */
  lastMessageSenderName: string | null
  unreadCount: number
}

export interface InboxMessage {
  id: number
  threadId: number
  direction: InboxDirection
  channel: InboxChannel
  fromNumber: string
  toNumber: string
  body: string | null
  status: string | null
  error: string | null
  sentByUserName: string | null
  createdAt: string
}

export interface InboxCapabilities {
  canSendWhatsapp: boolean
  canSendSms: boolean
}

export type InboxEventType = 'CALL' | 'PAYMENT' | 'REFUND'

/** A non-message event (call / payment) shown inline in a contact's timeline. */
export interface InboxEvent {
  id: number
  type: InboxEventType
  peerPhone: string
  direction: InboxDirection | null
  /** CALL: completed/no-answer/busy/failed/canceled. PAYMENT: "paid". */
  status: string | null
  durationSeconds: number | null
  amountCents: number | null
  currency: string | null
  createdAt: string
}

// ── Stock builder ───────────────────────────────────────────────────────
// A piece the shop itself holds in stock (already made, not tied to a
// customer order). Deliberate sibling of SavedQuote: same metal/stone/labor
// pricing shape, no client/approval/payment/public-link fields, plus its own
// sku + quantity.

export type StockStatus = 'AVAILABLE' | 'RESERVED' | 'SOLD'

/** Mirrors QuoteStone minus the EMKAY-catalog linkage (gemstoneId/gemstoneName) —
 *  stock pieces are priced from raw carats + size/setter lookups. */
export interface StockStone {
  id?: number | null
  role: StoneRole
  stoneType: 'natural' | 'lab-grown'
  stoneCategory?: 'DIAMOND' | 'GEMSTONE' | null
  /** Pointer + denormalized name into the gemstone catalog, only set when
   *  stoneCategory = GEMSTONE (e.g. a MAIN ruby or tourmaline). */
  gemstoneId?: number | null
  gemstoneName?: string | null
  sizeKey: string
  carats: number
  setterType: string
  setterFeeOverride?: number | null
  labReport?: string | null
  sortOrder?: number | null
  shape?: string | null
  color?: string | null
  cut?: string | null
  clarity?: string | null
  manualPrice?: number | null
  comments?: string | null
  markupMultiplier?: number | null
  contribution?: number | null
}

export interface StockItem {
  id: string
  title: string
  sku?: string | null
  quantity: number
  createdBy?: string | null
  createdByAvatar?: string | null
  createdByPhoto?: string | null
  createdAt: string
  status: StockStatus
  jewelryType?: string | null
  metalRows?: QuoteMetal[] | null
  ringLabor?: string | null
  ringWidth?: number | null
  fingerSize?: number | null
  laborHours?: number | null
  hourlyRate?: number | null
  extraCosts?: number | null
  total: number
  markupMultiplier?: number | null
  discountPercent?: number | null
  photo?: string | null
  internalNotes?: string | null
  engravingFee?: number | null
  /** Actual weight of the completed piece, as measured on the scale — kept
   *  as a record only. Never used in cost/price calculation. */
  finishedWeightGrams?: number | null
  setterType?: string | null
  stones?: StockStone[]
  /** Real gemstones picked from the EMKAY Gemstones Catalog — same shape as
   *  QuoteEmkayStone, reused as-is. */
  emkayStones?: QuoteEmkayStone[]
  /** Internal-only photos (sourcing, condition, references) — same shape as
   *  QuoteAttachment, reused as-is. */
  attachments?: QuoteAttachment[]
  archived?: boolean | null
  /** Server-computed: total * markup, discount applied. Read-only. */
  retailPrice?: number | null
}

