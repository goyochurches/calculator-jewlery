import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { ClientPicker } from '@/components/ClientPicker'
import { CopyShareLinkButton } from '@/components/CopyShareLinkButton'
import { OpenQuoteButton } from '@/components/OpenQuoteButton'
import { Toast } from '@/components/Toast'
import { copyToClipboard, publicQuoteUrl } from '@/lib/share'
import { useTourOnce } from '@/hooks/useTourOnce'
import type { TourStep } from '@/lib/tour'
import { useNavigate } from 'react-router-dom'
import { DIAMOND_TYPE_OPTIONS, JEWELRY_METAL_OPTIONS } from '@/constants/config'
import type { JewelryMetalOption } from '@/types'
import {
  useQuoteBuilder,
  labReportVerifyUrl,
  diamondTypeKeys,
  METAL_GROUPS,
  FINGER_SIZE_OPTIONS,
  STONE_COLORS,
  STONE_CUTS,
  STONE_CLARITIES,
  JEWELRY_TYPE_OPTIONS,
  MARKUP_PRESETS,
  DISCOUNT_PRESETS,
  DEFAULT_MARKUP,
  type QuoteBuilderState,
  type MetalRow,
  type StoneRow,
  type StoneRole,
} from '@/hooks/useQuoteBuilder'
import { compareStoneTypes } from '@/lib/stoneTypeCompare'
import { StoneTypeCompareDialog } from '@/components/StoneTypeCompareDialog'
import {
  AlertTriangle, ArrowLeft, ArrowRight, Camera, Check, ChevronDown, ChevronUp, CircleDollarSign, Compass,
  Crown, Diamond, ExternalLink, Gem, ImagePlus, Layers3, Plus, Scale, Sparkles, User, X,
} from 'lucide-react'
import { CreateLabSizeDialog } from '@/components/CreateLabSizeDialog'
import { configService } from '@/services/configService'
import { MarketComparisonPanel } from '@/components/MarketComparisonPanel'
import { emkayService } from '@/services/emkayService'
import type { EmkayCatalogProduct, EmkayCategory } from '@/types'
import { Search } from 'lucide-react'

const money = (n: number) =>
  '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

const STEPS = [
  { key: 'client',   label: 'Client & piece', icon: User },
  { key: 'material', label: 'Material',        icon: Layers3 },
  { key: 'stones',   label: 'Stones',          icon: Gem },
  { key: 'pricing',  label: 'Pricing',         icon: CircleDollarSign },
  { key: 'review',   label: 'Review',          icon: Check },
] as const

const roleMeta: Record<StoneRole, { label: string; icon: typeof Crown; accent: string; chip: string; bar: string }> = {
  MAIN:  { label: 'Main',  icon: Crown,    accent: 'amber',   chip: 'bg-amber-100 text-amber-900',   bar: 'from-amber-300 to-yellow-600' },
  SIDE:  { label: 'Side',  icon: Diamond,  accent: 'blue',    chip: 'bg-blue-100 text-blue-900',     bar: 'from-sky-400 to-indigo-600' },
  MELEE: { label: 'Melee', icon: Sparkles, accent: 'emerald', chip: 'bg-emerald-100 text-emerald-900', bar: 'from-teal-300 to-emerald-700' },
}

const QUOTE_WIZARD_TOUR_STEPS: TourStep[] = [
  {
    element: '#tour-wizard-stepper',
    popover: {
      title: 'Step by step',
      description: 'Move through Client, Material, Stones, Pricing and Review — click any reached step to jump back to it.',
    },
  },
  {
    element: '#tour-wizard-content',
    popover: {
      title: 'Fill in each step',
      description: 'This card shows the current step\'s fields. Use Back / Next at the bottom to move between steps.',
    },
  },
  {
    element: '#tour-wizard-summary',
    popover: {
      title: 'Live summary',
      description: 'Your estimated total updates here as you go, so you always know where the quote stands.',
    },
  },
]

export function QuoteBuilderWizardPage() {
  const qb = useQuoteBuilder()
  const [step, setStep] = useState(0)
  const [maxVisited, setMaxVisited] = useState(0)
  const [stepError, setStepError] = useState<string | null>(null)
  const { replay: replayTour } = useTourOnce('quote-wizard', QUOTE_WIZARD_TOUR_STEPS, { enabled: !qb.config.loading })

  if (qb.config.loading) {
    return <WizardSkeleton />
  }

  const goTo = (i: number) => {
    setStep(i)
    setMaxVisited(m => Math.max(m, i))
  }
  /** Moving forward off Stones with a stone the price sheets can't quote
   *  would land on Pricing with a total quietly missing that stone. Stop
   *  while it is still on screen and can be fixed. Going back is always
   *  allowed — that is where the fix is. */
  const blockedLeavingStones = (target: number) => {
    if (STEPS[step].key !== 'stones' || target <= step) return null
    const unpriced = qb.stonesNeedingAPrice
    if (unpriced.length === 0) return null
    const which = unpriced.map(qb.describeStoneRow).join(', ')
    return unpriced.length === 1
      ? `${which} has no price yet. Its size and cut aren't in the price sheets, so type the carats and the cost per carat — otherwise it goes into the quote costing nothing.`
      : `These stones have no price yet: ${which}. Their size and cut aren't in the price sheets, so type the carats and the cost per carat for each — otherwise they go into the quote costing nothing.`
  }

  const tryGoTo = (i: number) => {
    const blocked = blockedLeavingStones(i)
    setStepError(blocked)
    if (blocked) return
    goTo(i)
  }
  const next = () => tryGoTo(Math.min(STEPS.length - 1, step + 1))
  const back = () => tryGoTo(Math.max(0, step - 1))

  return (
    <div className="space-y-6">
      {/* Hero */}
      <Card className="overflow-hidden rounded-[30px] border-0 text-white shadow-[0_30px_80px_rgba(15,23,42,0.24)]" style={{ backgroundColor: 'var(--theme-primary)' }}>
        <CardContent className="relative p-6 sm:p-8">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(250,204,21,0.24),transparent_25%),radial-gradient(circle_at_bottom_left,rgba(59,130,246,0.18),transparent_28%)]" />
          <div className="relative flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-amber-300">
                <Sparkles className="h-4 w-4" /> Quote Wizard
                <span className="rounded-full bg-amber-400/90 px-2 py-0.5 text-[9px] font-bold text-slate-900">Beta</span>
              </div>
              <h2 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">
                Build a quote, one step at a time.
              </h2>
              <p className="mt-2 max-w-xl text-sm text-slate-300">
                Same pricing engine as the classic builder — just guided. Your live total updates as you go.
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={replayTour}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-2 text-xs font-semibold text-white transition hover:bg-white/20"
              >
                <Compass className="h-3.5 w-3.5" />
                Tutorial
              </button>
              <Link to="/quotes" className="rounded-full bg-white/10 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/20">
                Switch to classic builder
              </Link>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Stepper */}
      <div id="tour-wizard-stepper">
        <Stepper step={step} maxVisited={maxVisited} onJump={tryGoTo} />
      </div>

      <section className="grid gap-4 xl:grid-cols-[1.25fr_0.75fr]">
        {/* Step content */}
        <div id="tour-wizard-content" className="min-w-0 space-y-4">
          {step === 0 && <StepClient qb={qb} />}
          {step === 1 && <StepMaterial qb={qb} />}
          {step === 2 && <StepStones qb={qb} />}
          {step === 3 && <StepPricing qb={qb} />}
          {step === 4 && <StepReview qb={qb} />}
          {step === 4 && <InternalAttachments qb={qb} />}

          {/* Why Next refused to move. Sits directly above the button that
              was just pressed, so the reason is where the eye already is. */}
          {stepError && (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" aria-hidden />
              <p>{stepError}</p>
            </div>
          )}

          {/* Footer nav */}
          <div className="flex items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={back}
              disabled={step === 0}
              className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ArrowLeft className="h-4 w-4" /> Back
            </button>

            {step < STEPS.length - 1 ? (
              <button
                type="button"
                onClick={next}
                className="inline-flex items-center gap-2 rounded-2xl px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:opacity-90"
                style={{ backgroundColor: 'var(--theme-primary)' }}
              >
                Next <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <Button
                size="lg"
                className="rounded-2xl px-6 text-white"
                style={{ backgroundColor: 'var(--theme-primary)' }}
                onClick={qb.handleQuoteReady}
                disabled={qb.saving}
              >
                {qb.saving ? 'Saving…' : 'Quote ready'}
              </Button>
            )}
          </div>
          {qb.saveError && <p className="text-xs font-medium text-rose-600">{qb.saveError}</p>}
        </div>

        {/* Live summary */}
        <div id="tour-wizard-summary" className="space-y-4">
          <PriceSummary qb={qb} />
        </div>
      </section>

      {qb.savedQuote && <WizardToast key={qb.savedQuote.id} quote={qb.savedQuote} onClose={() => qb.setSavedQuote(null)} />}
    </div>
  )
}

// ── Loading skeleton ────────────────────────────────────────────────────────
function WizardSkeleton() {
  return (
    <div className="space-y-6">
      {/* Hero */}
      <Card className="rounded-[30px] border-0 shadow-[0_30px_80px_rgba(15,23,42,0.24)]" style={{ backgroundColor: 'var(--theme-primary)' }}>
        <CardContent className="p-6 sm:p-8 space-y-4">
          <Skeleton className="h-3 w-36 bg-white/20" />
          <Skeleton className="h-9 w-3/4 bg-white/30" />
          <Skeleton className="h-3 w-2/3 bg-white/20" />
        </CardContent>
      </Card>

      {/* Stepper */}
      <div className="rounded-[24px] border border-slate-100 bg-white p-4 shadow-sm">
        <div className="flex items-center">
          {STEPS.map((s, i) => (
            <div key={s.key} className="flex flex-1 items-center last:flex-none">
              <div className="flex shrink-0 flex-col items-center gap-1.5">
                <Skeleton className="h-10 w-10 rounded-2xl bg-slate-100" />
                <Skeleton className="hidden h-2.5 w-16 bg-slate-100 sm:block" />
              </div>
              {i < STEPS.length - 1 && <Skeleton className="mx-2 h-0.5 flex-1 bg-slate-200" />}
            </div>
          ))}
        </div>
      </div>

      <section className="grid gap-4 xl:grid-cols-[1.25fr_0.75fr]">
        {/* Step content */}
        <Card className="rounded-[30px] border border-white/80 bg-white/95 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
          <CardContent className="p-6 sm:p-7 space-y-5">
            <div className="flex items-center gap-3">
              <Skeleton className="h-10 w-10 rounded-2xl bg-slate-100" />
              <div className="space-y-1.5">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-3 w-56 bg-slate-100" />
              </div>
            </div>
            <div className="grid gap-5 md:grid-cols-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="space-y-2">
                  <Skeleton className="h-3 w-24 bg-slate-100" />
                  <Skeleton className="h-10 w-full rounded-xl bg-slate-100" />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Live summary */}
        <Card className="rounded-[30px] border border-slate-200 bg-white shadow-[0_20px_60px_rgba(15,23,42,0.18)]">
          <CardContent className="space-y-4 p-6">
            <div className="rounded-2xl p-5 space-y-3" style={{ backgroundColor: 'var(--theme-primary)' }}>
              <Skeleton className="h-2.5 w-24 bg-white/20" />
              <Skeleton className="h-9 w-40 bg-white/30" />
              <Skeleton className="h-10 w-full rounded-xl bg-black/20" />
            </div>
            <div className="space-y-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-11 w-full rounded-2xl bg-slate-100" />
              ))}
            </div>
          </CardContent>
        </Card>
      </section>
    </div>
  )
}

// ── Stepper ─────────────────────────────────────────────────────────────────
function Stepper({ step, maxVisited, onJump }: { step: number; maxVisited: number; onJump: (i: number) => void }) {
  return (
    <div className="rounded-[24px] border border-slate-100 bg-white p-4 shadow-sm">
      <div className="flex items-center">
        {STEPS.map((s, i) => {
          const Icon = s.icon
          const done = i < step
          const active = i === step
          const reachable = i <= maxVisited
          return (
            <div key={s.key} className="flex flex-1 items-center last:flex-none">
              <button
                type="button"
                onClick={() => reachable && onJump(i)}
                disabled={!reachable}
                className={`flex shrink-0 flex-col items-center gap-1.5 ${reachable ? 'cursor-pointer' : 'cursor-not-allowed'}`}
              >
                <span
                  className={`flex h-10 w-10 items-center justify-center rounded-2xl border-2 transition ${
                    active
                      ? 'border-transparent text-white shadow-md'
                      : done
                        ? 'border-transparent bg-emerald-500 text-white'
                        : 'border-slate-200 bg-white text-slate-400'
                  }`}
                  style={active ? { backgroundColor: 'var(--theme-primary)' } : undefined}
                >
                  {done ? <Check className="h-5 w-5" /> : <Icon className="h-5 w-5" />}
                </span>
                <span className={`hidden text-[11px] font-semibold sm:block ${active ? 'text-slate-900' : 'text-slate-400'}`}>
                  {s.label}
                </span>
              </button>
              {i < STEPS.length - 1 && (
                <div className={`mx-2 h-0.5 flex-1 rounded-full ${i < step ? 'bg-emerald-500' : 'bg-slate-200'}`} />
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ── Shared field shells ─────────────────────────────────────────────────────
function SectionCard({ title, subtitle, icon: Icon, children }: { title: string; subtitle?: string; icon: typeof User; children: React.ReactNode }) {
  return (
    <Card className="rounded-[30px] border border-white/80 bg-white/95 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
      <CardContent className="p-6 sm:p-7">
        <div className="mb-5 flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-100 text-slate-600">
            <Icon className="h-5 w-5" />
          </span>
          <div>
            <h3 className="text-base font-semibold text-slate-900">{title}</h3>
            {subtitle && <p className="text-sm text-slate-500">{subtitle}</p>}
          </div>
        </div>
        {children}
      </CardContent>
    </Card>
  )
}

const inputCls = 'w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-slate-400 focus:bg-white'
const labelCls = 'mb-1.5 block text-sm font-semibold text-slate-900'

// ── Step 1: Client & piece ──────────────────────────────────────────────────
function StepClient({ qb }: { qb: QuoteBuilderState }) {
  return (
    <SectionCard title="Client & piece" subtitle="Who is this for and what are we making?" icon={User}>
      <div className="grid gap-5 md:grid-cols-2">
        <div className="md:col-span-2">
          <label className={labelCls}>Quote title</label>
          <input
            type="text"
            value={qb.quoteTitle}
            onChange={e => { qb.setQuoteTitle(e.target.value); if (qb.fieldErrors.title) qb.setFieldErrors(p => ({ ...p, title: undefined })) }}
            placeholder="e.g. Solitaire engagement ring"
            className={`${inputCls} ${qb.fieldErrors.title ? 'border-rose-300' : ''}`}
          />
          {qb.fieldErrors.title && <p className="mt-1 text-xs font-medium text-rose-600">{qb.fieldErrors.title}</p>}
          {/* An RN model costed as a one-off ring quietly picks up a
                    difficulty tier it should not have. Warn, never block:
                    building an RN model as a custom piece is sometimes
                    exactly what is wanted. */}
          {qb.rnTitleOutsideRnMode && (
            <p className="mt-2 flex items-start gap-1.5 rounded-lg bg-amber-50 px-2.5 py-2 text-xs font-medium text-amber-800">
              <AlertTriangle className="mt-px h-3.5 w-3.5 shrink-0" />
              <span>
                This looks like an RN model, but the piece type isn't <strong>RN band</strong>.
                Costed as a ring it picks up a CAD &amp; jeweler's-time tier that an RN band
                doesn't carry — its labour comes from the model's casting price instead.
              </span>
            </p>
          )}
        </div>

        <div className="md:col-span-2">
          <label className={labelCls}>Type of piece</label>
          <select
            value={qb.jewelryType}
            onChange={e => { qb.setJewelryType(e.target.value); if (qb.fieldErrors.jewelryType) qb.setFieldErrors(p => ({ ...p, jewelryType: undefined })) }}
            className={`${inputCls} ${qb.fieldErrors.jewelryType ? 'border-rose-400 ring-rose-200' : ''}`}
          >
            <option value="" disabled>Select type of piece…</option>
            {JEWELRY_TYPE_OPTIONS.map(j => <option key={j.key} value={j.key}>{j.label}</option>)}
          </select>
          {qb.fieldErrors.jewelryType && <p className="mt-1 text-xs font-medium text-rose-600">{qb.fieldErrors.jewelryType}</p>}
        </div>

        <div className="md:col-span-2">
          <label className={labelCls}>Client</label>
          <ClientPicker
            value={qb.client}
            onChange={c => { qb.setClient(c); if (c && qb.fieldErrors.client) qb.setFieldErrors(p => ({ ...p, client: undefined })) }}
            hasError={!!qb.fieldErrors.client}
          />
          {qb.fieldErrors.client && <p className="mt-1 text-xs font-medium text-rose-600">{qb.fieldErrors.client}</p>}
        </div>

        <div className="md:col-span-2">
          <label className={labelCls}>Reference photo</label>
          <input ref={qb.photoInputRef} id="wz-photo" type="file" accept="image/*" onChange={qb.handlePhotoChange} className="hidden" />
          <input ref={qb.cameraInputRef} id="wz-camera" type="file" accept="image/*" capture="environment" onChange={qb.handlePhotoChange} className="hidden" />
          {!qb.photo ? (
            <div className="grid gap-2">
              <label htmlFor="wz-camera" className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-4 text-sm text-slate-500 transition hover:border-slate-400 hover:bg-white sm:hidden">
                <Camera className="h-5 w-5 text-slate-400" /> Take photo
              </label>
              <label htmlFor="wz-photo" className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-4 text-sm text-slate-500 transition hover:border-slate-400 hover:bg-white">
                <ImagePlus className="h-5 w-5 text-slate-400" /> Choose from files
              </label>
            </div>
          ) : (
            <div className="relative overflow-hidden rounded-2xl border border-slate-200">
              <img src={qb.photo} alt="Reference" className="max-h-64 w-full object-cover" />
              <button onClick={qb.handleRemovePhoto} className="absolute right-2 top-2 flex items-center gap-1 rounded-full bg-black/60 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-sm transition hover:bg-black/80">
                <X className="h-3 w-3" /> Remove
              </button>
            </div>
          )}
        </div>

        <div className="md:col-span-2">
          <label className={labelCls}>
            Customer-facing notes
            <span className="ml-2 inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-700">Shown to client</span>
          </label>
          <textarea rows={3} value={qb.customerNotes} onChange={e => qb.setCustomerNotes(e.target.value)} placeholder="Short description for the client — appears on the share link." className={`${inputCls} resize-y`} />
        </div>
      </div>
    </SectionCard>
  )
}

// ── Step 2: Material ────────────────────────────────────────────────────────
function MetalSelect({ row, onChange, metalPriceMap }: { row: MetalRow; onChange: (metal: JewelryMetalOption) => void; metalPriceMap: Record<JewelryMetalOption, number> }) {
  return (
    <select value={row.metal} onChange={e => onChange(e.target.value as JewelryMetalOption)} className={inputCls}>
      {METAL_GROUPS.map(g => (
        <optgroup key={g.group} label={g.group}>
          {g.keys.map(key => (
            <option key={key} value={key}>{JEWELRY_METAL_OPTIONS[key].label} — ${metalPriceMap[key].toFixed(2)}/g</option>
          ))}
        </optgroup>
      ))}
    </select>
  )
}

function StepMaterial({ qb }: { qb: QuoteBuilderState }) {
  if (qb.rnMode) return <RnWizardStep qb={qb} />
  const isSingle = qb.metalRows.length === 1
  return (
    <SectionCard title="CAD design, metal & jeweler's time" subtitle="The body of the piece." icon={Layers3}>
      <div className="grid gap-5 md:grid-cols-2">
        {isSingle ? (<>
          {/* Single-metal: classic two-field layout */}
          <div>
            <label className={labelCls}>Metal</label>
            <MetalSelect row={qb.metalRows[0]} onChange={metal => qb.setMetalRows([{ ...qb.metalRows[0], metal }])} metalPriceMap={qb.config.metalPriceMap} />
          </div>
          <div ref={qb.gramsErrorRef}>
            <label className={labelCls}>Weight (grams)</label>
            <div className="flex items-center gap-2">
              <input
                type="number" min={0} step={0.1}
                value={qb.metalRows[0].grams}
                placeholder="0"
                onChange={e => { qb.setMetalRows([{ ...qb.metalRows[0], grams: e.target.value }]); if (qb.metalGramsError) { qb.setMetalGramsError(false); qb.setSaveError(null) } }}
                className={`${inputCls} ${qb.metalGramsError && (qb.metalRows[0].grams === '' || Number(qb.metalRows[0].grams) <= 0) ? 'border-rose-400' : ''}`}
              />
              <button
                type="button"
                onClick={() => qb.setMetalRows(prev => [...prev, { uid: crypto.randomUUID(), metal: 'gold-18k-white', grams: '' }])}
                className="shrink-0 inline-flex items-center gap-1 rounded-full px-3 py-2 text-xs font-semibold text-white transition hover:opacity-90 whitespace-nowrap"
                style={{ backgroundColor: 'var(--theme-primary)' }}
              >
                + Add metal
              </button>
            </div>
            {qb.metalGramsError && (qb.metalRows[0].grams === '' || Number(qb.metalRows[0].grams) <= 0) && (
              <p className="mt-1 text-xs font-medium text-rose-600">Gram weight is required</p>
            )}
          </div>
        </>) : (
          /* Multi-metal: rows with selector + grams side by side */
          <div className="md:col-span-2 space-y-3" ref={qb.gramsErrorRef}>
            <div className="flex items-center justify-between">
              <label className={labelCls}>Metals</label>
              {qb.metalRows.length < 3 && (
                <button
                  type="button"
                  onClick={() => qb.setMetalRows(prev => [...prev, { uid: crypto.randomUUID(), metal: 'gold-18k-white', grams: '' }])}
                  className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold text-white transition hover:opacity-90"
                  style={{ backgroundColor: 'var(--theme-primary)' }}
                >
                  + Add metal
                </button>
              )}
            </div>
            <div className="space-y-2">
              {qb.metalRows.map(row => (
                <div key={row.uid} className="flex items-center gap-2">
                  <div className="min-w-0 flex-1">
                    <MetalSelect row={row} onChange={metal => qb.setMetalRows(prev => prev.map(r => r.uid === row.uid ? { ...r, metal } : r))} metalPriceMap={qb.config.metalPriceMap} />
                  </div>
                  <input
                    type="number" min={0} step={0.1}
                    value={row.grams}
                    placeholder="g"
                    onChange={e => { qb.setMetalRows(prev => prev.map(r => r.uid === row.uid ? { ...r, grams: e.target.value } : r)); if (qb.metalGramsError) { qb.setMetalGramsError(false); qb.setSaveError(null) } }}
                    className={`w-24 shrink-0 rounded-2xl border bg-slate-50 px-3 py-3 text-sm text-slate-900 outline-none transition focus:bg-white ${qb.metalGramsError && (row.grams === '' || Number(row.grams) <= 0) ? 'border-rose-400' : 'border-slate-200 focus:border-slate-400'}`}
                  />
                  <button
                    type="button"
                    onClick={() => qb.setMetalRows(prev => prev.filter(r => r.uid !== row.uid))}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-400 transition hover:bg-rose-50 hover:text-rose-500"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
            {qb.metalGramsError && qb.metalRows.some(r => r.grams === '' || Number(r.grams) <= 0) && (
              <p className="text-xs font-medium text-rose-600">All metal rows require a gram weight</p>
            )}
            <p className="text-xs text-slate-400">
              Total material cost: <strong className="text-slate-700">
                ${qb.metalRows.reduce((s, r) => s + (qb.config.metalPriceMap[r.metal] ?? 0) * (Number(r.grams) || 0), 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </strong>
            </p>
          </div>
        )}

        <div className="md:col-span-2">
          <label className={labelCls}>CAD design &amp; Jeweler's time</label>
          <select value={qb.ringLabor} onChange={e => qb.setRingLabor(e.target.value)} className={inputCls}>
            <option value="">— Select a difficulty level</option>
            {qb.config.ringLaborTiers.map(t => <option key={t.tierKey} value={t.tierKey}>{t.label} — ${t.fee}</option>)}
          </select>
        </div>
        <div>
          <label className={labelCls}>Width of the ring (mm)</label>
          <input type="number" min={1} step={0.5} value={qb.ringWidth || ''} placeholder="0" onChange={e => qb.setRingWidth(Number(e.target.value) || 0)} className={inputCls} />
        </div>
        <div>
          <label className={labelCls}>Finger size</label>
          <select value={qb.fingerSize} onChange={e => qb.setFingerSize(Number(e.target.value))} className={inputCls}>
            <option value={0}>— Select a size</option>
            {FINGER_SIZE_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
    </SectionCard>
  )
}

// ── Step 2 (RN mode): pre-configured RN ring ────────────────────────────────
function RnWizardStep({ qb }: { qb: QuoteBuilderState }) {
  const rn = qb.rn
  const [showCreateLabRn, setShowCreateLabRn] = useState(false)
  const [linkingLabRn, setLinkingLabRn] = useState(false)
  return (
    <SectionCard title="RN ring" subtitle="Pick a model, metal and ring size — stone count, CTW, gold and labor come from the RN tables." icon={Gem}>
      <div className="grid gap-5 md:grid-cols-2">
        <div>
          <label className={labelCls}>Metal</label>
          <select value={qb.selectedMetal} onChange={e => qb.setMetalRows(prev => prev.map((r, i) => i === 0 ? { ...r, metal: e.target.value as JewelryMetalOption } : r))} className={inputCls}>
            {METAL_GROUPS.map(g => (
              <optgroup key={g.group} label={g.group}>
                {g.keys.map(key => <option key={key} value={key}>{JEWELRY_METAL_OPTIONS[key].label}</option>)}
              </optgroup>
            ))}
          </select>
        </div>
        <div>
          <label className={labelCls}>RN model</label>
          <select value={qb.rnModelKey} onChange={e => { qb.setRnModelKey(e.target.value); qb.setRnFingerSize(0) }} className={inputCls}>
            <option value="">— Select a model</option>
            {qb.config.rnRings.map(m => <option key={m.modelKey} value={m.modelKey}>{m.label || m.modelKey}</option>)}
          </select>
        </div>
        <div className="md:col-span-2">
          <label className={labelCls}>Ring size</label>
          <select value={qb.rnFingerSize} onChange={e => qb.setRnFingerSize(Number(e.target.value))} disabled={!rn?.model} className={`${inputCls} disabled:opacity-50`}>
            <option value={0}>{rn?.model ? '— Select a size' : '— Pick a model first'}</option>
            {(rn?.model?.sizes ?? []).map(s => (
              <option key={s.fingerSize} value={s.fingerSize}>SZ {s.fingerSize} — {s.numStones ?? 0} stones · {s.ctw ?? 0}ct</option>
            ))}
          </select>
        </div>
        <div className="md:col-span-2">
          <label className={labelCls}>Diamond type</label>
          <div className="inline-flex w-full rounded-2xl bg-slate-100 p-1">
            {([['natural', 'Natural'], ['lab-grown', 'Lab']] as const).map(([val, label]) => (
              <button key={val} type="button" onClick={() => qb.setRnStoneType(val)}
                className={`flex-1 rounded-xl px-4 py-2 text-sm font-semibold transition ${qb.rnStoneType === val ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
                {label}
              </button>
            ))}
          </div>
        </div>

        {rn && !rn.metalCat && (
          <p className="md:col-span-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
            RN rings are only priced in 14K / 18K gold or platinum. Pick one of those metals above.
          </p>
        )}

        {rn?.model && rn?.sizeRow && rn.metalCat && (
          <div className="md:col-span-2 rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
            <p className="mb-3 text-[11px] font-semibold uppercase tracking-widest text-slate-400">RN breakdown</p>
            <dl className="space-y-1.5 text-sm">
              <RnLine label="Number of stones" value={`${rn.numStones}`} />
              <RnLine label="CTW (from sheet)" value={`${rn.ctw} ct`} />
              <RnLine label={`Gold (${rn.avgGrams}g × $${rn.goldPerGram}/g)`} value={money(rn.goldCost)} />
              <RnLine label="Labor" value={money(rn.casting)} />
              <RnLine label={`Setting (${rn.numStones} × $${rn.settingPerStone})`} value={money(rn.settingLabor)} />
            </dl>
            <p className="mb-1.5 mt-3 text-[11px] font-semibold uppercase tracking-widest text-slate-400">Diamonds · pick type</p>
            <div className="grid grid-cols-2 gap-2">
              {([['natural', 'Natural', rn.natural], ['lab-grown', 'Lab', rn.lab]] as const).map(([val, label, d]) => {
                const isSel = qb.rnStoneType === val
                const isCheaper = d.hasDiamondRow && rn.natural.hasDiamondRow && rn.lab.hasDiamondRow &&
                  rn.natural.total !== rn.lab.total && d.total === Math.min(rn.natural.total, rn.lab.total)
                const cardCls = `rounded-xl border p-3 text-left transition ${isSel ? 'border-slate-900 bg-white ring-1 ring-slate-900' : 'border-slate-200 bg-white/60 hover:border-slate-300'}`
                const header = (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-900">{label}</span>
                    {isSel
                      ? <span className="rounded-full bg-slate-900 px-1.5 py-0.5 text-[9px] font-bold text-white">USING</span>
                      : isCheaper && <span className="rounded-full bg-emerald-100 px-1.5 py-0.5 text-[9px] font-bold text-emerald-700">CHEAPER</span>}
                  </div>
                )
                if (val === 'lab-grown' && !d.hasDiamondRow) {
                  const labExistsForNaturalKey = !!qb.config.diamondSizeFor('lab-grown', rn.natural.sizeKey)
                  return (
                    <div key={val} className={cardCls}>
                      {header}
                      {labExistsForNaturalKey ? (
                        <>
                          <p className="mt-1 text-[11px] text-amber-700">
                            Lab entry for <span className="font-mono font-semibold">"{rn.natural.sizeKey}"</span> exists but this model points to the wrong key{d.sizeKey ? <> (<span className="font-mono">"{d.sizeKey}"</span>)</> : ''}.
                          </p>
                          <button type="button" disabled={linkingLabRn}
                            onClick={async () => {
                              if (!rn.model) return
                              setLinkingLabRn(true)
                              try {
                                await configService.updateRnRing(rn.model.id, { diamondSizeKeyLab: rn.natural.sizeKey })
                                qb.config.refresh()
                              } finally { setLinkingLabRn(false) }
                            }}
                            className="mt-1.5 rounded-lg px-2 py-0.5 text-[11px] font-semibold transition disabled:opacity-50"
                            style={{ backgroundColor: 'rgba(60,46,96,0.08)', color: '#3C2E60' }}>
                            {linkingLabRn ? 'Linking...' : `Link to Lab "${rn.natural.sizeKey}"`}
                          </button>
                        </>
                      ) : (
                        <>
                          <p className="mt-1 text-[11px] text-amber-700">
                            No Lab price for size <span className="font-mono font-semibold">"{rn.natural.sizeKey}"</span>.
                          </p>
                          <button type="button"
                            onClick={() => setShowCreateLabRn(true)}
                            className="mt-1.5 rounded-lg px-2 py-0.5 text-[11px] font-semibold transition"
                            style={{ backgroundColor: 'rgba(60,46,96,0.08)', color: '#3C2E60' }}>
                            + Add Lab price
                          </button>
                        </>
                      )}
                    </div>
                  )
                }
                return (
                  <button key={val} type="button" onClick={() => qb.setRnStoneType(val)} className={cardCls}>
                    {header}
                    {d.hasDiamondRow ? (
                      <>
                        <p className="mt-1 text-[11px] text-slate-500">{rn.ctw}ct × ${d.pricePerCarat.toLocaleString('en-US')}/ct</p>
                        <p className="text-[11px] text-slate-500">Diamonds {money(d.diamondCost)}</p>
                        <p className="mt-1 text-sm font-semibold text-slate-900">{money(d.total)}</p>
                        {val === 'lab-grown' && (
                          <p className="mt-1.5 border-t border-amber-200 pt-1.5 text-[10px] font-medium text-amber-700">
                            Make sure you double check the mark up for the Lab Version since it could be below what we usually charge.
                          </p>
                        )}
                      </>
                    ) : (
                      <p className="mt-1 text-[11px] text-amber-700">No price for key "{d.sizeKey || '—'}"</p>
                    )}
                  </button>
                )
              })}
            </div>
            <CreateLabSizeDialog
              open={showCreateLabRn}
              sizeKey={rn.natural.sizeKey}
              initialLabel={qb.config.diamondSizeFor('natural', rn.natural.sizeKey)?.label ?? ''}
              onCreated={(createdKey) => {
                if (rn.model) {
                  configService.updateRnRing(rn.model.id, { diamondSizeKeyLab: createdKey })
                    .then(() => qb.config.refresh())
                    .catch(console.error)
                } else {
                  qb.config.refresh()
                }
              }}
              onClose={() => setShowCreateLabRn(false)}
            />
          </div>
        )}
      </div>
    </SectionCard>
  )
}

function RnLine({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 text-slate-600">
      <dt>{label}</dt>
      <dd className="font-medium tabular-nums text-slate-900">{value}</dd>
    </div>
  )
}

// ── Step 3: Stones ──────────────────────────────────────────────────────────
function StepStones({ qb }: { qb: QuoteBuilderState }) {
  if (qb.rnMode) {
    return (
      <SectionCard title="Stones" subtitle="Set automatically by the RN model." icon={Gem}>
        <div className="rounded-2xl border border-slate-100 bg-slate-50 px-4 py-4 text-sm text-slate-500">
          This RN ring's stone count and CTW come from the selected model — there's nothing to add here.
          Adjust the model, size or diamond type in the previous step.
        </div>
      </SectionCard>
    )
  }
  const groups: Array<{ role: StoneRole; items: StoneRow[]; hint: string }> = [
    { role: 'MAIN',  items: qb.mainStones,  hint: 'Center stones — each can carry its own markup.' },
    { role: 'SIDE',  items: qb.sideStones,  hint: 'Accent stones.' },
    { role: 'MELEE', items: qb.meleeStones, hint: 'Pavé / melee.' },
  ]
  return (
    <SectionCard title="Stones" subtitle="Main, side and melee — plus stones the client supplies." icon={Gem}>
      <div className="space-y-5">
        {groups.map(g => {
          const m = roleMeta[g.role]
          const Icon = m.icon
          return (
            <div key={g.role} className="rounded-2xl border border-slate-100 p-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className={`flex h-8 w-8 items-center justify-center rounded-xl ${m.chip}`}><Icon className="h-4 w-4" /></span>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{m.label} stones <span className={`ml-1 rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${m.chip}`}>{g.items.length}</span></p>
                    <p className="text-xs text-slate-500">{g.hint}</p>
                  </div>
                </div>
                <button type="button" onClick={() => qb.addStone(g.role)} className={`rounded-full bg-gradient-to-r ${m.bar} px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:opacity-90`}>
                  + Add {m.label.toLowerCase()}
                </button>
              </div>
              {g.items.length > 0 && (
                <div className="mt-3 space-y-3">
                  {g.items.map((s, i) => <StoneEditor key={s.uid} qb={qb} stone={s} index={i} />)}
                </div>
              )}
            </div>
          )
        })}

        <CustomerStones qb={qb} />
        <EmkayCatalogSection qb={qb} />
      </div>
    </SectionCard>
  )
}

function StoneEditor({ qb, stone, index }: { qb: QuoteBuilderState; stone: StoneRow; index: number }) {
  const [compareOpen, setCompareOpen] = useState(false)
  const m = roleMeta[stone.role]
  const isFancyShape = qb.config.fancyShapes.includes(stone.shape)
  const fancySizes = isFancyShape ? qb.config.fancyMeleePrices.filter(p => p.shape === stone.shape) : []
  const sizes = stone.stoneType === 'natural' ? qb.sizesByStoneType.NATURAL : qb.sizesByStoneType.LAB
  const { pricePerCarat, label: sizeLabel } = qb.sizePricingFor(stone)
  // No size picked, or a size that isn't in the table for this stone's
  // Natural/Lab type: the cost would come out at $0, so the per-carat
  // price stops being optional. Same rule as the full builder.
  const needsTypedPrice = pricePerCarat <= 0
  const verify = labReportVerifyUrl(stone.labReport)

  const caratsNum = qb.parseNum(stone.carats)
  const amountNum = qb.parseNum(stone.amount)
  const hasManualPrice = stone.manualPrice.trim() !== ''
  const stoneCost = hasManualPrice ? qb.parseNum(stone.manualPrice) : caratsNum * pricePerCarat
  const stoneFeeOverride = stone.setterFeeOverride.trim()
  const stoneSetterFee = stoneFeeOverride !== '' ? qb.parseNum(stoneFeeOverride) : (qb.config.setterMap[stone.setterType]?.fee ?? 0)
  const stoneLabor = amountNum * stoneSetterFee
  const stoneTotal = stoneCost + stoneLabor
  const setterLabel = qb.config.setterMap[stone.setterType]?.label ?? stone.setterType

  // Same physical stone priced as natural vs lab for the compare popup.
  const compareData = compareStoneTypes({
    sizeKey: stone.sizeKey,
    carats: caratsNum,
    amount: amountNum,
    setterFee: stoneSetterFee,
    manualPrice: hasManualPrice ? qb.parseNum(stone.manualPrice) : null,
    diamondSizeFor: qb.config.diamondSizeFor,
  })

  if (stone.collapsed) {
    const isGemstone = stone.role === 'MAIN' && stone.stoneCategory === 'gemstone'
    const gemstoneLabel = isGemstone ? (qb.gemstones.find(g => g.id === stone.gemstoneId)?.name ?? 'Gemstone') : null
    const typeLabel = isGemstone
      ? `${gemstoneLabel} (${DIAMOND_TYPE_OPTIONS[stone.stoneType].label})`
      : DIAMOND_TYPE_OPTIONS[stone.stoneType].label
    const parts = [stone.shape || typeLabel, stone.color ? `color ${stone.color}` : null, qb.parseNum(stone.carats) > 0 ? `${qb.parseNum(stone.carats)} ct` : null].filter(Boolean)
    return (
      <div className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3">
        <button type="button" onClick={() => qb.toggleCollapsed(stone.uid)} className="flex min-w-0 flex-1 items-center gap-2 text-left">
          <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${m.chip}`}>{m.label} #{index + 1}</span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm text-slate-600">{parts.length ? parts.join(' · ') : 'Not configured'}</p>
            <p className="truncate text-[11px] text-slate-400">{sizeLabel} · {setterLabel || 'no setter'}</p>
          </div>
          <ChevronDown className="ml-auto h-4 w-4 shrink-0 text-slate-400" />
        </button>
        <button type="button" onClick={() => qb.removeStone(stone.uid)} className="text-slate-400 hover:text-rose-600"><X className="h-4 w-4" /></button>
      </div>
    )
  }

  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-4">
      <span className={`absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b ${m.bar}`} aria-hidden />
      <div className="mb-3 flex items-center justify-between pl-2">
        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${m.chip}`}>{m.label} stone #{index + 1}</span>
        <div className="flex gap-1.5">
          <button type="button" onClick={() => stone.stoneTypeChosen && qb.collapseStone(stone.uid)}
            disabled={!stone.stoneTypeChosen} title={stone.stoneTypeChosen ? undefined : 'Choose Natural or Lab first'}
            className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-40"><ChevronUp className="h-4 w-4" /></button>
          <button type="button" onClick={() => qb.removeStone(stone.uid)} className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-slate-400 hover:bg-rose-50 hover:text-rose-600"><X className="h-4 w-4" /></button>
        </div>
      </div>

      <div className="grid gap-3 pl-2 md:grid-cols-2">
        {stone.role === 'MAIN' && (
          <Field label="Stone category">
            <select value={stone.stoneCategory} onChange={e => qb.patchStone(stone.uid, { stoneCategory: e.target.value as StoneRow['stoneCategory'] })} className={miniCls}>
              <option value="diamond">Diamond</option>
              <option value="gemstone">Gemstone</option>
            </select>
          </Field>
        )}
        {/* Type/Origin — forced choice, no silent default. Two buttons instead
            of a pre-selected <select> so a stone can never be saved with a
            type nobody actually picked. */}
        <div className="col-span-2 space-y-1">
          <Field label={stone.role === 'MAIN' && stone.stoneCategory === 'gemstone' ? 'Origin' : 'Type'} hint="(required — pick one)" hintError>
            <div className="grid grid-cols-2 gap-2">
              {diamondTypeKeys.map(key => {
                const active = stone.stoneTypeChosen && stone.stoneType === key
                return (
                  <button key={key} type="button"
                    onClick={() => qb.patchStone(stone.uid, { stoneType: key, stoneTypeChosen: true })}
                    className={`rounded-xl border px-3 py-2 text-sm font-semibold transition ${active ? 'border-slate-900 bg-slate-900 text-white shadow-sm' : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'}`}>
                    {DIAMOND_TYPE_OPTIONS[key].label}
                  </button>
                )
              })}
            </div>
          </Field>
          {!stone.stoneTypeChosen && (
            <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-600">
              You must choose Natural or Lab before this stone can be saved.
            </p>
          )}
        </div>
        {stone.role === 'MAIN' && stone.stoneCategory === 'gemstone' && (
          <Field label="Gemstone" wide>
            <select value={stone.gemstoneId} onChange={e => qb.patchStone(stone.uid, { gemstoneId: e.target.value })} className={miniCls}>
              {qb.gemstones.length === 0 && <option value="">No gemstones loaded</option>}
              {qb.gemstones.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
            </select>
          </Field>
        )}
        {/* Shape comes right before Size — for a Lab stone, picking a fancy
            shape (Oval, Princess, ...) changes which sizes/prices the Size
            dropdown below offers. Round has no special sheet here — it's
            priced generically like any other non-fancy shape, same as
            current pricing, so it stays in "Other" rather than pulled out.
            The fancy melee sheet has no Natural/Lab split, so the grouping
            (and the pricing it drives) is the same for both stone types. */}
        <Field label="Shape (optional)">
          <select value={stone.shape} onChange={e => qb.patchStone(stone.uid, { shape: e.target.value })} className={miniCls}>
            <option value="">—</option>
            <optgroup label="Fancy shapes (melee sheet)">
              {qb.fancyShapeOptions.map(sh => <option key={sh} value={sh}>{sh}</option>)}
            </optgroup>
            {qb.otherShapeOptions.length > 0 && (
              <optgroup label="Other">
                {qb.otherShapeOptions.map(sh => <option key={sh} value={sh}>{sh}</option>)}
              </optgroup>
            )}
          </select>
        </Field>
        {stone.role !== 'MAIN' && (
          <Field label="Size">
            <select value={stone.sizeKey} onChange={e => qb.patchStone(stone.uid, { sizeKey: e.target.value })} className={miniCls}>
              <option value="">Custom — enter carats &amp; price</option>
              {isFancyShape
                ? fancySizes.map(p => <option key={p.id} value={p.sizeKey}>{p.sizeKey}{p.pointerLabel ? ` — ${p.pointerLabel}` : ''} · ${p.pricePerCarat}/ct</option>)
                : sizes.map(d => (
                    // Natural sizes hide the price here — it's always set in
                    // the "Cost per carat" override below, so showing a
                    // number in this dropdown too just invites confusion.
                    <option key={d.id} value={d.sizeKey}>{d.label}{stone.stoneType === 'natural' ? '' : ` — $${d.basePrice}${d.ctPerStone != null ? '/ct' : ''}`}</option>
                  ))}
            </select>
            {isFancyShape && <p className="mt-1 text-[10px] text-slate-400">Priced from the {stone.shape} melee sheet.</p>}
          </Field>
        )}
        <Field label="Carats">
          <input type="text" inputMode="decimal" value={stone.carats} placeholder="0.0000" onChange={e => qb.onStoneCaratsChange(stone.uid, e.target.value)} className={miniCls} />
        </Field>
        <Field label="Quantity">
          <input type="text" inputMode="numeric" value={stone.amount} placeholder="0" onChange={e => qb.onStoneAmountChange(stone.uid, e.target.value)} className={miniCls} />
        </Field>
        <Field label="Type of setting" wide>
          <select value={stone.setterType} onChange={e => qb.patchStone(stone.uid, { setterType: e.target.value })} className={miniCls}>
            {qb.config.setters.map(s => <option key={s.typeKey} value={s.typeKey}>{s.label} — ${s.fee}</option>)}
          </select>
        </Field>
        {/* Natural vs Lab — popup comparing the same stone priced both ways.
            Hidden for fancy-shape sizes: the fancy sheet is Lab-only, so
            there's no equivalent Natural price to compare against. */}
        {!isFancyShape && (
          <div className="col-span-2">
            <button type="button" onClick={() => setCompareOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-slate-300 hover:bg-slate-50">
              <Scale className="h-3.5 w-3.5 text-slate-400" />
              Natural vs Lab
              {compareData.cheaper && (
                <span className="rounded-full bg-emerald-100 px-1.5 py-0.5 text-[9px] font-bold text-emerald-700">
                  {compareData.cheaper === stone.stoneType ? 'best price' : `${compareData.cheaper === 'natural' ? 'Natural' : 'Lab'} cheaper`}
                </span>
              )}
            </button>
          </div>
        )}
        <Field label="Color (optional)">
          <select value={stone.color} onChange={e => qb.patchStone(stone.uid, { color: e.target.value })} className={miniCls}>
            <option value="">—</option>
            {STONE_COLORS.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </Field>
        {stone.role === 'MAIN' && (
          <>
            <Field label="Cut (optional)">
              <select value={stone.cut} onChange={e => qb.patchStone(stone.uid, { cut: e.target.value })} className={miniCls}>
                <option value="">—</option>
                {STONE_CUTS.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </Field>
            <Field label="Clarity (optional)">
              <select value={stone.clarity} onChange={e => qb.patchStone(stone.uid, { clarity: e.target.value })} className={miniCls}>
                <option value="">—</option>
                {STONE_CLARITIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </Field>
          </>
        )}
        {/* Grouped so it's unmistakable these two overrides are related
            (price and setting fee) yet independent of each other — the
            live total at the bottom proves it. Cost per carat is available
            for both custom and preset sizes: it's always $/ct × carats. */}
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/60 p-3 md:col-span-2">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">Pricing overrides</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Cost per carat" hint={needsTypedPrice ? '(required — size/cut not in the system; the total is calculated automatically)' : `(optional — overrides the ${money(pricePerCarat)}/ct looked up for this size)`} hintError={needsTypedPrice}>
              <input type="number" min={0} step="0.01" value={stone.manualPricePerCarat}
                placeholder={needsTypedPrice ? 'e.g. 1500 per carat' : `Default — ${money(pricePerCarat)}/ct`}
                onChange={e => qb.onStoneManualPricePerCaratChange(stone.uid, e.target.value)}
                className={`${miniCls} ${needsTypedPrice && stone.manualPricePerCarat.trim() === '' ? 'border-rose-300' : ''}`} />
              {caratsNum > 0 && (
                <p className="text-[11px] text-slate-500">
                  = {money(stoneCost)} total ({caratsNum} ct × {money(stone.manualPricePerCarat.trim() !== '' ? qb.parseNum(stone.manualPricePerCarat) : pricePerCarat)}/ct)
                </p>
              )}
            </Field>
            <Field label="Custom setting fee (optional)">
              <input type="text" inputMode="decimal" value={stone.setterFeeOverride}
                placeholder={`Default — $${qb.config.setterMap[stone.setterType]?.fee ?? 0}`}
                onChange={e => qb.patchStone(stone.uid, { setterFeeOverride: e.target.value })}
                className={miniCls} />
            </Field>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-xl bg-white px-3 py-2 text-[11px] text-slate-500">
            <span>
              Stone <strong className="text-slate-700">{money(stoneCost)}</strong>
              {' + '}
              Setting <strong className="text-slate-700">{money(stoneLabor)}</strong>
              <span className="text-slate-400"> ({amountNum} × {money(stoneSetterFee)})</span>
            </span>
            <span className="font-semibold text-slate-900">= {money(stoneTotal)}</span>
          </div>
        </div>
        {stone.role === 'MAIN' && (
          <Field label="Markup for this stone" hint="(required)" hintError={!(Number(stone.markup) > 0)} wide>
            <input type="text" inputMode="decimal" value={stone.markup} placeholder={String(qb.parsedMarkup)} onChange={e => qb.patchStone(stone.uid, { markup: e.target.value })}
              className={`${miniCls} ${!(Number(stone.markup) > 0) ? 'border-rose-300' : ''}`} />
          </Field>
        )}
        {stone.role !== 'MELEE' && (
          <div className="space-y-1 md:col-span-2">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">Lab report (optional)</label>
              {verify ? (
                <a href={verify.url} target="_blank" rel="noopener noreferrer"
                  title={`Opens ${verify.lab}'s official report check in a new tab`}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-bold no-underline shadow-sm transition hover:shadow ${verify.valid ? 'border-emerald-300 bg-emerald-50 text-emerald-700 hover:border-emerald-400 hover:bg-emerald-100' : 'border-rose-300 bg-rose-50 text-rose-700 hover:border-rose-400 hover:bg-rose-100'}`}>
                  {verify.valid ? `Verify on ${verify.lab}` : `Check ${verify.lab} #`}
                  <ExternalLink className="h-3 w-3 opacity-80" />
                </a>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-400">Verify</span>
              )}
            </div>
            <input type="text" value={stone.labReport} placeholder="e.g. IGI 759502426 or GIA 1234567890" onChange={e => qb.patchStone(stone.uid, { labReport: e.target.value })} className={miniCls} />
          </div>
        )}
      </div>

      <div className="mt-3 flex items-center justify-end pl-2">
        <button type="button" onClick={() => stone.stoneTypeChosen && qb.collapseStone(stone.uid)}
          disabled={!stone.stoneTypeChosen} title={stone.stoneTypeChosen ? undefined : 'Choose Natural or Lab first'}
          className={`inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r ${m.bar} px-4 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40`}>
          <Check className="h-3.5 w-3.5" /> Done
        </button>
      </div>

      <StoneTypeCompareDialog
        open={compareOpen}
        comparison={compareData}
        current={stone.stoneType}
        carats={caratsNum}
        title={`${m.label} stone #${index + 1}`}
        sizeKey={stone.sizeKey}
        onCreatedLabSize={() => qb.config.refresh()}
        onPick={t => qb.patchStone(stone.uid, { stoneType: t })}
        onClose={() => setCompareOpen(false)}
      />
    </div>
  )
}

const miniCls = 'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-400'

function Field({ label, hint, hintError, wide, children }: { label: string; hint?: string; hintError?: boolean; wide?: boolean; children: React.ReactNode }) {
  return (
    <div className={`space-y-1 ${wide ? 'md:col-span-2' : ''}`}>
      <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">
        {label}{hint && <span className={`ml-1 font-normal normal-case ${hintError ? 'text-rose-500' : 'text-slate-400'}`}>{hint}</span>}
      </label>
      {children}
    </div>
  )
}

function CustomerStones({ qb }: { qb: QuoteBuilderState }) {
  return (
    <div className="rounded-2xl border border-slate-100 p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-100 text-rose-700"><User className="h-4 w-4" /></span>
          <div>
            <p className="text-sm font-semibold text-slate-900">Customer stones <span className="ml-1 rounded-full bg-rose-100 px-1.5 py-0.5 text-[10px] font-semibold text-rose-900">{qb.customerStones.length}</span></p>
            <p className="text-xs text-slate-500">Client brings the stone — we charge setting labor only.</p>
          </div>
        </div>
        <button type="button" onClick={qb.addCustomerStone} className="rounded-full bg-gradient-to-r from-rose-500 to-pink-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:opacity-90">+ Add</button>
      </div>
      {qb.customerStones.length > 0 && (
        <div className="mt-3 space-y-3">
          {qb.customerStones.map((cs, idx) => {
            const feeOverride = cs.setterFeeOverride.trim()
            const fee = feeOverride !== '' ? qb.parseNum(feeOverride) : (qb.config.setterMap[cs.setterType]?.fee ?? 0)
            const qty = qb.parseNum(cs.quantity || '1') || 1
            return (
              <div key={cs.uid} className="rounded-2xl border border-rose-100 bg-rose-50/30 p-4">
                <div className="mb-3 flex items-center justify-between">
                  <span className="rounded-full bg-rose-100 px-2.5 py-1 text-xs font-semibold text-rose-900">Customer stone #{idx + 1}</span>
                  <button type="button" onClick={() => qb.removeCustomerStone(cs.uid)} className="text-slate-400 hover:text-rose-600"><X className="h-4 w-4" /></button>
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  <Field label="Type of stone">
                    <select value={cs.gemstoneId} onChange={e => qb.patchCustomerStone(cs.uid, { gemstoneId: e.target.value })} className={miniCls}>
                      {qb.gemstones.length === 0 && <option value="">No gemstones loaded</option>}
                      {qb.gemstones.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
                    </select>
                  </Field>
                  <Field label="Type of setting">
                    <select value={cs.setterType} onChange={e => qb.patchCustomerStone(cs.uid, { setterType: e.target.value })} className={miniCls}>
                      {qb.customerSetters.map(s => <option key={s.typeKey} value={s.typeKey}>{s.label} — ${s.fee}</option>)}
                    </select>
                  </Field>
                  <Field label="Custom setting fee (optional)">
                    <input type="text" inputMode="decimal" value={cs.setterFeeOverride}
                      placeholder={`Default — $${qb.config.setterMap[cs.setterType]?.fee ?? 0}`}
                      onChange={e => qb.patchCustomerStone(cs.uid, { setterFeeOverride: e.target.value })}
                      className={miniCls} />
                  </Field>
                  <Field label="Size">
                    <input type="text" value={cs.size} placeholder="e.g. 6×4 mm oval" onChange={e => qb.patchCustomerStone(cs.uid, { size: e.target.value })} className={miniCls} />
                  </Field>
                  <Field label="Quantity">
                    <input type="number" min={1} step={1} value={cs.quantity} onChange={e => qb.patchCustomerStone(cs.uid, { quantity: e.target.value })} className={miniCls} />
                  </Field>
                </div>
                <p className="mt-2 text-xs text-slate-500">Setting <strong className="text-slate-900">{money(qty * fee)}</strong> ({qty} × ${fee})</p>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

// ── EMKAY Gemstones Catalog picker ──────────────────────────────────────────
// Live search over EMKAY's real inventory (emkaygemstones.com). Selecting a
// stone snapshots it into the quote as an EmkayStoneRow — the shop buys this
// stone from EMKAY, unlike Customer Stones where the client brings their own.
function EmkayCatalogSection({ qb }: { qb: QuoteBuilderState }) {
  const [open, setOpen] = useState(false)
  const [configured, setConfigured] = useState<boolean | null>(null)
  const [categories, setCategories] = useState<EmkayCategory[]>([])
  const [categoryId, setCategoryId] = useState('')
  const [searchText, setSearchText] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [page, setPage] = useState(0)
  const [results, setResults] = useState<EmkayCatalogProduct[]>([])
  const [totalPages, setTotalPages] = useState(0)
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open || configured !== null) return
    emkayService.status().then(setConfigured).catch(() => setConfigured(false))
    emkayService.categories().then(setCategories).catch(() => setCategories([]))
  }, [open, configured])

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchText.trim()), 400)
    return () => clearTimeout(t)
  }, [searchText])

  useEffect(() => { setPage(0) }, [debouncedSearch, categoryId])

  useEffect(() => {
    if (!open || configured !== true) return
    let cancelled = false
    setLoading(true)
    setError(null)
    emkayService.browse({ search: debouncedSearch, categoryId: categoryId || undefined, page, size: 12 })
      .then(res => {
        if (cancelled) return
        setResults(res.items)
        setTotalPages(res.totalPages)
        setTotal(res.total)
      })
      .catch(() => { if (!cancelled) setError('Could not load the EMKAY catalog. Try again.') })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [open, configured, debouncedSearch, categoryId, page])

  return (
    <div className="rounded-2xl border border-amber-100 p-4">
      <div className="flex items-center justify-between gap-2">
        <button type="button" onClick={() => setOpen(o => !o)} className="flex min-w-0 flex-1 items-center gap-2 text-left">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-100 text-amber-700"><Gem className="h-4 w-4" /></span>
          <div>
            <p className="text-sm font-semibold text-slate-900">
              EMKAY Catalog <span className="ml-1 rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-900">{qb.emkayStones.length}</span>
            </p>
            <p className="text-xs text-slate-500">Real stones from EMKAY Gemstones — shop buys these directly.</p>
          </div>
          {open ? <ChevronUp className="ml-auto h-4 w-4 shrink-0 text-slate-400" /> : <ChevronDown className="ml-auto h-4 w-4 shrink-0 text-slate-400" />}
        </button>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-100 px-3 py-1.5 text-xs font-semibold text-amber-900 shadow-sm transition hover:bg-amber-200"
        >
          <Plus className="h-3.5 w-3.5" /> Add
        </button>
      </div>

      {qb.emkayStones.length > 0 && (
        <div className="mt-3 space-y-3">
          {qb.emkayStones.map((es, idx) => (
            <div key={es.uid} className="relative overflow-hidden rounded-2xl border border-amber-200 bg-amber-50/30 p-4">
              <span className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-amber-400 to-amber-600" aria-hidden />
              <div className="flex gap-3 pl-2">
                {es.imageUrl && (
                  <img src={es.imageUrl} alt={es.name} className="h-16 w-16 shrink-0 rounded-xl object-cover" />
                )}
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-amber-900">
                      From EMKAY · #{idx + 1}
                    </span>
                    <button type="button" onClick={() => qb.removeEmkayStone(es.uid)} className="text-slate-400 hover:text-rose-600"><X className="h-4 w-4" /></button>
                  </div>
                  <p className="truncate text-sm font-semibold text-slate-900">{es.name}</p>
                  <p className="text-xs text-slate-500">
                    {[es.model, es.shape, es.caratWeight ? `${es.caratWeight} ct` : null, es.countryOfOrigin].filter(Boolean).join(' · ') || '—'}
                  </p>
                  {es.href && (
                    <a href={es.href} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 hover:text-amber-800">
                      View on emkaygemstones.com <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    <Field label="Quantity">
                      <input type="number" min={1} step={1} value={es.quantity} onChange={e => qb.patchEmkayStone(es.uid, { quantity: e.target.value })} className={miniCls} />
                    </Field>
                    <Field label="Type of setting">
                      <select value={es.setterType} onChange={e => qb.patchEmkayStone(es.uid, { setterType: e.target.value })} className={miniCls}>
                        {qb.config.setters.map(s => <option key={s.typeKey} value={s.typeKey}>{s.label} — ${s.fee}</option>)}
                      </select>
                    </Field>
                    <Field label="Price each">
                      <input type="number" min={0} step={0.01} value={es.priceUsd}
                        onChange={e => qb.patchEmkayStone(es.uid, { priceUsd: Number(e.target.value) || 0 })}
                        className={miniCls} />
                    </Field>
                    <Field label="Custom setting fee (optional)" hint="(independent of this price)">
                      <input type="text" inputMode="decimal" value={es.setterFeeOverride}
                        placeholder={`Default — $${qb.config.setterMap[es.setterType]?.fee ?? 0}`}
                        onChange={e => qb.patchEmkayStone(es.uid, { setterFeeOverride: e.target.value })}
                        className={miniCls} />
                    </Field>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {open && (
        <div className="mt-4 space-y-3 border-t border-amber-100 pt-4">
          {configured === false && (
            <p className="rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-500">
              EMKAY catalog isn't connected yet — set EMKAY_API_KEY on the backend to enable this panel.
            </p>
          )}
          {configured === true && (
            <>
              <div className="flex flex-col gap-2 sm:flex-row">
                <select value={categoryId} onChange={e => setCategoryId(e.target.value)} className={`${miniCls} sm:w-56`}>
                  <option value="">All categories</option>
                  {categories.map(c => <option key={c.categoryId} value={c.categoryId}>{c.name ?? c.categoryId}</option>)}
                </select>
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={searchText}
                    onChange={e => setSearchText(e.target.value)}
                    placeholder="Search by name, shape, type, origin…"
                    className={`${miniCls} pl-9`}
                  />
                </div>
              </div>

              {error && <p className="text-xs text-rose-600">{error}</p>}
              {loading && <p className="text-xs text-slate-400">Loading EMKAY catalog…</p>}

              {!loading && results.length === 0 && !error && (
                <p className="text-xs text-slate-400">No stones match your search.</p>
              )}

              {results.length > 0 && (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {results.map(p => (
                    <button
                      type="button"
                      key={p.productId}
                      onClick={() => qb.addEmkayStone(p)}
                      className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-left shadow-sm transition hover:border-amber-300 hover:shadow-md"
                    >
                      {p.imageUrl && (
                        <img src={p.imageUrl} alt={p.name ?? p.model ?? ''} className="h-32 w-full object-cover" />
                      )}
                      <div className="space-y-1 p-3">
                        <p className="truncate text-xs font-semibold text-slate-900">{p.name ?? p.model}</p>
                        <p className="truncate text-[11px] text-slate-500">
                          {[p.shape, p.caratWeight ? `${p.caratWeight} ct` : null, p.countryOfOrigin].filter(Boolean).join(' · ') || '—'}
                        </p>
                        <div className="flex items-center justify-between gap-2 pt-1">
                          <p className="text-sm font-bold text-amber-700">{p.price != null ? money(p.price) : '—'}</p>
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-gradient-to-r from-amber-500 to-amber-600 px-2.5 py-1 text-[10px] font-semibold text-white shadow-sm">
                            + Add
                          </span>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {totalPages > 1 && (
                <div className="flex items-center justify-between gap-3 rounded-2xl bg-slate-50 px-4 py-3">
                  <span className="text-xs text-slate-500">{total} stones total</span>
                  <div className="flex items-center gap-3">
                    <button type="button" disabled={page <= 0} onClick={() => setPage(p => Math.max(0, p - 1))}
                      className="inline-flex items-center gap-1 rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-amber-400 hover:text-amber-700 disabled:opacity-40 disabled:hover:border-slate-300 disabled:hover:text-slate-700">
                      <ChevronDown className="h-4 w-4 rotate-90" /> Prev
                    </button>
                    <span className="text-sm font-semibold text-slate-700">Page {page + 1} / {totalPages}</span>
                    <button type="button" disabled={page >= totalPages - 1} onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
                      className="inline-flex items-center gap-1 rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-amber-400 hover:text-amber-700 disabled:opacity-40 disabled:hover:border-slate-300 disabled:hover:text-slate-700">
                      Next <ChevronDown className="h-4 w-4 -rotate-90" />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}

// ── Step 4: Pricing ─────────────────────────────────────────────────────────
function StepPricing({ qb }: { qb: QuoteBuilderState }) {
  return (
    <SectionCard title="Finishing & pricing" subtitle="Engraving, extras, markup, discount and tax." icon={CircleDollarSign}>
      <div className="space-y-6">
        <div>
          <div className="flex items-baseline justify-between">
            <label className={labelCls}>Hand Engraving (milgrain)</label>
            <span className="text-sm font-bold text-slate-900">{qb.engravingFee > 0 ? money(qb.engravingFee) : 'None'}</span>
          </div>
          <input type="range" min={qb.engravingBounds.min} max={qb.engravingBounds.max} step={qb.engravingBounds.step}
            value={Math.min(qb.engravingBounds.max, Math.max(qb.engravingBounds.min, qb.engravingFee))}
            onChange={e => qb.setEngravingFee(Number(e.target.value))} className="w-full accent-slate-900" />
          <div className="flex justify-between text-[11px] text-slate-400"><span>${qb.engravingBounds.min}</span><span>$0 = none</span><span>${qb.engravingBounds.max}</span></div>
        </div>

        <div>
          <label className={labelCls}>Extra costs</label>
          <input type="number" min={0} step={1} value={qb.extraCosts || ''} placeholder="0" onChange={e => qb.setExtraCosts(Number(e.target.value) || 0)} className={inputCls} />
        </div>

        <div>
          <label className={labelCls}>Retail markup</label>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[140px] flex-1">
              <input type="text" inputMode="decimal" value={qb.markupText} placeholder={String(DEFAULT_MARKUP)} onChange={e => qb.setMarkupText(e.target.value)} className={`${inputCls} pr-9`} />
              <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-400">×</span>
            </div>
            {MARKUP_PRESETS.map(p => (
              <button key={p} type="button" onClick={() => qb.setMarkupText(String(p))} className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${qb.parsedMarkup === p ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>{p}×</button>
            ))}
          </div>
        </div>

        <div>
          <label className={labelCls}>Customer discount</label>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[140px] flex-1">
              <input type="text" inputMode="decimal" value={qb.discountText} placeholder="0" onChange={e => qb.setDiscountText(e.target.value)} className={`${inputCls} pr-9`} />
              <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-400">%</span>
            </div>
            <button type="button" onClick={() => qb.setDiscountText('')} className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${qb.parsedDiscount === 0 ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>None</button>
            {DISCOUNT_PRESETS.map(p => (
              <button key={p} type="button" onClick={() => qb.setDiscountText(String(p))} className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${qb.parsedDiscount === p ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>{p}%</button>
            ))}
          </div>
          <div className="mt-2 rounded-2xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
            Every quote is saved as Pending and must be approved with the Approve button.
          </div>
        </div>

        <div>
          <label className={labelCls}>Sales tax (7.75%)</label>
          <button type="button" role="switch" aria-checked={qb.applyTaxes} onClick={() => qb.setApplyTaxes(!qb.applyTaxes)}
            className={`flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-sm font-medium transition ${qb.applyTaxes ? 'border-emerald-300 bg-emerald-50 text-emerald-800' : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300'}`}>
            <span>{qb.applyTaxes ? 'Including 7.75% sales tax' : 'No sales tax'}</span>
            <span className={`relative inline-flex h-5 w-9 items-center rounded-full transition ${qb.applyTaxes ? 'bg-emerald-500' : 'bg-slate-300'}`}>
              <span className={`inline-block h-4 w-4 rounded-full bg-white shadow transition ${qb.applyTaxes ? 'translate-x-4' : 'translate-x-0.5'}`} />
            </span>
          </button>
        </div>
      </div>
    </SectionCard>
  )
}

// ── Step 5: Review ──────────────────────────────────────────────────────────
function StepReview({ qb }: { qb: QuoteBuilderState }) {
  const p = qb.pricing
  return (
    <SectionCard title="Review & create" subtitle="Confirm everything, then create the quote." icon={Check}>
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <ReviewItem label="Title" value={qb.quoteTitle || '—'} />
          <ReviewItem label="Client" value={qb.client ? `${qb.client.name}${qb.client.surname ? ' ' + qb.client.surname : ''}` : '—'} />
          <ReviewItem label="Piece" value={qb.jewelryTypeLabel} />
          <ReviewItem label="Metal" value={qb.selectedMetalConfig.label} />
          <ReviewItem label="CAD & time" value={qb.ringLaborLabel || '—'} />
          <ReviewItem label="Stones" value={`${p.totalAmount} supplied · ${p.customerStoneCount} customer · ${p.emkayStoneCount} EMKAY · ${p.totalCarats} ct`} />
        </div>

        {(qb.fieldErrors.title || qb.fieldErrors.client) && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            Complete the required fields: {[qb.fieldErrors.title && 'title', qb.fieldErrors.client && 'client'].filter(Boolean).join(', ')}.
          </div>
        )}

        {qb.savedQuote?.publicToken && (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">Share link ready</p>
            <p className="mt-1 truncate font-mono text-sm text-slate-900">{publicQuoteUrl(qb.savedQuote.publicToken)}</p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <CopyShareLinkButton token={qb.savedQuote.publicToken} iconOnly={false} />
              <OpenQuoteButton token={qb.savedQuote.publicToken} />
            </div>
          </div>
        )}

        <MarketComparisonPanel
          jewelryType={qb.jewelryType}
          metalKey={qb.selectedMetal}
          myPrice={qb.customerPrice}
          clientId={qb.client?.id}
          clientName={qb.client ? `${qb.client.name}${qb.client.surname ? ' ' + qb.client.surname : ''}` : null}
          stoneType={qb.stones.length > 0 ? 'diamond' : null}
        />
      </div>
    </SectionCard>
  )
}

// Internal-only notes + a photo gallery for conversation screenshots and
// references — never shown to the client (unlike the customer-facing notes
// and reference photo collected in Step 1).
function InternalAttachments({ qb }: { qb: QuoteBuilderState }) {
  return (
    <SectionCard title="Internal notes & attachments" subtitle="Conversation screenshots, references — never shown to the client." icon={ImagePlus}>
      <div className="space-y-4">
        <div>
          <label className={labelCls}>Internal notes <span className="font-normal normal-case text-slate-400">(optional)</span></label>
          <textarea rows={4} value={qb.internalNotes} onChange={e => qb.setInternalNotes(e.target.value)}
            placeholder="Customer preferences, follow-up reminders, context for your records. Never shown to the client."
            className={`${inputCls} resize-y`} />
        </div>

        <input ref={qb.attachmentInputRef} id="wz-attachment-files" type="file" accept="image/*" multiple onChange={qb.handleAttachmentsChange} className="hidden" />
        <input ref={qb.attachmentCameraRef} id="wz-attachment-camera" type="file" accept="image/*" capture="environment" onChange={qb.handleAttachmentsChange} className="hidden" />
        <div className="grid gap-2 sm:grid-cols-2">
          <label htmlFor="wz-attachment-camera" className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-500 transition hover:border-slate-400 hover:bg-white sm:hidden">
            <Camera className="h-4 w-4 shrink-0 text-slate-400" /> Take photo
          </label>
          <label htmlFor="wz-attachment-files" className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-500 transition hover:border-slate-400 hover:bg-white sm:col-span-2">
            <ImagePlus className="h-4 w-4 shrink-0 text-slate-400" /> Add photos (multiple allowed)
          </label>
        </div>

        {qb.attachments.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 px-4 py-3 text-xs text-slate-400">No attachments yet.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {qb.attachments.map((a, idx) => (
              <div key={a.uid} className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <img src={a.photo} alt={`Attachment ${idx + 1}`} className="max-h-48 w-full object-cover" />
                <button type="button" onClick={() => qb.removeAttachment(a.uid)} aria-label="Remove attachment"
                  className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-sm transition hover:bg-black/80">
                  <X className="h-3.5 w-3.5" />
                </button>
                <div className="space-y-1.5 p-3">
                  <input type="text" value={a.caption} onChange={e => qb.patchAttachment(a.uid, { caption: e.target.value })}
                    placeholder="Optional caption (e.g. WhatsApp Apr 15 — switch to sapphires)"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 outline-none focus:border-slate-400 focus:bg-white" />
                  <p className="text-[10px] text-slate-400">Added {new Date(a.createdAt).toLocaleString()}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </SectionCard>
  )
}

function ReviewItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-slate-50 px-4 py-3">
      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">{label}</p>
      <p className="mt-0.5 truncate text-sm font-semibold text-slate-900">{value}</p>
    </div>
  )
}

// ── Live price summary (sticky) ─────────────────────────────────────────────
function PriceSummary({ qb }: { qb: QuoteBuilderState }) {
  const p = qb.pricing
  const mk = qb.parsedMarkup
  // MAIN stones with their own markup are priced at that rate, so these
  // lines' retail isn't a flat cost × mk; every other line is.
  const diamondRetail = (p.diamondCost - qb.customMainCostRaw) * mk + qb.customMainCostMarkedUp
  const settingRetail = (p.settingFee - qb.customMainLaborRaw) * mk + qb.customMainLaborMarkedUp
  // [label, cost, retail] — retail shows the selected markup applied per line.
  // RN rings use a dedicated wording (per Fabiola): MATERIAL/Labor, with setting
  // labor and the supplied diamonds split out and the diamond type spelled out.
  // The manual flow keeps its original labels untouched.
  const lines: Array<[string, number, number]> = qb.rnMode
    ? [
        [`MATERIAL: ${qb.selectedMetalConfig.label}`, p.materialCost, p.materialCost * mk],
        ['Labor', p.ringLaborFee, p.ringLaborFee * mk],
        ['Setting labor', p.settingFee, p.settingFee * mk],
        [`Supplied diamonds by us — ${qb.rnStoneType === 'lab-grown' ? 'Lab-grown' : 'Natural'} (${p.totalAmount} · ${p.totalCarats} ct)`, p.diamondCost, diamondRetail],
        ...(qb.emkayStones.length > 0 ? [[`EMKAY stones (${p.emkayStoneCount})`, p.emkayCost + p.emkaySettingFee, (p.emkayCost + p.emkaySettingFee) * mk] as [string, number, number]] : []),
        ['Hand engraving', p.engravingFee, p.engravingFee * mk],
        ['Extra costs', qb.extraCosts, qb.extraCosts * mk],
      ]
    : [
        ['Material reference', p.materialCost, p.materialCost * mk],
        ["CAD design & Jeweler's time", p.ringLaborFee, p.ringLaborFee * mk],
        // Cost per carat total = stone cost for the in-house MAIN/SIDE/MELEE
        // stones (we buy them), no setting labor.
        [`Cost per carat total (${p.totalAmount} stones · ${p.totalCarats} ct)`, p.diamondCost, diamondRetail],
        // Custom setting fee total = the setting labor for those same
        // stones, separate from the stone cost above.
        [`Custom setting fee total (${p.totalAmount} stones)`, p.settingFee, settingRetail],
        ...(qb.customerStones.length > 0 ? [[`Customer diamonds (${p.customerStoneCount})`, p.customerSettingFee, p.customerSettingFee * mk] as [string, number, number]] : []),
        ...(qb.emkayStones.length > 0 ? [[`EMKAY stones (${p.emkayStoneCount})`, p.emkayCost + p.emkaySettingFee, (p.emkayCost + p.emkaySettingFee) * mk] as [string, number, number]] : []),
        ['Hand engraving', p.engravingFee, p.engravingFee * mk],
        ['Extra costs', qb.extraCosts, qb.extraCosts * mk],
      ]
  return (
    <Card className="rounded-[30px] border border-slate-200 bg-white shadow-[0_20px_60px_rgba(15,23,42,0.18)] xl:sticky xl:top-24">
      <CardContent className="space-y-4 p-6">
        <div className="rounded-2xl p-5 text-white" style={{ backgroundColor: 'var(--theme-primary)' }}>
          <div className="flex items-start justify-between gap-2">
            <p className="text-xs uppercase tracking-[0.18em] text-amber-300">Customer price</p>
            <button type="button" onClick={() => qb.setEditingOverride(!qb.editingOverride)}
              className={`rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider transition ${qb.editingOverride ? 'bg-white text-slate-900' : 'bg-white/10 text-amber-200 hover:bg-white/20'}`}>
              {qb.editingOverride ? 'Close' : (qb.parsedOverride != null ? 'Edit override' : 'Edit total')}
            </button>
          </div>
          <p className="mt-2 text-4xl font-semibold tracking-tight">{money(qb.customerPrice)}</p>
          <p className="mt-1 text-[11px] font-medium uppercase tracking-wider text-amber-200/90">
            {qb.parsedOverride != null ? 'Custom total — markup/discount/tax bypassed' : `${qb.parsedMarkup}×${qb.parsedDiscount > 0 ? `, −${qb.parsedDiscount}%` : ''}${qb.applyTaxes ? ', +7.75% tax' : ''}`}
          </p>
          <div className="mt-3 flex items-baseline justify-between rounded-xl bg-black/20 px-3 py-2">
            <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">Our cost</span>
            <span className="text-lg font-semibold text-white">{money(p.total)}</span>
          </div>
          {qb.parsedDiscount > 0 && qb.parsedOverride == null && (
            <p className="mt-1 text-xs text-emerald-300/90">Discount −{money(qb.discountAmount)} ({qb.parsedDiscount}% off)</p>
          )}
          {qb.parsedOverride != null && qb.customerPriceOverrideReason.trim() !== '' && (
            <p className="mt-1 text-[11px] text-amber-200/80">Reason: <span className="text-white">{qb.customerPriceOverrideReason}</span></p>
          )}
          {qb.editingOverride && (
            <div className="mt-3 space-y-2 rounded-xl border border-white/15 bg-black/20 p-3">
              <div className="space-y-1">
                <label className="text-[10px] font-semibold uppercase tracking-wider text-amber-200/90">
                  Custom customer total <span className="font-normal normal-case text-slate-300">(empty = computed price)</span>
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-400">$</span>
                  <input type="text" inputMode="decimal" value={qb.customerPriceOverrideText}
                    placeholder={qb.computedCustomerPrice.toFixed(2)}
                    onChange={e => { qb.setCustomerPriceOverrideText(e.target.value); qb.setOverrideError(null) }}
                    className="w-full rounded-lg border border-white/20 bg-white/10 px-3 py-2 pl-7 text-sm text-white placeholder:text-slate-400 outline-none focus:border-amber-300" />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-semibold uppercase tracking-wider text-amber-200/90">
                  Reason {qb.parsedOverride != null && <span className="text-rose-300">(required)</span>}
                </label>
                <textarea rows={2} value={qb.customerPriceOverrideReason}
                  onChange={e => { qb.setCustomerPriceOverrideReason(e.target.value); qb.setOverrideError(null) }}
                  placeholder="e.g. Matched competitor quote, goodwill discount, rounded for cash deal…"
                  className="w-full resize-y rounded-lg border border-white/20 bg-white/10 px-3 py-2 text-sm text-white placeholder:text-slate-400 outline-none focus:border-amber-300" />
              </div>
              {qb.overrideError && <p className="text-[11px] font-medium text-rose-300">{qb.overrideError}</p>}
              <div className="flex items-center gap-2 pt-1">
                <button type="button"
                  onClick={() => { qb.setCustomerPriceOverrideText(''); qb.setCustomerPriceOverrideReason(''); qb.setOverrideError(null) }}
                  className="rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold text-slate-200 transition hover:bg-white/20">
                  Clear override
                </button>
                <button type="button" onClick={() => qb.setCustomerPriceOverrideText(String(Math.round(qb.customerPrice)))}
                  className="rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold text-slate-200 transition hover:bg-white/20">
                  Round
                </button>
                <button type="button"
                  onClick={() => {
                    if (qb.customerPriceOverrideText.trim() !== '' && qb.customerPriceOverrideReason.trim() === '') {
                      qb.setOverrideError('Please type a short reason for the override.')
                      return
                    }
                    qb.setOverrideError(null)
                    qb.setEditingOverride(false)
                  }}
                  className="ml-auto rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-slate-900 transition hover:bg-amber-100">
                  Apply
                </button>
              </div>
            </div>
          )}
        </div>
        <div className="space-y-2 text-sm">
          {/* Each line shows cost → retail so the selected markup is visibly
              applied to every component (engraving included). */}
          <div className="flex items-center justify-between gap-3 px-4 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            <span>Item</span>
            <div className="flex shrink-0 items-center gap-2">
              <span className="w-16 text-right">Cost</span>
              <span className="w-9 text-center">×{mk}</span>
              <span className="w-20 text-right text-slate-500">Customer</span>
            </div>
          </div>
          {lines.map(([label, cost, retail]) => (
            <div key={label} className="flex items-center justify-between gap-3 rounded-2xl bg-slate-50 px-4 py-2.5">
              <span className="min-w-0 flex-1 text-slate-500">{label}</span>
              <div className="flex shrink-0 items-center gap-2 text-right">
                <span className="w-16 text-right text-xs tabular-nums text-slate-400">{money(cost)}</span>
                <span className="w-9 rounded-full bg-slate-200 py-0.5 text-center text-[10px] font-semibold text-slate-600">×{mk}</span>
                <span className="w-20 text-right font-semibold tabular-nums text-slate-900">{money(retail)}</span>
              </div>
            </div>
          ))}
          <p className="px-1 text-[11px] text-slate-400">
            Every line is multiplied by the selected <strong className="text-slate-600">{mk}×</strong> markup — engraving included.
            {qb.parsedDiscount > 0 || qb.applyTaxes ? ' Discount/tax are applied to the customer total above.' : ''}
          </p>
        </div>
      </CardContent>
    </Card>
  )
}

function WizardToast({ quote, onClose }: { quote: { id: string; title: string; total: number; publicToken: string | null }; onClose: () => void }) {
  const navigate = useNavigate()
  const hasLink = !!quote.publicToken
  return (
    <Toast
      title="Quote created!"
      description={`${quote.title} · ${money(quote.total)}${hasLink ? ' · share link ready' : ''}`}
      actionLabel={hasLink ? 'Copy share link' : 'View quotes →'}
      onAction={async () => {
        if (hasLink && quote.publicToken) await copyToClipboard(publicQuoteUrl(quote.publicToken))
        else navigate('/quotes-list')
      }}
      secondaryActionLabel={hasLink ? '↗ Open quote' : undefined}
      onSecondaryAction={hasLink && quote.publicToken
        ? () => window.open(publicQuoteUrl(quote.publicToken!), '_blank', 'noopener,noreferrer')
        : undefined}
      onClose={onClose}
    />
  )
}
