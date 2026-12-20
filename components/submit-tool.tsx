'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { CheckCircle2, X } from 'lucide-react'
import type { Category } from '@/lib/types'
import { CATEGORY_GROUPS } from '@/lib/types'
import {
  SUBMISSION_PRICING,
  TAGLINE_MAX,
  validateSubmission,
  type FieldErrors,
  type SubmissionInput,
} from '@/lib/submissions'
import { cn } from '@/lib/utils'

// One submit popup for the whole site. Every "Submit a tool" entry point
// (header, mega menu, mobile menu, footer card, About, empty search)
// opens this instead of a mailto. Submissions land in the dashboard
// Submissions tab as pending; nothing is published without review.

const SubmitContext = createContext<{ openSubmit: () => void }>({ openSubmit: () => {} })

export function useSubmitTool() {
  return useContext(SubmitContext)
}

/** Button that opens the submit popup, styled by the caller. */
export function SubmitToolButton({
  className,
  children,
  onOpen,
}: {
  className?: string
  children: ReactNode
  onOpen?: () => void
}) {
  const { openSubmit } = useSubmitTool()
  return (
    <button
      type="button"
      data-ga-event="submit_tool_click"
      className={className}
      onClick={() => {
        onOpen?.()
        openSubmit()
      }}
    >
      {children}
    </button>
  )
}

const inputCls =
  'h-11 w-full rounded-md border bg-background px-3 text-base outline-none transition-colors placeholder:text-muted-foreground focus:border-brand focus:ring-4 focus:ring-brand/20 md:h-10 md:text-sm'
const labelCls = 'mb-1.5 block text-sm font-medium'
const errorCls = 'mt-1.5 text-sm text-red-600 dark:text-red-400'

type FormState = Required<SubmissionInput> & { company: string }

const EMPTY: FormState = {
  name: '',
  url: '',
  category: '',
  pricing: 'Free',
  tagline: '',
  description: '',
  submitterEmail: '',
  tags: '',
  company: '',
}

export function SubmitToolProvider({
  categories,
  children,
}: {
  categories: Category[]
  children: ReactNode
}) {
  const [open, setOpen] = useState(false)
  const returnFocusRef = useRef<HTMLElement | null>(null)

  const openSubmit = useCallback(() => {
    returnFocusRef.current = document.activeElement as HTMLElement | null
    setOpen(true)
  }, [])

  const close = useCallback(() => {
    setOpen(false)
    returnFocusRef.current?.focus?.()
  }, [])

  // Old links point at /#submit — landing there (or clicking such a link
  // anywhere) opens the popup instead of scrolling to the footer card.
  useEffect(() => {
    function checkHash() {
      if (window.location.hash === '#submit') openSubmit()
    }
    checkHash()
    window.addEventListener('hashchange', checkHash)
    return () => window.removeEventListener('hashchange', checkHash)
  }, [openSubmit])

  return (
    <SubmitContext.Provider value={{ openSubmit }}>
      {children}
      {open && <SubmitToolModal categories={categories} onClose={close} />}
    </SubmitContext.Provider>
  )
}

function SubmitToolModal({ categories, onClose }: { categories: Category[]; onClose: () => void }) {
  const [form, setForm] = useState<FormState>(EMPTY)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [state, setState] = useState<'idle' | 'sending' | 'done'>('idle')
  const [formError, setFormError] = useState<string | null>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const firstFieldRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    firstFieldRef.current?.focus()
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
      if (event.key === 'Tab' && panelRef.current) {
        // Keep tabbing inside the popup.
        const focusables = panelRef.current.querySelectorAll<HTMLElement>(
          'button, input, select, textarea, a[href], [tabindex]:not([tabindex="-1"])',
        )
        const list = [...focusables].filter((el) => !el.hasAttribute('disabled'))
        if (list.length === 0) return
        const first = list[0]
        const last = list[list.length - 1]
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first.focus()
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [onClose])

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }))
    setErrors((current) => ({ ...current, [key]: undefined }))
    setFormError(null)
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault()
    const result = validateSubmission(
      { ...form },
      categories.map((c) => c.slug),
    )
    if (!result.ok) {
      setErrors(result.errors)
      return
    }
    setState('sending')
    setFormError(null)
    try {
      const res = await fetch('/api/submissions', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ...result.value, company: form.company }),
      })
      const data = (await res.json().catch(() => null)) as
        | { error?: string; fieldErrors?: FieldErrors }
        | null
      if (!res.ok) {
        if (data?.fieldErrors) setErrors(data.fieldErrors)
        setFormError(data?.error ?? 'Could not save your submission. Please try again.')
        setState('idle')
        return
      }
      setState('done')
    } catch {
      setFormError('Could not reach the server. Check your connection and try again.')
      setState('idle')
    }
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="submit-tool-title"
        className="mega-menu-panel flex max-h-[100dvh] w-full max-w-lg flex-col overflow-hidden border bg-background shadow-xl sm:max-h-[calc(100dvh-3rem)] sm:rounded-xl"
      >
        <div className="flex items-start justify-between gap-4 border-b px-5 py-4">
          <div>
            <h2 id="submit-tool-title" className="text-lg font-semibold leading-tight tracking-tight">
              Submit a tool
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Every listing is reviewed by hand before it joins the index.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid size-9 shrink-0 place-items-center rounded-md border bg-background text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        {state === 'done' ? (
          <div className="flex flex-col items-center gap-3 px-5 py-12 text-center">
            <CheckCircle2 className="size-10 text-brand" aria-hidden="true" />
            <p className="text-base font-semibold tracking-tight">Thanks, it is in the review queue.</p>
            <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
              We review every submission by hand. If it fits, it will be added to DesignIndex after review.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-2 inline-flex h-10 items-center rounded-md bg-foreground px-4 text-sm font-medium text-background transition-opacity hover:opacity-90"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={onSubmit} noValidate className="flex min-h-0 flex-col">
            <div className="flex flex-col gap-4 overflow-y-auto px-5 py-5">
              <div>
                <label htmlFor="submit-name" className={labelCls}>
                  Tool name <span aria-hidden="true">*</span>
                </label>
                <input
                  ref={firstFieldRef}
                  id="submit-name"
                  value={form.name}
                  onChange={(e) => set('name', e.target.value)}
                  placeholder="e.g. Figma"
                  autoComplete="off"
                  className={inputCls}
                  aria-invalid={Boolean(errors.name)}
                />
                {errors.name && <p className={errorCls}>{errors.name}</p>}
              </div>

              <div>
                <label htmlFor="submit-url" className={labelCls}>
                  Website URL <span aria-hidden="true">*</span>
                </label>
                <input
                  id="submit-url"
                  value={form.url}
                  onChange={(e) => set('url', e.target.value)}
                  placeholder="https://example.com"
                  inputMode="url"
                  autoComplete="url"
                  className={inputCls}
                  aria-invalid={Boolean(errors.url)}
                />
                {errors.url && <p className={errorCls}>{errors.url}</p>}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="submit-category" className={labelCls}>
                    Category <span aria-hidden="true">*</span>
                  </label>
                  <select
                    id="submit-category"
                    value={form.category}
                    onChange={(e) => set('category', e.target.value)}
                    className={inputCls}
                    aria-invalid={Boolean(errors.category)}
                  >
                    <option value="">Pick a category</option>
                    {CATEGORY_GROUPS.map((group) => {
                      const items = categories.filter((c) => c.group === group)
                      if (items.length === 0) return null
                      return (
                        <optgroup key={group} label={group}>
                          {items.map((category) => (
                            <option key={category.slug} value={category.slug}>
                              {category.name}
                            </option>
                          ))}
                        </optgroup>
                      )
                    })}
                  </select>
                  {errors.category && <p className={errorCls}>{errors.category}</p>}
                </div>

                <fieldset>
                  <legend className={labelCls}>
                    Pricing <span aria-hidden="true">*</span>
                  </legend>
                  <div className="flex flex-wrap gap-1.5">
                    {SUBMISSION_PRICING.map((pricing) => (
                      <button
                        key={pricing}
                        type="button"
                        aria-pressed={form.pricing === pricing}
                        onClick={() => set('pricing', pricing)}
                        className={cn(
                          'h-9 rounded-full border px-3 text-sm transition-colors',
                          form.pricing === pricing
                            ? 'border-foreground bg-foreground font-medium text-background'
                            : 'bg-background text-muted-foreground hover:bg-muted hover:text-foreground',
                        )}
                      >
                        {pricing}
                      </button>
                    ))}
                  </div>
                  {errors.pricing && <p className={errorCls}>{errors.pricing}</p>}
                </fieldset>
              </div>

              <div>
                <label htmlFor="submit-tagline" className={labelCls}>
                  Tagline <span aria-hidden="true">*</span>
                </label>
                <input
                  id="submit-tagline"
                  value={form.tagline}
                  onChange={(e) => set('tagline', e.target.value)}
                  placeholder="One line: what it does, for whom."
                  maxLength={TAGLINE_MAX + 20}
                  className={inputCls}
                  aria-invalid={Boolean(errors.tagline)}
                />
                <div className="mt-1.5 flex items-start justify-between gap-3">
                  {errors.tagline ? (
                    <p className="text-sm text-red-600 dark:text-red-400">{errors.tagline}</p>
                  ) : (
                    <span />
                  )}
                  <span className="shrink-0 font-mono text-xs tabular-nums text-muted-foreground">
                    {form.tagline.trim().length}/{TAGLINE_MAX}
                  </span>
                </div>
              </div>

              <div>
                <label htmlFor="submit-description" className={labelCls}>
                  Why designers will love it <span className="font-normal text-muted-foreground">(optional)</span>
                </label>
                <textarea
                  id="submit-description"
                  value={form.description}
                  onChange={(e) => set('description', e.target.value)}
                  placeholder="A sentence or two. This helps the review, it is not published as-is."
                  rows={3}
                  className={cn(inputCls, 'h-auto resize-y py-2.5 leading-relaxed')}
                  aria-invalid={Boolean(errors.description)}
                />
                {errors.description && <p className={errorCls}>{errors.description}</p>}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="submit-tags" className={labelCls}>
                    Tags <span className="font-normal text-muted-foreground">(optional)</span>
                  </label>
                  <input
                    id="submit-tags"
                    value={form.tags}
                    onChange={(e) => set('tags', e.target.value)}
                    placeholder="icons, svg, free"
                    autoComplete="off"
                    className={inputCls}
                    aria-invalid={Boolean(errors.tags)}
                  />
                  {errors.tags && <p className={errorCls}>{errors.tags}</p>}
                </div>
                <div>
                  <label htmlFor="submit-email" className={labelCls}>
                    Your email <span className="font-normal text-muted-foreground">(optional)</span>
                  </label>
                  <input
                    id="submit-email"
                    type="email"
                    value={form.submitterEmail}
                    onChange={(e) => set('submitterEmail', e.target.value)}
                    placeholder="you@example.com"
                    autoComplete="email"
                    className={inputCls}
                    aria-invalid={Boolean(errors.submitterEmail)}
                  />
                  {errors.submitterEmail && <p className={errorCls}>{errors.submitterEmail}</p>}
                </div>
              </div>

              {/* Honeypot: hidden from people, tempting for bots. */}
              <div className="hidden" aria-hidden="true">
                <label htmlFor="submit-company">Company</label>
                <input
                  id="submit-company"
                  value={form.company}
                  onChange={(e) => set('company', e.target.value)}
                  tabIndex={-1}
                  autoComplete="off"
                />
              </div>

              {formError && (
                <p
                  role="alert"
                  className="rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300"
                >
                  {formError}
                </p>
              )}
            </div>

            <div className="flex items-center justify-between gap-3 border-t px-5 py-4">
              <p className="text-xs text-muted-foreground">No account needed. No spam, ever.</p>
              <div className="flex shrink-0 gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex h-10 items-center rounded-md border bg-background px-4 text-sm font-medium transition-colors hover:bg-muted"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={state === 'sending'}
                  className="inline-flex h-10 items-center rounded-md bg-foreground px-4 text-sm font-medium text-background transition-opacity hover:opacity-90 disabled:opacity-50"
                >
                  {state === 'sending' ? 'Submitting…' : 'Submit for review'}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
