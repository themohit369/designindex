'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  BarChart3,
  Bell,
  Briefcase,
  Clock,
  Download,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  Inbox,
  LayoutGrid,
  Link2,
  Lock,
  LogOut,
  Mail,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Search,
  Settings,
  Star,
  Trash2,
  Upload,
  Wrench,
} from 'lucide-react'
import type { Category, Pricing, Tool } from '@/lib/types'
import { CATEGORY_GROUPS } from '@/lib/types'
import { cn } from '@/lib/utils'
import { createClient as createSupabaseClient, supabaseConfigured } from '@/lib/supabase/client'
import { ThemeToggle } from '@/components/site-header'
import { submissionToToolFile, type ToolSubmission } from '@/lib/submissions'

// Demo dashboard in the site's own Geist design system. Login is a
// placeholder (shown on the login card) and edits live in this browser's
// localStorage. Real auth + data come later with Supabase; the UI, tabs
// and design stay the same. Sections mirror what a directory admin needs:
// overview health, featured picks, jobs feed, link checking, automations
// and analytics.

const DEMO_EMAIL = 'demo@designindex.studio'
// Demo login exists for local dev only. In production the value is empty
// (and the server never selects demo mode there), so no shipped password
// can open the live dashboard if the Supabase env ever goes missing.
const DEMO_PASSWORD = process.env.NODE_ENV === 'production' ? '' : 'demo123'
const SESSION_KEY = 'designindex-dashboard-session'
const DATA_KEY = 'designindex-dashboard-demo-data'
const LINK_OFFSET_KEY = 'designindex-link-check-offset'
const SETTINGS_KEY = 'designindex-dashboard-settings'

const PRICINGS: Pricing[] = ['Free', 'Freemium', 'Paid', 'Open Source', 'Free + Paid', 'Free Trial']

type Tab =
  | 'overview'
  | 'tools'
  | 'featured'
  | 'categories'
  | 'jobs'
  | 'blog'
  | 'media'
  | 'newsletter'
  | 'submissions'
  | 'import-export'
  | 'link-checker'
  | 'automations'
  | 'analytics'
  | 'settings'
  | 'add-tool'

const TABS: { id: Tab; label: string; icon: typeof LayoutGrid }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutGrid },
  { id: 'tools', label: 'Tools', icon: Wrench },
  { id: 'add-tool', label: 'Add tool', icon: Plus },
  { id: 'featured', label: 'Featured', icon: Star },
  { id: 'categories', label: 'Categories', icon: FolderOpen },
  { id: 'jobs', label: 'Jobs & portals', icon: Briefcase },
  { id: 'blog', label: 'Blog', icon: FileText },
  { id: 'media', label: 'Media', icon: ImageIcon },
  { id: 'newsletter', label: 'Newsletter', icon: Mail },
  { id: 'submissions', label: 'Submissions', icon: Inbox },
  { id: 'import-export', label: 'Import / export', icon: Upload },
  { id: 'link-checker', label: 'Link checker', icon: Link2 },
  { id: 'automations', label: 'Automations', icon: Clock },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
]

type BlogPost = { id: string; title: string; status: 'Draft' | 'Published'; date: string }
type Submission = { id: string; name: string; url: string; category: string; status: 'Pending' | 'Approved' | 'Rejected' }
type LinkResult = { url: string; status: string; note: string; finalUrl?: string }
type CheckProgress = { label: string; done: number; total: number }

function ProgressBar({ progress }: { progress: CheckProgress }) {
  const pct = progress.total ? Math.round((progress.done / progress.total) * 100) : 0
  return (
    <div>
      <div className="flex items-center justify-between gap-3 text-sm">
        <span className="font-medium">{progress.label}</span>
        <span className="font-mono text-xs tabular-nums text-muted-foreground" aria-live="polite">
          {progress.done.toLocaleString()} / {progress.total.toLocaleString()} · {pct}%
        </span>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={progress.label}>
        <div
          className="h-full w-full origin-left rounded-full bg-brand transition-transform duration-300"
          style={{ transform: `scaleX(${pct / 100})` }}
        />
      </div>
    </div>
  )
}

const SEED_POSTS: BlogPost[] = [
  { id: 'p1', title: 'The designer\u2019s Chrome extension starter pack', status: 'Draft', date: '2026-12-14' },
  { id: 'p2', title: 'How we curate: zero pay-to-rank, explained', status: 'Draft', date: '2026-12-13' },
  { id: 'p3', title: 'Free tools that replaced our paid subscriptions', status: 'Published', date: '2026-12-10' },
]

const SEED_SUBMISSIONS: Submission[] = [
  { id: 's1', name: 'Example Tool', url: 'https://example.com', category: 'Design Tools', status: 'Pending' },
]

const SEED_JOBS = [
  { source: 'We Work Remotely', title: 'Product Designer, Terminal', company: 'Stripe', posted: '2026-12-13' },
  { source: 'We Work Remotely', title: 'Product Designer, Growth', company: 'Anthropic', posted: '2026-12-12' },
  { source: 'Remotive', title: 'Senior Product Designer', company: 'Cortex', posted: '2026-12-12' },
  { source: 'Remote OK', title: 'Senior Product Designer', company: 'Turing Enterprise Inc.', posted: '2026-12-11' },
  { source: 'Remotive', title: 'Remote Office Assistant', company: 'Coalition Technologies', posted: '2026-12-11' },
]

function slugify(name: string) {
  return name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

function safeHost(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return ''
  }
}

// Proper CSV parsing: quoted cells may contain commas, quotes ("") and
// newlines, so an exported file re-imports cleanly.
function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') { cell += '"'; i++ } else quoted = false
      } else cell += ch
    } else if (ch === '"' && cell === '') {
      quoted = true
    } else if (ch === ',') {
      row.push(cell); cell = ''
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++
      row.push(cell); cell = ''
      rows.push(row); row = []
    } else cell += ch
  }
  if (cell !== '' || row.length > 0) { row.push(cell); rows.push(row) }
  return rows.filter((r) => r.some((c) => c.trim() !== ''))
}

// The featured flag on each tool is the source of truth; featuredOrder is
// only the shortlist order. Re-derive the order whenever tools change so
// the Tools checkbox and the Featured tab can never disagree.
function syncFeaturedOrder(order: string[], tools: Tool[]): string[] {
  const featured = new Set(tools.filter((t) => t.featured).map((t) => t.slug))
  const kept = order.filter((slug) => featured.has(slug))
  for (const t of tools) if (t.featured && !kept.includes(t.slug)) kept.push(t.slug)
  return kept
}

// Which featured tools the homepage shows today: alphabetical pool,
// rotating daily, 6 at a time (mirrors components/directory.tsx).
function todaysFeatured(tools: Tool[]): Tool[] {
  const picks = tools.filter((t) => t.featured).sort((a, b) => a.name.localeCompare(b.name))
  if (picks.length <= 6) return picks
  const start = Math.floor(Date.now() / 86_400_000) % picks.length
  return [...picks.slice(start), ...picks.slice(0, start)].slice(0, 6)
}

function Logo() {
  return (
    <span className="flex items-center gap-2 text-base font-semibold tracking-tight">
      <span aria-hidden="true" className="grid size-6 place-items-center rounded-md bg-foreground">
        <span className="size-2.5 rotate-45 rounded-[2px] bg-background" />
      </span>
      DesignIndex
      <span className="hidden rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground min-[420px]:inline-block">
        Dashboard
      </span>
    </span>
  )
}

// 16px inputs on mobile stop iOS Safari zooming on focus; 44px touch
// targets on mobile, back to the compact 36px on desktop.
const inputCls =
  'h-11 w-full rounded-md border bg-background px-3 text-base outline-none transition-colors placeholder:text-muted-foreground focus:border-brand focus:ring-4 focus:ring-brand/20 md:h-9 md:text-sm'
const labelCls = 'mb-1.5 block text-sm font-medium'
const btnPrimary =
  'inline-flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-md bg-foreground px-4 text-sm font-medium text-background outline-none transition-opacity hover:opacity-85 focus-visible:ring-4 focus-visible:ring-brand/30 disabled:opacity-50 md:h-9'
const btnGhost =
  'inline-flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-md border bg-background px-3 text-sm font-medium outline-none transition-colors hover:bg-muted focus-visible:ring-4 focus-visible:ring-brand/30 disabled:opacity-50 md:h-9'

function Card({ title, children, className }: { title?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn('rounded-lg border bg-card p-5', className)}>
      {title && <h2 className="mb-4 text-sm font-semibold tracking-tight">{title}</h2>}
      {children}
    </section>
  )
}

function PageHead({ title, sub }: { title: string; sub: string }) {
  return (
    <div className="mb-6">
      <h1 className="text-2xl font-semibold tracking-tight leading-tight">{title}</h1>
      <p className="mt-1 text-sm text-muted-foreground">{sub}</p>
    </div>
  )
}

type DemoData = {
  tools: Tool[]
  categories: Category[]
  posts: BlogPost[]
  submissions: Submission[]
  featuredOrder: string[]
  // Slugs that existed in the real index when this data was saved. On
  // reload, a fresh tool missing from the stored list is only added back
  // if it is genuinely new (not in knownSlugs) — otherwise it was deleted
  // on purpose and must stay deleted.
  knownSlugs?: string[]
}

export function Dashboard({
  initialTools,
  initialCategories,
  gaId,
  auth,
}: {
  initialTools: Tool[]
  initialCategories: Category[]
  gaId: string | null
  auth: { mode: 'supabase' | 'demo' | 'locked'; email: string | null; allowed: boolean }
}) {
  const [authed, setAuthed] = useState<boolean | null>(auth.mode === 'demo' ? null : auth.allowed)
  const [tab, setTab] = useState<Tab>('overview')
  const [tools, setTools] = useState<Tool[]>(initialTools)
  const [categories, setCategories] = useState<Category[]>(initialCategories)
  const [posts, setPosts] = useState<BlogPost[]>(SEED_POSTS)
  const [submissions, setSubmissions] = useState<Submission[]>(SEED_SUBMISSIONS)
  const [realSubmissions, setRealSubmissions] = useState<ToolSubmission[]>([])
  const [submissionsMode, setSubmissionsMode] = useState<SubmissionsMode>(
    auth.mode === 'supabase' && auth.allowed ? 'loading' : 'demo',
  )
  const [submissionsError, setSubmissionsError] = useState<string | null>(null)
  const [featuredOrder, setFeaturedOrder] = useState<string[]>(() =>
    initialTools.filter((t) => t.featured).map((t) => t.slug),
  )
  const [dirty, setDirty] = useState(false)
  const [linkResults, setLinkResults] = useState<LinkResult[]>([])
  const [checkProgress, setCheckProgress] = useState<CheckProgress | null>(null)
  const [saveNote, setSaveNote] = useState<string | null>(null)
  const [storageError, setStorageError] = useState<string | null>(null)
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const navRef = useRef<HTMLElement>(null)

  // Tab lives in the URL (?tab=tools) so refresh keeps your place and
  // tabs can be deep-linked. pushState keeps the back button working.
  function goTab(next: Tab) {
    setTab(next)
    const url = new URL(window.location.href)
    url.searchParams.set('tab', next)
    window.history.pushState(null, '', url)
  }

  useEffect(() => {
    function tabFromUrl() {
      const param = new URLSearchParams(window.location.search).get('tab')
      if (param && TABS.some((t) => t.id === param)) setTab(param as Tab)
    }
    tabFromUrl()
    window.addEventListener('popstate', tabFromUrl)
    return () => window.removeEventListener('popstate', tabFromUrl)
  }, [])

  useEffect(() => {
    if (auth.mode === 'demo') setAuthed(sessionStorage.getItem(SESSION_KEY) === '1')
    try {
      const raw = localStorage.getItem(DATA_KEY)
      if (raw) {
        const data = JSON.parse(raw)
        let loadedTools: Tool[] | null = null
        if (Array.isArray(data.tools)) {
          // Stored edits win over the fresh index (spread fresh first so
          // fields the stored copy lacks are filled in). Deleted tools
          // stay deleted: only tools added to the real index since this
          // data was saved (slug not in knownSlugs) are merged in.
          const fresh = new Map(initialTools.map((t) => [t.slug, t]))
          const seen = new Set<string>()
          const merged: Tool[] = []
          for (const t of data.tools as Tool[]) {
            if (seen.has(t.slug)) continue
            seen.add(t.slug)
            const f = fresh.get(t.slug)
            merged.push(f ? { ...f, ...t } : t)
          }
          const known = new Set<string>(
            Array.isArray(data.knownSlugs) ? data.knownSlugs : initialTools.map((t) => t.slug),
          )
          for (const f of initialTools) {
            if (!seen.has(f.slug) && !known.has(f.slug)) merged.push(f)
          }
          loadedTools = merged
          setTools(merged)
        }
        if (Array.isArray(data.categories)) setCategories(data.categories)
        if (Array.isArray(data.posts)) setPosts(data.posts)
        if (Array.isArray(data.submissions)) setSubmissions(data.submissions)
        if (Array.isArray(data.featuredOrder)) {
          setFeaturedOrder(syncFeaturedOrder(data.featuredOrder, loadedTools ?? initialTools))
        } else if (loadedTools) {
          setFeaturedOrder(syncFeaturedOrder([], loadedTools))
        }
        setDirty(true)
      }
    } catch {
      setStorageError('Saved dashboard data in this browser could not be read, so the real index is shown. Your earlier edits may be lost.')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load once on mount
  }, [])

  function persist(next: Partial<DemoData>) {
    const data: DemoData = {
      tools, categories, posts, submissions, featuredOrder,
      knownSlugs: initialTools.map((t) => t.slug),
      ...next,
    }
    try {
      localStorage.setItem(DATA_KEY, JSON.stringify(data))
      setDirty(true)
      setStorageError(null)
      setSaveNote('Saved in this browser')
      if (saveTimer.current) clearTimeout(saveTimer.current)
      saveTimer.current = setTimeout(() => setSaveNote(null), 2500)
    } catch {
      setStorageError('Could not save to this browser (storage may be full or blocked). This change will be lost on reload.')
    }
  }

  // Single path for tool changes so the featured order stays in sync with
  // the featured flags, whichever editor made the change.
  function applyTools(next: Tool[]) {
    const nextOrder = syncFeaturedOrder(featuredOrder, next)
    setTools(next)
    setFeaturedOrder(nextOrder)
    persist({ tools: next, featuredOrder: nextOrder })
  }

  async function loadRealSubmissions() {
    if (!supabaseConfigured()) {
      setSubmissionsMode('demo')
      return
    }
    setSubmissionsMode((current) => (current === 'real' ? current : 'loading'))
    const supabase = createSupabaseClient()
    const { data, error } = await supabase
      .from('tool_submissions')
      .select('*')
      .order('created_at', { ascending: false })
    if (error) {
      if (error.code === '42P01' || error.code === 'PGRST205' || /tool_submissions/.test(error.message)) {
        setSubmissionsMode('setup')
      } else {
        setSubmissionsMode('error')
        setSubmissionsError('Could not load submissions from Supabase. Hit Refresh to try again.')
      }
      return
    }
    const rows = (data ?? []) as ToolSubmission[]
    const rank = { pending: 0, approved: 1, rejected: 2 } as const
    rows.sort((a, b) => rank[a.status] - rank[b.status] || b.created_at.localeCompare(a.created_at))
    setRealSubmissions(rows)
    setSubmissionsMode('real')
    setSubmissionsError(null)
  }

  useEffect(() => {
    if (auth.mode === 'supabase' && auth.allowed) void loadRealSubmissions()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load once when admin is signed in
  }, [auth.mode, auth.allowed])

  async function reviewSubmission(id: string, status: 'approved' | 'rejected') {
    const supabase = createSupabaseClient()
    const reviewedAt = new Date().toISOString()
    const { error } = await supabase
      .from('tool_submissions')
      .update({ status, reviewed_at: reviewedAt })
      .eq('id', id)
    if (error) throw error
    setRealSubmissions((current) =>
      current.map((s) => (s.id === id ? { ...s, status, reviewed_at: reviewedAt } : s)),
    )
  }

  async function deleteSubmission(id: string) {
    const supabase = createSupabaseClient()
    const { error } = await supabase.from('tool_submissions').delete().eq('id', id)
    if (error) throw error
    setRealSubmissions((current) => current.filter((s) => s.id !== id))
  }

  const pending =
    submissionsMode === 'real'
      ? realSubmissions.filter((s) => s.status === 'pending').length
      : submissions.filter((s) => s.status === 'Pending').length
  const broken = linkResults.filter((r) => r.status === 'Broken').length

  if (authed === null) return null
  if (!authed) return <Login onLogin={() => setAuthed(true)} auth={auth} />

  return (
    <div className="min-h-dvh bg-background">
      <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex min-h-16 w-full max-w-[1600px] flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-2 md:h-16 md:flex-nowrap md:px-6 md:py-0">
          <Logo />
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className={cn(btnGhost, 'relative')} aria-label="Notifications" onClick={() => goTab('submissions')}>
              <Bell className="size-4" aria-hidden="true" />
              {pending > 0 && (
                <span className="absolute -right-1.5 -top-1.5 grid size-4 place-items-center rounded-full bg-brand font-mono text-xs font-semibold text-brand-foreground">
                  {pending}
                </span>
              )}
            </button>
            <span className="[&>button]:size-11 md:[&>button]:size-9">
              <ThemeToggle />
            </span>
            <a href="/" className={btnGhost}>
              View site <ArrowUpRight className="size-4" aria-hidden="true" />
            </a>
            <button
              type="button"
              className={btnGhost}
              onClick={async () => {
                if (auth.mode === 'supabase') {
                  await createSupabaseClient().auth.signOut()
                  window.location.reload()
                } else {
                  sessionStorage.removeItem(SESSION_KEY)
                  setAuthed(false)
                }
              }}
            >
              <LogOut className="size-4" aria-hidden="true" /> Log out
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid w-full max-w-[1600px] md:grid-cols-[230px_1fr]">
        <nav
          ref={navRef}
          aria-label="Dashboard"
          role="tablist"
          aria-orientation="vertical"
          className="flex gap-1 overflow-x-auto px-4 py-4 md:sticky md:top-16 md:h-[calc(100dvh-4rem)] md:flex-col md:overflow-y-auto md:border-r md:px-4 md:py-6"
          onKeyDown={(e) => {
            const keys = ['ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft', 'Home', 'End']
            if (!keys.includes(e.key)) return
            e.preventDefault()
            const index = TABS.findIndex((t) => t.id === tab)
            const nextIndex =
              e.key === 'Home' ? 0
              : e.key === 'End' ? TABS.length - 1
              : e.key === 'ArrowDown' || e.key === 'ArrowRight'
                ? (index + 1) % TABS.length
                : (index - 1 + TABS.length) % TABS.length
            goTab(TABS[nextIndex].id)
            navRef.current
              ?.querySelector<HTMLElement>(`#tab-${TABS[nextIndex].id}`)
              ?.focus()
          }}
        >
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              id={`tab-${id}`}
              type="button"
              role="tab"
              aria-selected={tab === id}
              aria-controls={`panel-${id}`}
              tabIndex={tab === id ? 0 : -1}
              onClick={() => goTab(id)}
              className={cn(
                'flex min-h-11 shrink-0 items-center gap-2.5 rounded-md px-3 py-2 text-left text-sm outline-none transition-colors focus-visible:ring-4 focus-visible:ring-brand/30 md:min-h-9',
                tab === id ? 'bg-muted font-medium text-foreground' : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground',
              )}
            >
              <Icon className="size-4" aria-hidden="true" />
              {label}
              {id === 'link-checker' && checkProgress && (
                <span className="ml-auto rounded-full bg-brand/12 px-1.5 font-mono text-xs font-medium tabular-nums text-brand">
                  {checkProgress.total ? Math.round((checkProgress.done / checkProgress.total) * 100) : 0}%
                </span>
              )}
              {id === 'submissions' && pending > 0 && (
                <span className="ml-auto rounded-full bg-brand/12 px-1.5 font-mono text-xs font-medium tabular-nums text-brand">{pending}</span>
              )}
            </button>
          ))}
        </nav>

        <main
          id={`panel-${tab}`}
          role="tabpanel"
          aria-labelledby={`tab-${tab}`}
          className="min-w-0 px-4 py-6 md:px-8 md:py-8"
        >
          <p className="mb-6 flex items-center gap-2 rounded-md border border-dashed bg-muted/40 px-3 py-2 text-xs text-muted-foreground sm:text-sm">
            <BarChart3 className="size-4 shrink-0" aria-hidden="true" />
            <span>
              <span className="font-medium text-foreground">
                {auth.mode === 'supabase' ? 'Google login on.' : 'Demo mode.'}
              </span>{' '}
              {auth.mode === 'supabase'
                ? 'Tool edits save in this browser only for now. Submissions are live from Supabase.'
                : 'Tool edits save in this browser only for now.'}
            </span>
          </p>

          {storageError && (
            <p role="alert" className="mb-6 flex items-start justify-between gap-3 rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300">
              {storageError}
              <button type="button" className="shrink-0 font-medium hover:underline" onClick={() => setStorageError(null)}>
                Dismiss
              </button>
            </p>
          )}

          {checkProgress && tab !== 'link-checker' && (
            <div className="fixed bottom-4 right-4 z-50 w-[min(24rem,calc(100vw-2rem))] rounded-lg border bg-card px-4 py-3 shadow-lg">
              <ProgressBar progress={checkProgress} />
            </div>
          )}

          <p aria-live="polite" className="pointer-events-none fixed bottom-4 left-4 z-50">
            {saveNote && (
              <span className="rounded-md border bg-card px-3 py-2 text-sm font-medium shadow-lg">{saveNote}</span>
            )}
          </p>

          {tab === 'overview' && (
            <Overview tools={tools} categories={categories} pending={pending} broken={broken} linkChecked={linkResults.length > 0} gaId={gaId} authMode={auth.mode} onTab={goTab} />
          )}
          {tab === 'tools' && (
            <ToolsTab tools={tools} categories={categories} onChange={applyTools} />
          )}
          {tab === 'featured' && (
            <FeaturedTab
              tools={tools}
              order={featuredOrder}
              onChange={(nextOrder, nextTools) => {
                setFeaturedOrder(nextOrder)
                setTools(nextTools)
                persist({ featuredOrder: nextOrder, tools: nextTools })
              }}
            />
          )}
          {tab === 'categories' && (
            <CategoriesTab tools={tools} categories={categories} onChange={(next) => { setCategories(next); persist({ categories: next }) }} />
          )}
          {tab === 'jobs' && <JobsTab tools={tools} />}
          {tab === 'blog' && <BlogTab posts={posts} onChange={(next) => { setPosts(next); persist({ posts: next }) }} />}
          {tab === 'media' && <MediaTab />}
          {tab === 'newsletter' && <NewsletterTab tools={tools} posts={posts} />}
          {tab === 'submissions' && (
            <SubmissionsTab
              mode={submissionsMode}
              real={realSubmissions}
              demo={submissions}
              categories={categories}
              error={submissionsError}
              onDemoChange={(next) => { setSubmissions(next); persist({ submissions: next }) }}
              onReview={reviewSubmission}
              onDelete={deleteSubmission}
              onRefresh={() => void loadRealSubmissions()}
            />
          )}
          {tab === 'import-export' && (
            <ImportExportTab
              tools={tools}
              categories={categories}
              onImport={applyTools}
            />
          )}
          {tab === 'link-checker' && (
            <LinkCheckerTab tools={tools} results={linkResults} onResults={setLinkResults} progress={checkProgress} onProgress={setCheckProgress} onToolsChange={applyTools} />
          )}
          {tab === 'automations' && <AutomationsTab />}
          {tab === 'analytics' && <AnalyticsTab tools={tools} categories={categories} gaId={gaId} />}
          {tab === 'settings' && (
            <SettingsTab
              dirty={dirty}
              auth={auth}
              onTab={goTab}
              tools={tools}
              categories={categories}
              onReset={() => {
                localStorage.removeItem(DATA_KEY)
                setTools(initialTools)
                setCategories(initialCategories)
                setPosts(SEED_POSTS)
                setSubmissions(SEED_SUBMISSIONS)
                setFeaturedOrder(initialTools.filter((t) => t.featured).map((t) => t.slug))
                setDirty(false)
              }}
            />
          )}
          {tab === 'add-tool' && (
            <AddToolTab
              categories={categories}
              existingSlugs={new Set(tools.map((t) => t.slug))}
              onCancel={() => goTab('tools')}
              onAdd={(tool) => {
                applyTools([tool, ...tools])
                goTab('tools')
              }}
            />
          )}
        </main>
      </div>
    </div>
  )
}

function Login({
  onLogin,
  auth,
}: {
  onLogin: () => void
  auth: { mode: 'supabase' | 'demo' | 'locked'; email: string | null; allowed: boolean }
}) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  return (
    <div className="relative grid min-h-dvh place-items-center bg-background px-4">
      <div className="absolute right-4 top-4 md:right-6 [&>button]:size-11 md:[&>button]:size-9">
        <ThemeToggle />
      </div>
      <div className="w-full max-w-sm">
        <div className="mb-8 flex justify-center">
          <Logo />
        </div>
        {auth.mode === 'locked' ? (
          <div className="rounded-lg border bg-card p-6">
            <h1 className="text-lg font-semibold tracking-tight leading-tight">Dashboard locked</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Admin sign-in is not configured in this environment, so the dashboard stays closed.
              Set the Supabase environment variables and redeploy to open it.
            </p>
          </div>
        ) : auth.mode === 'supabase' ? (
          <div className="rounded-lg border bg-card p-6">
            <h1 className="text-lg font-semibold tracking-tight leading-tight">Welcome back</h1>
            <p className="mt-1 text-sm text-muted-foreground">Sign in to manage the DesignIndex directory.</p>
            {auth.email && !auth.allowed && (
              <p role="alert" className="mt-4 rounded-md bg-muted px-4 py-3 text-sm">
                {auth.email} does not have access to this dashboard. Sign in with the admin Google account.
              </p>
            )}
            <button
              type="button"
              className={cn(btnPrimary, 'mt-6 w-full')}
              onClick={async () => {
                const supabase = createSupabaseClient()
                if (auth.email) await supabase.auth.signOut()
                await supabase.auth.signInWithOAuth({
                  provider: 'google',
                  options: { redirectTo: `${window.location.origin}/auth/callback` },
                })
              }}
            >
              <Lock className="size-4" aria-hidden="true" /> Sign in with Google
            </button>
            <p className="mt-4 text-center text-sm text-muted-foreground">Only the admin account can open this dashboard.</p>
          </div>
        ) : (
        <form
          className="rounded-lg border bg-card p-6"
          onSubmit={(e) => {
            e.preventDefault()
            if (email.trim().toLowerCase() === DEMO_EMAIL && password === DEMO_PASSWORD) {
              sessionStorage.setItem(SESSION_KEY, '1')
              onLogin()
            } else {
              setError('That email or password does not match the demo login below.')
            }
          }}
        >
          <h1 className="text-lg font-semibold tracking-tight leading-tight">Welcome back</h1>
          <p className="mt-1 text-sm text-muted-foreground">Sign in to manage the DesignIndex directory.</p>
          <div className="mt-6 space-y-4">
            <div>
              <label htmlFor="dash-email" className={labelCls}>Email</label>
              <input id="dash-email" type="email" autoComplete="username" className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
            </div>
            <div>
              <label htmlFor="dash-password" className={labelCls}>Password</label>
              <input id="dash-password" type="password" autoComplete="current-password" className={inputCls} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
            </div>
          </div>
          {error && <p role="alert" className="mt-4 text-sm text-red-600 dark:text-red-400">{error}</p>}
          <button type="submit" className={cn(btnPrimary, 'mt-6 w-full')}>
            <Lock className="size-4" aria-hidden="true" /> Sign in
          </button>
          <div className="mt-6 rounded-md bg-muted px-4 py-3 text-sm">
            <p className="text-sm text-muted-foreground">Demo login</p>
            <p className="mt-1.5 font-mono text-xs">{DEMO_EMAIL}</p>
            <p className="font-mono text-xs">{DEMO_PASSWORD}</p>
            <button
              type="button"
              className="mt-2 inline-flex min-h-11 items-center text-sm font-medium text-brand hover:underline md:min-h-9"
              onClick={() => {
                setEmail(DEMO_EMAIL)
                setPassword(DEMO_PASSWORD)
                setError('')
              }}
            >
              Fill it in for me
            </button>
          </div>
        </form>
        )}
        <p className="mt-6 text-center text-sm text-muted-foreground">
          <a href="/" className="font-medium text-foreground hover:underline">Back to the site</a>
        </p>
      </div>
    </div>
  )
}


type HealthCheck = { label: string; value: string; ok: boolean | null; tab?: Tab }

function SystemHealthSuite({
  tools,
  categories,
  pending,
  broken,
  linkChecked,
  gaId,
  authMode,
  onTab,
}: {
  tools: Tool[]
  categories: Category[]
  pending: number
  broken: number
  linkChecked: boolean
  gaId: string | null
  authMode: 'supabase' | 'demo' | 'locked'
  onTab: (t: Tab) => void
}) {
  const noTagline = tools.filter((t) => !t.tagline).length
  const httpOnly = tools.filter((t) => t.url.startsWith('http://')).length
  const featured = tools.filter((t) => t.featured).length
  const emptyCats = categories.filter((c) => !tools.some((t) => t.category === c.slug)).length
  const urlCounts = new Map<string, number>()
  for (const t of tools) {
    const key = t.url.toLowerCase().replace(/\/$/, '')
    urlCounts.set(key, (urlCounts.get(key) ?? 0) + 1)
  }
  const twinEntries = [...urlCounts.values()].filter((n) => n > 1).length
  const lastAdded = [...tools].sort((a, b) => b.addedAt.localeCompare(a.addedAt))[0]
  const taglinePct = tools.length ? Math.round(((tools.length - noTagline) / tools.length) * 100) : 100

  const groups: Array<{ title: string; checks: HealthCheck[] }> = [
    {
      title: 'Site (not checked here)',
      checks: [
        { label: 'Homepage', value: 'Static build', ok: null },
        { label: 'Tool pages', value: `${tools.length.toLocaleString()} in index`, ok: null },
        { label: 'Sitemap & robots', value: 'Generated at build', ok: null },
        { label: 'Share preview (OG)', value: 'Set in code', ok: null },
        { label: 'Theme', value: 'Light / dark toggle', ok: null },
      ],
    },
    {
      title: 'Data',
      checks: [
        { label: 'Tagline coverage', value: `${taglinePct}%`, ok: noTagline === 0, tab: 'tools' },
        { label: 'Empty categories', value: String(emptyCats), ok: emptyCats === 0, tab: 'categories' },
        { label: 'Featured tools', value: `${featured} (rotates daily)`, ok: featured >= 6, tab: 'featured' },
        { label: 'Non-https links', value: String(httpOnly), ok: httpOnly === 0, tab: 'link-checker' },
        { label: 'Twin entries', value: `${twinEntries} in two categories`, ok: null, tab: 'tools' },
        {
          label: 'Last tool added',
          value: lastAdded ? `${lastAdded.name} · ${lastAdded.addedAt.slice(0, 10)}` : '—',
          ok: null,
        },
      ],
    },
    {
      title: 'Integrations',
      checks: [
        {
          label: 'Google Analytics',
          value: gaId ? `Connected · ${gaId}` : 'Not connected',
          ok: gaId ? true : false,
          tab: 'analytics',
        },
        { label: 'Vercel Analytics', value: 'On deploy', ok: null },
        { label: 'Database & login', value: authMode === 'supabase' ? 'Google login on — live data next' : 'Demo mode — Supabase next', ok: authMode === 'supabase' ? null : false, tab: 'settings' },
        { label: 'Newsletter sending', value: 'Not connected', ok: false, tab: 'newsletter' },
        { label: 'Jobs feed sync', value: 'Demo feed', ok: false, tab: 'jobs' },
      ],
    },
    {
      title: 'Needs attention',
      checks: [
        { label: 'Pending submissions', value: String(pending), ok: pending === 0, tab: 'submissions' },
        {
          label: 'Broken links',
          value: linkChecked ? String(broken) : 'Not checked this session',
          ok: linkChecked ? broken === 0 : null,
          tab: 'link-checker',
        },
      ],
    },
  ]

  const scored = groups.flatMap((g) => g.checks).filter((c) => c.ok !== null)
  const score = scored.length ? Math.round((scored.filter((c) => c.ok).length / scored.length) * 100) : 100

  return (
    <Card title="System overview & health suite">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          Checks measured from the data in this dashboard. Amber means it needs you; grey rows are information only and
          are not counted in the score ({scored.length} of {groups.flatMap((g) => g.checks).length} rows scored).
        </p>
        <p className="flex items-center gap-2 text-sm font-medium">
          <span
            aria-hidden="true"
            className={cn('size-2.5 rounded-full', score >= 80 ? 'bg-emerald-500' : score >= 50 ? 'bg-amber-500' : 'bg-red-500')}
          />
          Health score {score}%
        </p>
      </div>
      <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
        {groups.map((group) => (
          <div key={group.title}>
            <h3 className="mb-2 text-sm font-semibold tracking-tight">{group.title}</h3>
            <ul className="divide-y">
              {group.checks.map((check) => (
                <li key={check.label}>
                  {check.tab ? (
                    <button
                      type="button"
                      onClick={() => onTab(check.tab!)}
                      className="flex min-h-11 w-full items-center justify-between gap-3 py-2 text-left text-sm outline-none transition-colors hover:text-brand focus-visible:ring-4 focus-visible:ring-brand/30 md:min-h-9"
                    >
                      <span className="text-muted-foreground">{check.label}</span>
                      <span className="flex items-center gap-2 text-right font-medium">
                        <span
                          aria-hidden="true"
                          className={cn(
                            'size-2 shrink-0 rounded-full',
                            check.ok === null ? 'bg-muted-foreground/40' : check.ok ? 'bg-emerald-500' : 'bg-amber-500',
                          )}
                        />
                        {check.value}
                      </span>
                    </button>
                  ) : (
                    <div className="flex min-h-11 items-center justify-between gap-3 py-2 text-sm md:min-h-9">
                      <span className="text-muted-foreground">{check.label}</span>
                      <span className="flex items-center gap-2 text-right font-medium">
                        <span
                          aria-hidden="true"
                          className={cn(
                            'size-2 shrink-0 rounded-full',
                            check.ok === null ? 'bg-muted-foreground/40' : check.ok ? 'bg-emerald-500' : 'bg-amber-500',
                          )}
                        />
                        {check.value}
                      </span>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </Card>
  )
}

function Overview({
  tools,
  categories,
  pending,
  broken,
  linkChecked,
  gaId,
  authMode,
  onTab,
}: {
  tools: Tool[]
  categories: Category[]
  pending: number
  broken: number
  linkChecked: boolean
  gaId: string | null
  authMode: 'supabase' | 'demo' | 'locked'
  onTab: (t: Tab) => void
}) {
  const now = new Date()
  const newThisMonth = tools.filter((t) => {
    const d = new Date(t.addedAt)
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth()
  }).length
  const jobPortals = tools.filter((t) => t.category === 'job-portals').length
  const stats = [
    { label: 'Total tools', value: tools.length.toLocaleString() },
    { label: 'Job portals', value: String(jobPortals) },
    { label: 'Categories', value: String(categories.length) },
    { label: 'New this month', value: String(newThisMonth) },
    { label: 'Pending submissions', value: String(pending) },
    { label: 'Broken links', value: linkChecked ? String(broken) : '—' },
  ]

  // Tools added by month, last 6 months present in the data
  const byMonth = useMemo(() => {
    const map = new Map<string, number>()
    for (const t of tools) {
      const key = t.addedAt.slice(0, 7)
      map.set(key, (map.get(key) ?? 0) + 1)
    }
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b)).slice(-6)
  }, [tools])
  const maxMonth = Math.max(...byMonth.map(([, n]) => n), 1)
  const points = byMonth.map(([, n], i) => `${(i / Math.max(byMonth.length - 1, 1)) * 100},${100 - (n / maxMonth) * 90}`).join(' ')

  const topCategories = [...categories]
    .map((c) => ({ ...c, n: tools.filter((t) => t.category === c.slug).length }))
    .sort((a, b) => b.n - a.n)
    .slice(0, 8)
  const maxCat = Math.max(...topCategories.map((c) => c.n), 1)

  const pricing = PRICINGS.map((p) => ({ p, n: tools.filter((t) => t.pricing === p).length })).filter((x) => x.n > 0)
  const pricingTotal = pricing.reduce((sum, x) => sum + x.n, 0) || 1
  // Segment colours picked to stay visible on white and on near-black.
  const donutColors = [
    { stroke: 'stroke-[#006bff] dark:stroke-[#47a8ff]', swatch: 'bg-[#006bff] dark:bg-[#47a8ff]' },
    { stroke: 'stroke-[#0a7d4f] dark:stroke-[#3dd68c]', swatch: 'bg-[#0a7d4f] dark:bg-[#3dd68c]' },
    { stroke: 'stroke-[#b7791f] dark:stroke-[#f5a623]', swatch: 'bg-[#b7791f] dark:bg-[#f5a623]' },
    { stroke: 'stroke-[#7c5cff] dark:stroke-[#a78bfa]', swatch: 'bg-[#7c5cff] dark:bg-[#a78bfa]' },
    { stroke: 'stroke-[#c2185b] dark:stroke-[#fb7185]', swatch: 'bg-[#c2185b] dark:bg-[#fb7185]' },
    { stroke: 'stroke-[#666666] dark:stroke-[#a1a1a1]', swatch: 'bg-[#666666] dark:bg-[#a1a1a1]' },
  ]
  let donutOffset = 25
  const donut = pricing.map((x, i) => {
    const frac = (x.n / pricingTotal) * 100
    const seg = { ...x, frac, offset: donutOffset, color: donutColors[i % donutColors.length] }
    donutOffset -= frac
    return seg
  })

  const latest = [...tools].sort((a, b) => b.addedAt.localeCompare(a.addedAt)).slice(0, 6)

  return (
    <div className="space-y-6">
      <PageHead title="Overview" sub="Directory health, monthly additions, and items requiring review." />

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card p-5">
        <div>
          <p className="text-sm text-muted-foreground">Directory summary</p>
          <p className="mt-1 font-medium">
            {tools.length.toLocaleString()} indexed resources across {categories.length} categories
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={btnGhost} onClick={() => onTab('import-export')}>
            <Upload className="size-4" aria-hidden="true" /> Import CSV
          </button>
          <button type="button" className={btnGhost} onClick={() => onTab('link-checker')}>
            <Link2 className="size-4" aria-hidden="true" /> Run link check
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
        {stats.map((s) => (
          <div key={s.label} className="rounded-lg border bg-card p-5">
            <p className="text-sm text-muted-foreground">{s.label}</p>
            <p className="mt-2 text-3xl font-semibold tabular-nums tracking-tight leading-tight">{s.value}</p>
          </div>
        ))}
      </div>

      <SystemHealthSuite
        tools={tools}
        categories={categories}
        pending={pending}
        broken={broken}
        linkChecked={linkChecked}
        gaId={gaId}
        authMode={authMode}
        onTab={onTab}
      />

      <div className="grid gap-6 xl:grid-cols-3">
        <Card title="Tools added by month" className="xl:col-span-1">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-40 w-full" role="img" aria-label="Tools added by month chart">
            <polygon points={`0,100 ${points} 100,100`} className="fill-brand/15" />
            <polyline points={points} fill="none" strokeWidth="1.5" vectorEffect="non-scaling-stroke" className="stroke-brand" />
          </svg>
          <div className="mt-2 flex justify-between font-mono text-xs text-muted-foreground">
            {byMonth.map(([m]) => (
              <span key={m} className="whitespace-nowrap">
                {new Date(`${m}-02`).toLocaleString('en', { month: 'short' })}
              </span>
            ))}
          </div>
        </Card>

        <Card title="Tools per category">
          {topCategories.length === 0 ? (
            <p className="text-sm text-muted-foreground">No categories yet.</p>
          ) : (
          <ul className="space-y-2.5">
            {topCategories.map((c) => (
              <li key={c.slug} className="grid grid-cols-[110px_1fr_40px] items-center gap-3 text-sm">
                <span className="truncate">{c.name}</span>
                <span className="h-2 overflow-hidden rounded-full bg-muted">
                  <span className="block h-full rounded-full bg-brand" style={{ width: `${(c.n / maxCat) * 100}%` }} />
                </span>
                <span className="text-right font-mono text-xs tabular-nums text-muted-foreground">{c.n}</span>
              </li>
            ))}
          </ul>
          )}
        </Card>

        <Card title="Pricing split">
          <div className="flex items-center gap-5">
            <svg viewBox="0 0 42 42" className="size-32 shrink-0" role="img" aria-label="Pricing split chart">
              <circle cx="21" cy="21" r="15.915" fill="none" strokeWidth="6" className="stroke-muted" />
              {donut.map((seg) => (
                <circle
                  key={seg.p}
                  cx="21"
                  cy="21"
                  r="15.915"
                  fill="none"
                  className={seg.color.stroke}
                  strokeWidth="6"
                  strokeDasharray={`${seg.frac} ${100 - seg.frac}`}
                  strokeDashoffset={seg.offset}
                />
              ))}
            </svg>
            <ul className="space-y-1.5 text-sm">
              {donut.map((seg) => (
                <li key={seg.p} className="flex items-center gap-2">
                  <span className={cn('size-2.5 rounded-[3px]', seg.color.swatch)} aria-hidden="true" />
                  {seg.p} <span className="font-mono text-xs text-muted-foreground">{seg.n}</span>
                </li>
              ))}
            </ul>
          </div>
        </Card>
      </div>

      <Card title="Recently added">
        {latest.length === 0 ? (
          <p className="text-sm text-muted-foreground">No tools in the index yet.</p>
        ) : (
        <ul className="grid gap-x-8 sm:grid-cols-2">
          {latest.map((t) => (
            <li key={t.slug} className="flex items-center justify-between gap-4 border-b py-2.5 text-sm last:border-b-0 sm:[&:nth-last-child(2)]:border-b-0">
              <span className="min-w-0">
                <span className="font-medium">{t.name}</span>{' '}
                <span className="font-mono text-xs text-muted-foreground">{t.host}</span>
              </span>
              <span className="shrink-0 font-mono text-xs tabular-nums text-muted-foreground">{t.addedAt.slice(0, 10)}</span>
            </li>
          ))}
        </ul>
        )}
        <button type="button" onClick={() => onTab('tools')} className={cn(btnGhost, 'mt-4')}>
          All tools
        </button>
      </Card>
    </div>
  )
}

function ToolForm({
  tool,
  categories,
  onSave,
  onCancel,
}: {
  tool: Tool
  categories: Category[]
  onSave: (t: Tool) => void
  onCancel: () => void
}) {
  const [draft, setDraft] = useState(tool)
  return (
    <form
      className="grid gap-4 rounded-lg border bg-muted/40 p-5 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault()
        onSave({ ...draft, host: safeHost(draft.url) })
      }}
    >
      <div>
        <label className={labelCls} htmlFor="tf-name">Name</label>
        <input id="tf-name" type="text" autoComplete="off" className={inputCls} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} required />
      </div>
      <div>
        <label className={labelCls} htmlFor="tf-url">Website URL</label>
        <input id="tf-url" type="url" inputMode="url" autoComplete="off" spellCheck={false} placeholder="https://example.com" className={inputCls} value={draft.url} onChange={(e) => setDraft({ ...draft, url: e.target.value })} required />
      </div>
      <div className="sm:col-span-2">
        <label className={labelCls} htmlFor="tf-tagline">Tagline</label>
        <input id="tf-tagline" type="text" className={inputCls} value={draft.tagline ?? ''} onChange={(e) => setDraft({ ...draft, tagline: e.target.value })} placeholder="One line on what it does" />
      </div>
      <div>
        <label className={labelCls} htmlFor="tf-category">Category</label>
        <select id="tf-category" className={inputCls} value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })}>
          {categories.map((c) => (
            <option key={c.slug} value={c.slug}>{c.name}</option>
          ))}
        </select>
      </div>
      <div>
        <label className={labelCls} htmlFor="tf-pricing">Pricing</label>
        <select id="tf-pricing" className={inputCls} value={draft.pricing} onChange={(e) => setDraft({ ...draft, pricing: e.target.value as Pricing })}>
          {PRICINGS.map((p) => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>
      </div>
      <label className="flex min-h-11 items-center gap-2 text-sm md:min-h-9">
        <input type="checkbox" className="size-5 accent-current md:size-4" checked={draft.featured} onChange={(e) => setDraft({ ...draft, featured: e.target.checked })} />
        Featured (homepage rotates 6 daily)
      </label>
      <div className="flex justify-end gap-2">
        <button type="button" className={btnGhost} onClick={onCancel}>Cancel</button>
        <button type="submit" className={btnPrimary}>Save tool</button>
      </div>
    </form>
  )
}

function ToolsTab({ tools, categories, onChange }: { tools: Tool[]; categories: Category[]; onChange: (t: Tool[]) => void }) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('all')
  const [shown, setShown] = useState(50)
  const [editing, setEditing] = useState<string | null>(null)
  const catName = useMemo(() => new Map(categories.map((c) => [c.slug, c.name])), [categories])

  const filtered = tools.filter((t) => {
    if (category !== 'all' && t.category !== category) return false
    const q = query.trim().toLowerCase()
    return !q || `${t.name} ${t.host} ${t.tagline ?? ''}`.toLowerCase().includes(q)
  })

  return (
    <div className="space-y-4">
      <PageHead title="Tools" sub="Search, edit and remove every resource in the index." />
      <div className="flex flex-wrap gap-3">
        <div className="relative min-w-56 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input type="search" className={cn(inputCls, 'pl-9')} placeholder="Search tools…" value={query} onChange={(e) => { setQuery(e.target.value); setShown(50) }} aria-label="Search tools" />
        </div>
        <select className={cn(inputCls, 'w-auto')} value={category} onChange={(e) => { setCategory(e.target.value); setShown(50) }} aria-label="Filter by category">
          <option value="all">All categories</option>
          {categories.map((c) => (
            <option key={c.slug} value={c.slug}>{c.name}</option>
          ))}
        </select>
      </div>
      <p className="font-mono text-xs tabular-nums text-muted-foreground" aria-live="polite">{filtered.length.toLocaleString()} tools</p>

      <div className="overflow-hidden rounded-lg border bg-card">
        <ul className="divide-y">
          {filtered.slice(0, shown).map((t) => (
            <li key={t.slug} className="px-4 py-3">
              <div className="flex items-center gap-3">
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 text-sm font-medium">
                    <span className="truncate">{t.name}</span>
                    {t.featured && <Star className="size-3.5 shrink-0 fill-current text-brand" aria-label="Featured" />}
                  </p>
                  <p className="truncate font-mono text-xs text-muted-foreground">{t.host} · {catName.get(t.category) ?? t.category} · {t.pricing}</p>
                </div>
                <button type="button" className={btnGhost} aria-label={`Edit ${t.name}`} onClick={() => setEditing(editing === t.slug ? null : t.slug)}>
                  <Pencil className="size-4" aria-hidden="true" /> Edit
                </button>
                <button
                  type="button"
                  className={cn(btnGhost, 'text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950')}
                  aria-label={`Delete ${t.name}`}
                  onClick={() => {
                    if (window.confirm(`Delete ${t.name} from the demo data?`)) onChange(tools.filter((x) => x.slug !== t.slug))
                  }}
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                </button>
              </div>
              {editing === t.slug && (
                <div className="mt-3">
                  <ToolForm
                    tool={t}
                    categories={categories}
                    onCancel={() => setEditing(null)}
                    onSave={(next) => {
                      onChange(tools.map((x) => (x.slug === t.slug ? next : x)))
                      setEditing(null)
                    }}
                  />
                </div>
              )}
            </li>
          ))}
        </ul>
        {filtered.length === 0 && <p className="px-4 py-10 text-center text-sm text-muted-foreground">No tools match that search.</p>}
      </div>

      {shown < filtered.length && (
        <button type="button" className={btnGhost} onClick={() => setShown(shown + 50)}>
          Show 50 more ({(filtered.length - shown).toLocaleString()} left)
        </button>
      )}
    </div>
  )
}

function FeaturedTab({
  tools,
  order,
  onChange,
}: {
  tools: Tool[]
  order: string[]
  onChange: (order: string[], tools: Tool[]) => void
}) {
  const [query, setQuery] = useState('')
  const bySlug = useMemo(() => new Map(tools.map((t) => [t.slug, t])), [tools])
  // Featured flag is the truth; order only arranges this shortlist.
  const featured = syncFeaturedOrder(order, tools)
    .map((slug) => bySlug.get(slug))
    .filter((t): t is Tool => Boolean(t))
  const today = todaysFeatured(tools)
  const todaySlugs = new Set(today.map((t) => t.slug))
  const candidates = query.trim()
    ? tools.filter((t) => !order.includes(t.slug) && t.name.toLowerCase().includes(query.trim().toLowerCase())).slice(0, 6)
    : []

  function move(index: number, dir: -1 | 1) {
    const next = [...order]
    const target = index + dir
    if (target < 0 || target >= next.length) return
    ;[next[index], next[target]] = [next[target], next[index]]
    onChange(next, tools)
  }

  return (
    <div className="space-y-6">
      <PageHead
        title="Featured"
        sub="Pick which tools are featured. The homepage shows 6 at a time and rotates daily through all featured tools in alphabetical order, so the order below does not set the homepage order — it is just your shortlist."
      />

      <Card title={`On the homepage today — ${today.length} of ${featured.length} featured`}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {today.map((t) => (
            <div key={t.slug} className="rounded-lg border bg-background p-4">
              <p className="flex items-center justify-between text-sm font-medium">
                {t.name}
                <span className="rounded-full bg-brand/12 px-2 py-0.5 text-xs font-medium text-brand">Today</span>
              </p>
              <p className="mt-0.5 font-mono text-xs text-muted-foreground">{t.host}</p>
              {t.tagline && <p className="mt-2 text-sm text-muted-foreground">{t.tagline}</p>}
            </div>
          ))}
          {featured.length === 0 && <p className="text-sm text-muted-foreground">No featured tools yet. Add one below.</p>}
        </div>
      </Card>

      <Card title="Add a tool to Featured">
        <input type="search" className={inputCls} placeholder="Type a tool name (e.g. Figma, Framer, Linear)…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search tools to feature" />
        {query.trim() && candidates.length === 0 && (
          <p className="mt-3 text-sm text-muted-foreground" aria-live="polite">No unfeatured tool matches that name.</p>
        )}
        {candidates.length > 0 && (
          <ul className="mt-3 divide-y rounded-lg border">
            {candidates.map((t) => (
              <li key={t.slug} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                <span>
                  <span className="font-medium">{t.name}</span>{' '}
                  <span className="font-mono text-xs text-muted-foreground">{t.host}</span>
                </span>
                <button
                  type="button"
                  className={btnGhost}
                  onClick={() => {
                    onChange([...order, t.slug], tools.map((x) => (x.slug === t.slug ? { ...x, featured: true } : x)))
                    setQuery('')
                  }}
                >
                  <Plus className="size-4" aria-hidden="true" /> Feature
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <div className="overflow-hidden rounded-lg border bg-card">
        <p className="border-b px-4 py-3 text-sm text-muted-foreground">
          All featured tools ({featured.length}) — arrows reorder this shortlist only; the homepage rotation is daily and alphabetical
        </p>
        <ul className="divide-y">
          {featured.map((t, i) => (
            <li key={t.slug} className="flex items-center gap-3 px-4 py-3">
              <span className="font-mono text-xs text-muted-foreground">#{i + 1}</span>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 text-sm font-medium">
                  <span className="truncate">{t.name}</span>
                  {todaySlugs.has(t.slug) && <span className="rounded-full bg-brand/12 px-2 py-0.5 text-xs font-medium text-brand">Today</span>}
                </p>
                <p className="truncate font-mono text-xs text-muted-foreground">{t.host} · {t.pricing}</p>
              </div>
              <button type="button" className={btnGhost} aria-label={`Move ${t.name} up`} disabled={i === 0} onClick={() => move(i, -1)}>
                <ArrowUp className="size-4" aria-hidden="true" />
              </button>
              <button type="button" className={btnGhost} aria-label={`Move ${t.name} down`} disabled={i === featured.length - 1} onClick={() => move(i, 1)}>
                <ArrowDown className="size-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                className={cn(btnGhost, 'text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950')}
                aria-label={`Remove ${t.name} from featured`}
                onClick={() => {
                  if (!window.confirm(`Remove ${t.name} from featured?`)) return
                  onChange(
                    order.filter((slug) => slug !== t.slug),
                    tools.map((x) => (x.slug === t.slug ? { ...x, featured: false } : x)),
                  )
                }}
              >
                <Trash2 className="size-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
        {featured.length === 0 && (
          <p className="px-4 py-10 text-center text-sm text-muted-foreground">No featured tools yet. Search above to add one.</p>
        )}
      </div>
    </div>
  )
}

function CategoriesTab({ tools, categories, onChange }: { tools: Tool[]; categories: Category[]; onChange: (c: Category[]) => void }) {
  const [editing, setEditing] = useState<string | null>(null)
  const [newName, setNewName] = useState('')
  const [error, setError] = useState('')

  return (
    <div className="space-y-4">
      <PageHead title="Categories" sub="Names, descriptions, order and groups for the directory sidebar." />
      <div className="overflow-hidden rounded-lg border bg-card">
        <ul className="divide-y">
          {[...categories].sort((a, b) => a.order - b.order).map((c) => (
            <li key={c.slug} className="px-4 py-3">
              <div className="flex items-center gap-3">
                <span className="font-mono text-xs text-muted-foreground">{String(c.order).padStart(2, '0')}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{c.name}</p>
                  <p className="truncate text-sm text-muted-foreground">{c.description}</p>
                </div>
                <span className="shrink-0 font-mono text-xs text-muted-foreground">
                  {c.group} · {tools.filter((t) => t.category === c.slug).length} tools
                </span>
                <button type="button" className={btnGhost} onClick={() => setEditing(editing === c.slug ? null : c.slug)}>
                  <Pencil className="size-4" aria-hidden="true" /> Edit
                </button>
              </div>
              {editing === c.slug && (
                <CategoryForm
                  category={c}
                  onCancel={() => setEditing(null)}
                  onSave={(next) => {
                    onChange(categories.map((x) => (x.slug === c.slug ? next : x)))
                    setEditing(null)
                  }}
                />
              )}
            </li>
          ))}
        </ul>
        {categories.length === 0 && (
          <p className="px-4 py-10 text-center text-sm text-muted-foreground">No categories yet. Add the first one below.</p>
        )}
      </div>

      <Card title="Add a category">
        <form
          className="flex flex-wrap gap-3"
          onSubmit={(e) => {
            e.preventDefault()
            const name = newName.trim()
            if (!name) return
            const slug = slugify(name)
            if (!slug) { setError('That name does not produce a usable slug. Try letters or numbers.'); return }
            if (categories.some((c) => c.slug === slug)) {
              setError(`A category with the slug "${slug}" already exists. Pick a different name.`)
              return
            }
            setError('')
            onChange([
              ...categories,
              { slug, name, description: '', order: Math.max(...categories.map((c) => c.order), 0) + 1, group: 'Design' },
            ])
            setNewName('')
          }}
        >
          <input type="text" className={cn(inputCls, 'min-w-56 flex-1')} placeholder="Category name, e.g. Chrome Extensions" value={newName} onChange={(e) => setNewName(e.target.value)} aria-label="New category name" />
          <button type="submit" className={btnPrimary}><Plus className="size-4" aria-hidden="true" /> Add category</button>
        </form>
        {error && <p role="alert" className="mt-3 text-sm text-red-600 dark:text-red-400">{error}</p>}
      </Card>
    </div>
  )
}

function CategoryForm({ category, onSave, onCancel }: { category: Category; onSave: (c: Category) => void; onCancel: () => void }) {
  const [draft, setDraft] = useState(category)
  return (
    <form
      className="mt-3 grid gap-4 rounded-lg border bg-muted/40 p-5 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault()
        onSave(draft)
      }}
    >
      <div>
        <label className={labelCls} htmlFor="cf-name">Name</label>
        <input id="cf-name" className={inputCls} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} required />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className={labelCls} htmlFor="cf-order">Order</label>
          <input id="cf-order" type="number" className={inputCls} value={draft.order} onChange={(e) => setDraft({ ...draft, order: Number(e.target.value) || 0 })} />
        </div>
        <div>
          <label className={labelCls} htmlFor="cf-group">Group</label>
          <select id="cf-group" className={inputCls} value={draft.group} onChange={(e) => setDraft({ ...draft, group: e.target.value as Category['group'] })}>
            {CATEGORY_GROUPS.map((g) => (
              <option key={g} value={g}>{g}</option>
            ))}
          </select>
        </div>
      </div>
      <div className="sm:col-span-2">
        <label className={labelCls} htmlFor="cf-desc">Description</label>
        <input id="cf-desc" className={inputCls} value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
      </div>
      <div className="flex justify-end gap-2 sm:col-span-2">
        <button type="button" className={btnGhost} onClick={onCancel}>Cancel</button>
        <button type="submit" className={btnPrimary}>Save category</button>
      </div>
    </form>
  )
}

function JobsTab({ tools }: { tools: Tool[] }) {
  const [view, setView] = useState<'feed' | 'portals'>('feed')
  const [syncNote, setSyncNote] = useState<string | null>(null)
  const portals = tools.filter((t) => t.category === 'job-portals')
  const sources = [
    { name: 'Remote OK', url: 'remoteok.com/api', newsletter: true },
    { name: 'Remotive', url: 'remotive.com/api/remote-jobs?category=design', newsletter: false },
    { name: 'We Work Remotely', url: 'weworkremotely.com/categories/remote-design-jobs.rss', newsletter: true },
  ]

  return (
    <div className="space-y-6">
      <PageHead title="Jobs & portals" sub={`Demo job listings (no live feed connected yet) and the ${portals.length} curated job portals in the index.`} />

      <div className="flex gap-1 rounded-lg border bg-card p-1 w-fit" role="tablist" aria-label="Jobs view">
        {(
          [
            ['feed', `Feed (${SEED_JOBS.length})`],
            ['portals', `Portals (${portals.length})`],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={view === id}
            onClick={() => setView(id)}
            className={cn('min-h-11 rounded-md px-3 py-1.5 text-sm outline-none transition-colors focus-visible:ring-4 focus-visible:ring-brand/30 md:min-h-9', view === id ? 'bg-muted font-medium' : 'text-muted-foreground hover:text-foreground')}
          >
            {label}
          </button>
        ))}
      </div>

      {view === 'feed' ? (
        <>
          <div className="grid gap-4 lg:grid-cols-3">
            {sources.map((s) => (
              <Card key={s.name}>
                <p className="flex items-center justify-between font-medium">
                  {s.name}
                  <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">Not connected</span>
                </p>
                <p className="mt-1 truncate font-mono text-xs text-muted-foreground">{s.url}</p>
                <p className="mt-3 text-sm text-muted-foreground">Demo feed — live sync connects with the backend.</p>
                <p className="mt-3">
                  <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium', s.newsletter ? 'bg-brand/12 text-brand' : 'bg-muted text-muted-foreground')}>
                    {s.newsletter ? 'Allowed in newsletter' : 'Site display only'}
                  </span>
                </p>
              </Card>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3">
            {syncNote && <p aria-live="polite" className="text-sm text-muted-foreground">{syncNote}</p>}
            <button
              type="button"
              className={btnGhost}
              onClick={() => setSyncNote('Demo only — no sync ran and no listings were fetched.')}
            >
              <RotateCcw className="size-4" aria-hidden="true" /> Sync now (demo)
            </button>
          </div>

          <div className="overflow-hidden rounded-lg border bg-card">
            <ul className="divide-y">
              {SEED_JOBS.map((job, i) => (
                <li key={i} className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm">
                  <span className="w-36 shrink-0 font-mono text-xs text-muted-foreground">{job.source}</span>
                  <span className="min-w-0 flex-1">
                    <span className="font-medium">{job.title}</span>{' '}
                    <span className="text-muted-foreground">· {job.company}</span>
                  </span>
                  <span className="font-mono text-xs text-muted-foreground">{job.posted}</span>
                  <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">Demo</span>
                </li>
              ))}
            </ul>
          </div>
        </>
      ) : (
        <div className="overflow-hidden rounded-lg border bg-card">
          <ul className="divide-y">
            {portals.slice(0, 50).map((t) => (
              <li key={t.slug} className="flex items-center gap-3 px-4 py-3 text-sm">
                <span className="min-w-0 flex-1">
                  <span className="font-medium">{t.name}</span>{' '}
                  <span className="font-mono text-xs text-muted-foreground">{t.host}</span>
                </span>
                <span className="font-mono text-xs text-muted-foreground">{t.pricing}</span>
              </li>
            ))}
          </ul>
          {portals.length === 0 && (
            <p className="px-4 py-10 text-center text-sm text-muted-foreground">No job portals in the index yet.</p>
          )}
          {portals.length > 50 && (
            <p className="border-t px-4 py-3 text-sm text-muted-foreground">Showing 50 of {portals.length} portals. Edit them in the Tools tab.</p>
          )}
        </div>
      )}
    </div>
  )
}

function BlogTab({ posts, onChange }: { posts: BlogPost[]; onChange: (p: BlogPost[]) => void }) {
  const [title, setTitle] = useState('')
  return (
    <div className="space-y-4">
      <PageHead title="Blog" sub="Demo drafts only — there is no live blog yet, so nothing here is published on the site." />
      <div className="overflow-hidden rounded-lg border bg-card">
        <ul className="divide-y">
          {posts.map((p) => (
            <li key={p.id} className="flex items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{p.title}</p>
                <p className="font-mono text-xs text-muted-foreground">{p.date}</p>
              </div>
              <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium', p.status === 'Published' ? 'bg-brand/12 text-brand' : 'bg-muted text-muted-foreground')}>
                {p.status === 'Published' ? 'Ready (demo)' : 'Draft'}
              </span>
              <button
                type="button"
                className={btnGhost}
                onClick={() => onChange(posts.map((x) => (x.id === p.id ? { ...x, status: x.status === 'Draft' ? 'Published' : 'Draft' } : x)))}
              >
                {p.status === 'Draft' ? 'Mark ready (demo)' : 'Back to draft'}
              </button>
              <button
                type="button"
                className={cn(btnGhost, 'text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950')}
                aria-label={`Delete draft ${p.title}`}
                onClick={() => {
                  if (window.confirm(`Delete the draft "${p.title}"?`)) onChange(posts.filter((x) => x.id !== p.id))
                }}
              >
                <Trash2 className="size-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
        {posts.length === 0 && (
          <p className="px-4 py-10 text-center text-sm text-muted-foreground">No drafts yet. Create the first one below.</p>
        )}
      </div>
      <Card title="New post">
        <form
          className="flex flex-wrap gap-3"
          onSubmit={(e) => {
            e.preventDefault()
            if (!title.trim()) return
            onChange([{ id: `p${Date.now()}`, title: title.trim(), status: 'Draft', date: new Date().toISOString().slice(0, 10) }, ...posts])
            setTitle('')
          }}
        >
          <input type="text" className={cn(inputCls, 'min-w-56 flex-1')} placeholder="Post title" value={title} onChange={(e) => setTitle(e.target.value)} aria-label="New post title" />
          <button type="submit" className={btnPrimary}><Plus className="size-4" aria-hidden="true" /> Create draft</button>
        </form>
        <p className="mt-4 text-sm text-muted-foreground">Demo only — the blog editor and real publishing come with the Supabase setup. "Ready (demo)" does not put a post on the site.</p>
      </Card>
    </div>
  )
}

function MediaTab() {
  const [files, setFiles] = useState<{ name: string; url: string }[]>([])
  const inputRef = useRef<HTMLInputElement>(null)
  return (
    <div className="space-y-6">
      <PageHead title="Media" sub="Images for blog posts, tool pages and social sharing." />
      <Card title="Upload">
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          aria-label="Upload images"
          onChange={(e) => {
            const picked = [...(e.target.files ?? [])].map((f) => ({ name: f.name, url: URL.createObjectURL(f) }))
            setFiles((prev) => [...picked, ...prev])
          }}
        />
        <button type="button" className={btnPrimary} onClick={() => inputRef.current?.click()}>
          <Upload className="size-4" aria-hidden="true" /> Upload images
        </button>
        <p className="mt-4 text-sm text-muted-foreground">
          Demo preview only — files stay in this browser. With Supabase, uploads go to storage and get public URLs.
        </p>
      </Card>
      {files.length === 0 && (
        <p className="rounded-lg border border-dashed px-4 py-10 text-center text-sm text-muted-foreground">
          No images yet. Uploads preview here in this browser only.
        </p>
      )}
      {files.length > 0 && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {files.map((f) => (
            <figure key={f.url} className="overflow-hidden rounded-lg border bg-card">
              {/* eslint-disable-next-line @next/next/no-img-element -- local demo preview */}
              <img src={f.url} alt={f.name} className="aspect-video w-full object-cover" />
              <figcaption className="flex items-center justify-between gap-2 px-3 py-1">
                <span className="truncate font-mono text-xs text-muted-foreground">{f.name}</span>
                <button
                  type="button"
                  className="inline-flex min-h-11 shrink-0 items-center text-sm font-medium text-red-600 hover:underline dark:text-red-400 md:min-h-9"
                  aria-label={`Remove ${f.name}`}
                  onClick={() => {
                    if (window.confirm(`Remove ${f.name} from this preview?`)) {
                      URL.revokeObjectURL(f.url)
                      setFiles((prev) => prev.filter((x) => x.url !== f.url))
                    }
                  }}
                >
                  Remove
                </button>
              </figcaption>
            </figure>
          ))}
        </div>
      )}
    </div>
  )
}

function NewsletterTab({ tools, posts }: { tools: Tool[]; posts: BlogPost[] }) {
  const [subject, setSubject] = useState('')
  const [sent, setSent] = useState(false)
  const newTools = tools.filter((t) => Date.now() - new Date(t.addedAt).getTime() < 14 * 24 * 3600 * 1000).length
  const published = posts.filter((p) => p.status === 'Published').length
  const eligible = newTools >= 3 || published >= 1

  return (
    <div className="space-y-6">
      <PageHead title="Newsletter" sub="Weekly digest of new tools and posts, sent only when there is enough new content." />
      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { label: 'Subscribers (not connected)', value: '—' },
          { label: 'New tools (14 days)', value: String(newTools) },
          { label: 'Next send', value: eligible ? 'Eligible' : 'Waiting' },
        ].map((s) => (
          <div key={s.label} className="rounded-lg border bg-card p-5">
            <p className="text-sm text-muted-foreground">{s.label}</p>
            <p className="mt-2 text-3xl font-semibold tracking-tight leading-tight">{s.value}</p>
          </div>
        ))}
      </div>
      <Card title="Compose">
        <label className={labelCls} htmlFor="nl-subject">Subject</label>
        <input id="nl-subject" className={inputCls} placeholder="This week in DesignIndex…" value={subject} onChange={(e) => setSubject(e.target.value)} />
        <p className="mt-3 text-sm text-muted-foreground">
          Rule: send weekly, only with at least 3 new tools or 1 new blog post. Mode: approve first — nothing sends without your click.
        </p>
        <button type="button" className={cn(btnPrimary, 'mt-4')} disabled={!subject.trim()} onClick={() => setSent(true)}>
          <Mail className="size-4" aria-hidden="true" /> {sent ? 'Draft saved (demo)' : 'Save draft'}
        </button>
        <p className="mt-4 text-sm text-muted-foreground">Subscriber list and sending connect with the backend later.</p>
      </Card>
    </div>
  )
}

type SubmissionsMode = 'demo' | 'loading' | 'real' | 'setup' | 'error'

function SubmissionsTab({
  mode,
  real,
  demo,
  categories,
  error,
  onDemoChange,
  onReview,
  onDelete,
  onRefresh,
}: {
  mode: SubmissionsMode
  real: ToolSubmission[]
  demo: Submission[]
  categories: Category[]
  error: string | null
  onDemoChange: (s: Submission[]) => void
  onReview: (id: string, status: 'approved' | 'rejected') => Promise<void>
  onDelete: (id: string) => Promise<void>
  onRefresh: () => void
}) {
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all')
  const [busyId, setBusyId] = useState<string | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const categoryName = (slug: string) => categories.find((c) => c.slug === slug)?.name ?? slug
  const counts = {
    all: real.length,
    pending: real.filter((s) => s.status === 'pending').length,
    approved: real.filter((s) => s.status === 'approved').length,
    rejected: real.filter((s) => s.status === 'rejected').length,
  }
  const visible = real.filter((s) => filter === 'all' || s.status === filter)

  async function review(id: string, status: 'approved' | 'rejected', name: string) {
    if (status === 'rejected' && !window.confirm(`Reject the submission "${name}"?`)) return
    setBusyId(id)
    setActionError(null)
    try {
      await onReview(id, status)
    } catch {
      setActionError('Could not update that submission. Check your connection and try again.')
    } finally {
      setBusyId(null)
    }
  }

  async function remove(id: string, name: string) {
    if (!window.confirm(`Delete the submission "${name}" for good?`)) return
    setBusyId(id)
    setActionError(null)
    try {
      await onDelete(id)
    } catch {
      setActionError('Could not delete that submission. Check your connection and try again.')
    } finally {
      setBusyId(null)
    }
  }

  async function copyToolFile(submission: ToolSubmission) {
    const { content } = submissionToToolFile(submission)
    try {
      await navigator.clipboard.writeText(content)
    } catch {
      const area = document.createElement('textarea')
      area.value = content
      document.body.appendChild(area)
      area.select()
      document.execCommand('copy')
      area.remove()
    }
    setCopiedId(submission.id)
    setTimeout(() => setCopiedId(null), 2500)
  }

  function downloadToolFile(submission: ToolSubmission) {
    const { filename, content } = submissionToToolFile(submission)
    download(filename, content, 'text/markdown')
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <PageHead
          title="Submissions"
          sub="Tools people suggested through the site's Submit form. Nothing goes live until you approve it."
        />
        {mode !== 'demo' && (
          <button type="button" className={btnGhost} onClick={onRefresh} disabled={mode === 'loading'}>
            <RotateCcw className="size-4" aria-hidden="true" /> Refresh
          </button>
        )}
      </div>

      {mode === 'setup' && (
        <div role="alert" className="rounded-lg border border-dashed bg-muted/40 px-4 py-4 text-sm leading-relaxed">
          <p className="font-medium text-foreground">One setup step left: create the submissions table.</p>
          <p className="mt-1 text-muted-foreground">
            In Supabase, open the SQL Editor for this project, paste the SQL from{' '}
            <span className="font-mono text-[13px] text-foreground">supabase/tool-submissions.sql</span> in the
            repo, and run it once. Then hit Refresh here. Until then the public form shows a
            &ldquo;not open yet&rdquo; message and no submissions can arrive.
          </p>
        </div>
      )}

      {mode === 'error' && (
        <p role="alert" className="rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300">
          {error ?? 'Could not load submissions.'}
        </p>
      )}
      {actionError && (
        <p role="alert" className="rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300">
          {actionError}
        </p>
      )}

      {mode === 'loading' && (
        <p className="rounded-lg border bg-card px-4 py-10 text-center text-sm text-muted-foreground">
          Loading submissions…
        </p>
      )}

      {(mode === 'real' || mode === 'setup' || mode === 'error') && mode !== 'setup' && (
        <>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter submissions">
            {(
              [
                ['all', 'All'],
                ['pending', 'Pending'],
                ['approved', 'Approved'],
                ['rejected', 'Rejected'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                aria-pressed={filter === id}
                onClick={() => setFilter(id)}
                className={cn(
                  'h-9 rounded-full border px-3 text-sm transition-colors',
                  filter === id
                    ? 'border-foreground bg-foreground font-medium text-background'
                    : 'bg-background text-muted-foreground hover:bg-muted hover:text-foreground',
                )}
              >
                {label} <span className="font-mono text-xs tabular-nums">{counts[id]}</span>
              </button>
            ))}
          </div>

          <div className="overflow-hidden rounded-lg border bg-card">
            <ul className="divide-y">
              {visible.map((s) => (
                <li key={s.id} className="flex flex-col gap-3 px-4 py-4">
                  <div className="flex flex-wrap items-start gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                        {s.name}
                        <span
                          className={cn(
                            'rounded-full px-2 py-0.5 text-xs font-medium capitalize',
                            s.status === 'pending'
                              ? 'bg-brand/12 text-brand'
                              : 'bg-muted text-muted-foreground',
                          )}
                        >
                          {s.status}
                        </span>
                      </p>
                      <p className="mt-0.5 text-sm text-muted-foreground">{s.tagline}</p>
                      <p className="mt-1 break-all font-mono text-xs text-muted-foreground">
                        <a href={s.url} target="_blank" rel="noopener noreferrer" className="hover:text-foreground hover:underline">
                          {s.url}
                        </a>{' '}
                        · {categoryName(s.category)} · {s.pricing} ·{' '}
                        {new Date(s.created_at).toLocaleDateString('en-GB', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </p>
                      {s.description && (
                        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">{s.description}</p>
                      )}
                      {(s.tags || s.submitter_email) && (
                        <p className="mt-1 text-xs text-muted-foreground">
                          {s.tags && <>Tags: {s.tags}</>}
                          {s.tags && s.submitter_email && ' · '}
                          {s.submitter_email && <>From: {s.submitter_email}</>}
                        </p>
                      )}
                    </div>
                    <div className="flex shrink-0 flex-wrap gap-2">
                      {s.status === 'pending' && (
                        <>
                          <button
                            type="button"
                            className={btnPrimary}
                            disabled={busyId === s.id}
                            onClick={() => review(s.id, 'approved', s.name)}
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            className={btnGhost}
                            disabled={busyId === s.id}
                            onClick={() => review(s.id, 'rejected', s.name)}
                          >
                            Reject
                          </button>
                        </>
                      )}
                      {s.status === 'approved' && (
                        <>
                          <button type="button" className={btnGhost} onClick={() => copyToolFile(s)}>
                            {copiedId === s.id ? 'Copied' : 'Copy as tool file'}
                          </button>
                          <button type="button" className={btnGhost} onClick={() => downloadToolFile(s)}>
                            <Download className="size-4" aria-hidden="true" /> .md
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        className={btnGhost}
                        aria-label={`Delete submission ${s.name}`}
                        disabled={busyId === s.id}
                        onClick={() => remove(s.id, s.name)}
                      >
                        <Trash2 className="size-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                  {s.status === 'approved' && (
                    <p className="text-xs text-muted-foreground">
                      Approved is not live yet. Save the tool file as{' '}
                      <span className="font-mono">.v0-cms/tools/{submissionToToolFile(s).filename}</span> and push
                      to publish it.
                    </p>
                  )}
                </li>
              ))}
            </ul>
            {visible.length === 0 && (
              <p className="px-4 py-10 text-center text-sm text-muted-foreground">
                {real.length === 0
                  ? 'No submissions yet. New ones from the site form land here as pending.'
                  : 'Nothing with this status.'}
              </p>
            )}
          </div>
        </>
      )}

      {mode === 'demo' && (
        <div className="overflow-hidden rounded-lg border bg-card">
          <ul className="divide-y">
            {demo.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{s.name}</p>
                  <p className="truncate font-mono text-xs text-muted-foreground">
                    {s.url} · {s.category}
                  </p>
                </div>
                <span
                  className={cn(
                    'rounded-full px-2 py-0.5 text-xs font-medium',
                    s.status === 'Pending' ? 'bg-brand/12 text-brand' : 'bg-muted text-muted-foreground',
                  )}
                >
                  {s.status}
                </span>
                {s.status === 'Pending' && (
                  <>
                    <button
                      type="button"
                      className={btnPrimary}
                      onClick={() => onDemoChange(demo.map((x) => (x.id === s.id ? { ...x, status: 'Approved' } : x)))}
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      className={btnGhost}
                      onClick={() => {
                        if (window.confirm(`Reject the submission "${s.name}"?`)) {
                          onDemoChange(demo.map((x) => (x.id === s.id ? { ...x, status: 'Rejected' } : x)))
                        }
                      }}
                    >
                      Reject
                    </button>
                  </>
                )}
              </li>
            ))}
          </ul>
          {demo.length === 0 && (
            <p className="px-4 py-10 text-center text-sm text-muted-foreground">No submissions yet.</p>
          )}
          <p className="border-t px-4 py-3 text-sm text-muted-foreground">
            Demo mode — sign in with the admin Google account to see real submissions from the site form.
          </p>
        </div>
      )}
    </div>
  )
}


function download(filename: string, content: string, type: string) {
  const blob = new Blob([content], { type })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = filename
  a.click()
  URL.revokeObjectURL(a.href)
}

function ImportExportTab({
  tools,
  categories,
  onImport,
}: {
  tools: Tool[]
  categories: Category[]
  onImport: (t: Tool[]) => void
}) {
  const [message, setMessage] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  function exportCsv() {
    const rows = [
      'name,url,category,pricing,tagline,featured,addedAt',
      ...tools.map((t) =>
        [t.name, t.url, t.category, t.pricing, t.tagline ?? '', String(t.featured), t.addedAt.slice(0, 10)]
          .map((v) => `"${String(v).replace(/"/g, '""')}"`)
          .join(','),
      ),
    ]
    download('designindex-tools.csv', rows.join('\n'), 'text/csv')
  }

  function importCsv(text: string) {
    const rows = parseCsv(text)
    if (rows.length === 0) {
      setMessage('That CSV is empty.')
      return
    }
    // Map columns by header name when present, else assume export order.
    const header = rows[0].map((c) => c.trim().toLowerCase())
    const hasHeader = header.includes('name') && header.includes('url')
    const col = (name: string, fallback: number) => {
      const i = hasHeader ? header.indexOf(name) : -1
      return i >= 0 ? i : fallback
    }
    const idx = {
      name: col('name', 0), url: col('url', 1), category: col('category', 2),
      pricing: col('pricing', 3), tagline: col('tagline', 4),
      featured: col('featured', 5), addedAt: col('addedat', 6),
    }
    const catSlugs = new Set(categories.map((c) => c.slug))
    const existing = new Set(tools.map((t) => t.slug))
    const added: Tool[] = []
    let skipped = 0
    for (const cells of rows.slice(hasHeader ? 1 : 0)) {
      const name = (cells[idx.name] ?? '').trim()
      const url = (cells[idx.url] ?? '').trim()
      if (!name || !url) { skipped++; continue }
      const slug = slugify(name)
      if (!slug || existing.has(slug)) { skipped++; continue }
      existing.add(slug)
      const category = (cells[idx.category] ?? '').trim()
      const pricing = (cells[idx.pricing] ?? '').trim()
      const addedAt = (cells[idx.addedAt] ?? '').trim()
      added.push({
        slug,
        name,
        url,
        host: safeHost(url),
        builtIn: false,
        category: catSlugs.has(category) ? category : categories[0]?.slug ?? '',
        pricing: (PRICINGS as string[]).includes(pricing) ? (pricing as Pricing) : 'Free',
        tagline: (cells[idx.tagline] ?? '').trim() || undefined,
        featured: (cells[idx.featured] ?? '').trim().toLowerCase() === 'true',
        addedAt: /^\d{4}-\d{2}-\d{2}/.test(addedAt) ? addedAt.slice(0, 10) : new Date().toISOString().slice(0, 10),
      })
    }
    if (added.length > 0) onImport([...added, ...tools])
    setMessage(
      added.length > 0
        ? `Imported ${added.length} new tool${added.length === 1 ? '' : 's'} into the demo data${skipped ? `; skipped ${skipped} duplicate or incomplete row${skipped === 1 ? '' : 's'}` : ''}.`
        : 'No new tools found in that CSV (duplicates and incomplete rows are skipped).',
    )
  }

  return (
    <div className="space-y-6">
      <PageHead title="Import / export" sub="Move the index in and out as CSV or JSON. This is the one place for backups." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Import CSV">
          <input
            ref={fileRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            aria-label="Import CSV file"
            onChange={async (e) => {
              const file = e.target.files?.[0]
              e.target.value = ''
              if (file) importCsv(await file.text())
            }}
          />
          <button type="button" className={btnPrimary} onClick={() => fileRef.current?.click()}>
            <Upload className="size-4" aria-hidden="true" /> Import CSV
          </button>
          <p className="mt-4 text-sm text-muted-foreground">
            Columns: <span className="font-mono text-xs">name,url,category,pricing,tagline,featured,addedAt</span> — the
            same file Export produces re-imports cleanly, commas in taglines included. Category uses the slug
            (e.g. <span className="font-mono text-xs">chrome-extensions</span>). Duplicates are skipped.
          </p>
          {message && <p aria-live="polite" className="mt-3 text-sm font-medium">{message}</p>}
        </Card>
        <Card title="Export">
          <div className="flex flex-wrap gap-3">
            <button type="button" className={btnGhost} onClick={exportCsv}>
              <Download className="size-4" aria-hidden="true" /> Tools as CSV
            </button>
            <button
              type="button"
              className={btnGhost}
              onClick={() => download('designindex-data.json', JSON.stringify({ tools, categories }, null, 2), 'application/json')}
            >
              <Download className="size-4" aria-hidden="true" /> Full backup (JSON)
            </button>
          </div>
          <p className="mt-4 text-sm text-muted-foreground">Exports reflect the current demo data, including your edits.</p>
        </Card>
      </div>
    </div>
  )
}

function LinkCheckerTab({
  tools,
  results,
  onResults,
  progress,
  onProgress,
  onToolsChange,
}: {
  tools: Tool[]
  results: LinkResult[]
  onResults: (r: LinkResult[]) => void
  progress: CheckProgress | null
  onProgress: (p: CheckProgress | null) => void
  onToolsChange: (tools: Tool[]) => void
}) {
  const [batch, setBatch] = useState(60)
  const [offset, setOffset] = useState(0)
  const [running, setRunning] = useState(false)
  const [filter, setFilter] = useState('All')
  const [checkedAt, setCheckedAt] = useState<string | null>(null)
  const [error, setError] = useState('')
  const byUrl = useMemo(() => new Map(tools.map((t) => [t.url, t])), [tools])
  const [fixes, setFixes] = useState<Record<string, string | null>>({})
  const [fixing, setFixing] = useState<string | null>(null)

  const allUrls = useMemo(
    () => [...new Set(tools.filter((t) => !t.builtIn).map((t) => t.url))],
    [tools],
  )

  // Resume where the last batch stopped instead of re-checking the first
  // N tools every time. The offset survives reloads.
  useEffect(() => {
    const stored = Number(localStorage.getItem(LINK_OFFSET_KEY))
    if (Number.isFinite(stored) && stored > 0) setOffset(stored)
  }, [])

  function saveOffset(next: number) {
    setOffset(next)
    try {
      localStorage.setItem(LINK_OFFSET_KEY, String(next))
    } catch {
      setError('Progress could not be saved in this browser, so the next batch may repeat some links.')
    }
  }

  function candidates(url: string): string[] {
    try {
      const u = new URL(url)
      const out = new Set<string>()
      const https = new URL(url); https.protocol = 'https:'; out.add(https.toString())
      const www = new URL(https.toString())
      www.hostname = www.hostname.startsWith('www.') ? www.hostname.slice(4) : `www.${www.hostname}`
      out.add(www.toString())
      out.add(`${https.origin}/`)
      out.add(`${www.origin}/`)
      if (u.pathname !== '/') out.add(`${https.origin}${u.pathname.replace(/\/+$/, '')}`)
      out.delete(url)
      return [...out]
    } catch {
      return []
    }
  }

  async function findFix(url: string): Promise<string | null> {
    const tries = candidates(url)
    if (!tries.length) return null
    const res = await fetch('/api/link-check', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ urls: tries }),
    })
    if (!res.ok) return null
    const data = await res.json()
    const good = (data.results ?? []).find((r: LinkResult) => r.status === 'OK' || r.status === 'Redirect')
    return good ? (good.finalUrl ?? good.url) : null
  }

  async function fixOne(url: string) {
    setFixing(url)
    try {
      const fix = await findFix(url)
      setFixes((f) => ({ ...f, [url]: fix }))
    } catch {
      setFixes((f) => ({ ...f, [url]: null }))
    } finally {
      setFixing(null)
    }
  }

  async function fixAll() {
    const brokenUrls = results.filter((r) => r.status === 'Broken' || r.status === 'Timeout').map((r) => r.url)
    onProgress({ label: 'Finding fixes for broken links…', done: 0, total: brokenUrls.length })
    for (let i = 0; i < brokenUrls.length; i++) {
      try {
        const fix = await findFix(brokenUrls[i])
        setFixes((f) => ({ ...f, [brokenUrls[i]]: fix }))
      } catch {
        setFixes((f) => ({ ...f, [brokenUrls[i]]: null }))
      }
      onProgress({ label: 'Finding fixes for broken links…', done: i + 1, total: brokenUrls.length })
    }
    setTimeout(() => onProgress(null), 1200)
  }

  function applyFix(oldUrl: string, newUrl: string) {
    onToolsChange(tools.map((t) => (t.url === oldUrl ? { ...t, url: newUrl, host: safeHost(newUrl) } : t)))
    onResults(results.map((r) => (r.url === oldUrl ? { ...r, url: newUrl, status: 'OK', note: 'Fixed' } : r)))
    setFixes((f) => { const next = { ...f }; delete next[oldUrl]; return next })
  }

  function removeTool(url: string) {
    const name = byUrl.get(url)?.name ?? url
    if (!window.confirm(`Remove ${name} from the demo data?`)) return
    onToolsChange(tools.filter((t) => t.url !== url))
    onResults(results.filter((r) => r.url !== url))
  }

  async function run() {
    setRunning(true)
    setError('')
    const startAt = offset >= allUrls.length ? 0 : offset
    const urls = allUrls.slice(startAt, startAt + batch)
    const collected: LinkResult[] = []
    onProgress({ label: 'Checking links…', done: 0, total: urls.length })
    try {
      // Small chunks so progress moves as each batch returns.
      for (let i = 0; i < urls.length; i += 25) {
        const chunk = urls.slice(i, i + 25)
        const res = await fetch('/api/link-check', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ urls: chunk }),
        })
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const data = await res.json()
        collected.push(...(data.results ?? []))
        // Merge into earlier batches by URL so a full sweep accumulates.
        const merged = new Map(results.map((r) => [r.url, r]))
        for (const r of collected) merged.set(r.url, r)
        onResults([...merged.values()])
        onProgress({ label: 'Checking links…', done: Math.min(i + chunk.length, urls.length), total: urls.length })
        setCheckedAt(new Date(data.checkedAt ?? Date.now()).toLocaleString())
      }
      // Advance the resume point; wrap to the start after the last tool.
      saveOffset(startAt + urls.length >= allUrls.length ? 0 : startAt + urls.length)
    } catch {
      // Keep the resume point at the first unchecked link.
      saveOffset(startAt + collected.length)
      setError(
        collected.length
          ? `The check stopped after ${collected.length} of ${urls.length} links in this batch. Run again to resume from link ${(startAt + collected.length + 1).toLocaleString()}.`
          : 'The link check could not run. Is the dev server running?',
      )
    } finally {
      setRunning(false)
      setTimeout(() => onProgress(null), 1200)
    }
  }

  const filters = ['All', 'OK', 'Redirect', 'Broken', 'Blocked', 'Timeout']
  const shown = results.filter((r) => filter === 'All' || r.status === filter)

  return (
    <div className="space-y-6">
      <PageHead title="Link checker" sub="Probe outbound URLs for redirects and broken endpoints, in batches that resume where you left off." />
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-medium">Link health auditor</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Checks run on the server, so results are real HTTP statuses — not browser guesses. Batches move through
              all {allUrls.length.toLocaleString()} links in order
              {offset > 0 && offset < allUrls.length
                ? <> — the next batch starts at link {(offset + 1).toLocaleString()}</>
                : <> — the next batch starts at the beginning</>}
              .{checkedAt && <> Last checked: {checkedAt}.</>}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <select className={cn(inputCls, 'w-auto')} value={batch} onChange={(e) => setBatch(Number(e.target.value))} aria-label="How many URLs to check in the next batch">
              <option value={20}>Next 20 URLs</option>
              <option value={60}>Next 60 URLs</option>
              <option value={200}>Next 200 URLs</option>
              <option value={500}>Next 500 URLs</option>
              <option value={100000}>All remaining URLs</option>
            </select>
            {offset > 0 && (
              <button type="button" className={btnGhost} disabled={running} onClick={() => saveOffset(0)}>
                Start over
              </button>
            )}
            <button type="button" className={btnPrimary} disabled={running} onClick={run}>
              <Play className="size-4" aria-hidden="true" /> {running ? 'Checking…' : offset > 0 ? 'Run next batch' : 'Run check'}
            </button>
          </div>
        </div>
        <div className="mt-4 min-h-[3.25rem]" aria-live="polite">
          {progress ? (
            <ProgressBar progress={progress} />
          ) : (
            <p className="text-sm text-muted-foreground">
              {results.length > 0
                ? `${results.length.toLocaleString()} link${results.length === 1 ? '' : 's'} checked so far this session.`
                : 'No check running.'}
            </p>
          )}
        </div>
        {error && <p role="alert" className="mt-3 text-sm text-red-600 dark:text-red-400">{error}</p>}
      </Card>

      {results.length === 0 && !running && (
        <p className="rounded-lg border border-dashed px-4 py-10 text-center text-sm text-muted-foreground">
          No results yet. Run a batch above — repeat runs continue through the whole index instead of re-checking the same first links.
        </p>
      )}
      {results.length > 0 && (
        <>
          <div className="flex flex-wrap items-center gap-1">
            {results.some((r) => r.status === 'Broken' || r.status === 'Timeout') && (
              <button type="button" className={cn(btnPrimary, 'mr-2')} disabled={running || fixing !== null} onClick={fixAll}>
                Fix all broken ({results.filter((r) => r.status === 'Broken' || r.status === 'Timeout').length})
              </button>
            )}
            {filters.map((f) => (
              <button
                key={f}
                type="button"
                aria-pressed={filter === f}
                onClick={() => setFilter(f)}
                className={cn(
                  'min-h-11 rounded-md px-3 py-1.5 text-sm tabular-nums outline-none transition-colors focus-visible:ring-4 focus-visible:ring-brand/30 md:min-h-9',
                  filter === f ? 'bg-foreground font-medium text-background' : 'border bg-background text-muted-foreground hover:text-foreground',
                )}
              >
                {f} ({f === 'All' ? results.length : results.filter((r) => r.status === f).length})
              </button>
            ))}
            <button
              type="button"
              className={cn(btnGhost, 'ml-auto')}
              onClick={() => { onResults([]); setFixes({}) }}
            >
              Clear results
            </button>
          </div>
          <div className="overflow-hidden rounded-lg border bg-card">
            <ul className="divide-y">
              {shown.map((r, i) => (
                <li key={`${r.url}-${i}`} className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm">
                  <span className="w-44 shrink-0 truncate font-medium">{byUrl.get(r.url)?.name ?? safeHost(r.url)}</span>
                  <span className="min-w-0 flex-1 truncate font-mono text-xs text-muted-foreground">{r.url}</span>
                  <span
                    className={cn(
                      'rounded-full px-2 py-0.5 text-xs font-medium',
                      r.status === 'OK' && 'bg-brand/12 text-brand',
                      r.status === 'Broken' && 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300',
                      (r.status === 'Redirect' || r.status === 'Timeout' || r.status === 'Blocked') && 'bg-muted text-muted-foreground',
                    )}
                  >
                    {r.status}
                  </span>
                  <span className="w-40 truncate font-mono text-xs text-muted-foreground">{r.note}</span>
                  {(r.status === 'Broken' || r.status === 'Timeout') && (
                    <span className="flex w-full flex-wrap items-center gap-2 pl-0 sm:pl-44">
                      {fixes[r.url] === undefined && (
                        <button type="button" className={btnGhost} disabled={fixing !== null} onClick={() => fixOne(r.url)}>
                          {fixing === r.url ? 'Finding fix…' : 'Find fix'}
                        </button>
                      )}
                      {fixes[r.url] && (
                        <>
                          <span className="text-sm text-muted-foreground">Working alternative:</span>
                          <span className="min-w-0 truncate font-mono text-xs">{fixes[r.url]}</span>
                          <button type="button" className={btnPrimary} onClick={() => applyFix(r.url, fixes[r.url] as string)}>
                            Apply fix
                          </button>
                        </>
                      )}
                      {fixes[r.url] === null && (
                        <>
                          <span className="text-sm text-muted-foreground">No working alternative found — the site may be down or blocking checks.</span>
                          <button type="button" className={btnGhost} onClick={() => removeTool(r.url)}>
                            Remove tool
                          </button>
                        </>
                      )}
                    </span>
                  )}
                </li>
              ))}
            </ul>
            {shown.length === 0 && <p className="px-4 py-10 text-center text-sm text-muted-foreground">Nothing with that status in this batch.</p>}
          </div>
        </>
      )}
    </div>
  )
}

function AutomationsTab() {
  const [runs, setRuns] = useState<Record<string, string>>({})
  const jobs = [
    {
      id: 'fetch-jobs',
      name: 'Jobs Feed Sync',
      schedule: 'Every 6 hours',
      detail: 'Polls Remote OK, Remotive and We Work Remotely for new design roles.',
    },
    {
      id: 'send-newsletter',
      name: 'Newsletter Check',
      schedule: 'Weekly · 14d rule',
      detail: 'Mode: approve first. Minimum content: 3 new tools or 1 new blog post.',
    },
    {
      id: 'link-check',
      name: 'Link Health Check',
      schedule: 'Weekly',
      detail: 'Probes outbound tool URLs and flags broken or redirected links.',
    },
  ]
  return (
    <div className="space-y-6">
      <PageHead title="Automations" sub="Planned scheduled jobs — none of these run yet; they start with the backend." />
      <div className="grid gap-4 lg:grid-cols-2">
        {jobs.map((job) => (
          <Card key={job.id}>
            <p className="flex items-center justify-between gap-3 font-medium">
              {job.name} <span className="font-mono text-xs text-muted-foreground">({job.id})</span>
              <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">{job.schedule} · not scheduled</span>
            </p>
            <p className="mt-2 text-sm text-muted-foreground">{job.detail}</p>
            <p className="mt-3 text-sm text-muted-foreground" aria-live="polite">
              {runs[job.id] ?? 'Never run — this job is not connected yet.'}
            </p>
            <button
              type="button"
              className={cn(btnGhost, 'mt-4')}
              onClick={() =>
                setRuns((prev) => ({ ...prev, [job.id]: 'Demo only — nothing ran just now.' }))
              }
            >
              <Play className="size-4" aria-hidden="true" /> Run now (demo)
            </button>
          </Card>
        ))}
      </div>
      <p className="text-sm text-muted-foreground">
        Demo only — real schedules run on the server once the backend is connected.
      </p>
    </div>
  )
}


const GA_KEY = 'designindex-ga-id'
const GA_ID_PATTERN = /^G-[A-Z0-9]{6,}$/i

function StatusRow({ label, value, ok }: { label: string; value: string; ok: boolean | null }) {
  return (
    <li className="flex items-center justify-between gap-4 py-2 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="flex items-center gap-2 font-medium">
        <span
          aria-hidden="true"
          className={cn('size-2 rounded-full', ok === null ? 'bg-muted-foreground/40' : ok ? 'bg-emerald-500' : 'bg-amber-500')}
        />
        {value}
      </span>
    </li>
  )
}

function GoogleAnalyticsCard({ gaId }: { gaId: string | null }) {
  const [savedId, setSavedId] = useState('')
  const [draft, setDraft] = useState('')
  const [message, setMessage] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    const stored = localStorage.getItem(GA_KEY) ?? ''
    setSavedId(stored)
    setDraft(stored)
  }, [])

  const activeId = gaId ?? (savedId || null)
  const connected = Boolean(gaId)
  const formatOk = activeId ? GA_ID_PATTERN.test(activeId) : null

  function save() {
    const value = draft.trim().toUpperCase()
    if (value && !GA_ID_PATTERN.test(value)) {
      setMessage('That does not look like a Measurement ID — it starts with G-, like G-ABC123XYZ.')
      return
    }
    try {
      if (value) localStorage.setItem(GA_KEY, value)
      else localStorage.removeItem(GA_KEY)
    } catch {
      setMessage('Could not save in this browser (storage may be full or blocked).')
      return
    }
    setSavedId(value)
    setDraft(value)
    setMessage(
      value
        ? 'ID saved. To go live, add the line below to your Vercel env variables and redeploy.'
        : 'ID removed.',
    )
  }

  const envLine = `NEXT_PUBLIC_GA_ID=${(gaId || draft.trim() || savedId || 'G-XXXXXXXXXX').toUpperCase()}`

  return (
    <Card title="Google Analytics">
      <div className="grid gap-6 lg:grid-cols-2">
        <div>
          <ul className="divide-y">
            <StatusRow
              label="Connection"
              value={connected ? 'Connected' : activeId ? 'ID saved, not live yet' : 'Not connected'}
              ok={connected ? true : activeId ? false : null}
            />
            <StatusRow label="Measurement ID" value={activeId ?? '—'} ok={formatOk} />
            <StatusRow
              label="Tracking script on site"
              value={connected ? 'Installed' : 'Waiting for env variable'}
              ok={connected ? true : false}
            />
            <StatusRow
              label="Data collection"
              value={connected ? 'Collecting (check GA realtime)' : 'Starts after deploy with ID'}
              ok={connected ? true : null}
            />
            <StatusRow label="Dashboard excluded" value="Yes — /dashboard is never tracked" ok={true} />
          </ul>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            {connected
              ? 'GA is live. Visitors, searches and tool clicks will show in Google Analytics. Reports inside this dashboard arrive when the GA Data API is connected.'
              : 'GA is not connected yet. Follow the steps to set it up — five minutes, and it is free.'}
          </p>
        </div>

        <div className="space-y-4">
          {!activeId && (
          <ol className="list-decimal space-y-1.5 pl-5 text-sm leading-relaxed text-muted-foreground">
            <li>
              <a href="https://analytics.google.com" target="_blank" rel="noopener noreferrer" className="font-medium text-brand hover:underline">
                analytics.google.com
              </a>{' '}
              — Admin → Create property, name it DesignIndex.
            </li>
            <li>Add a Web data stream with the site URL. You will get a Measurement ID (starts with G-).</li>
            <li>Paste that ID here and save it.</li>
            <li>Copy the line below into your Vercel project Environment Variables, then redeploy.</li>
            <li>Open the site — your visit should appear in GA under Reports → Realtime.</li>
          </ol>
          )}

          <div>
            <label className={labelCls} htmlFor="ga-id">Measurement ID</label>
            <div className="flex gap-2">
              <input
                id="ga-id"
                type="text"
                autoComplete="off"
                spellCheck={false}
                className={cn(inputCls, 'font-mono')}
                placeholder="G-XXXXXXXXXX"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
              />
              <button type="button" className={btnPrimary} onClick={save}>Save</button>
            </div>
            {message && <p aria-live="polite" className="mt-2 text-sm text-muted-foreground">{message}</p>}
          </div>

          <div>
            <span className={labelCls}>Environment variable</span>
            <div className="flex gap-2">
              <code className="flex h-11 flex-1 items-center overflow-x-auto whitespace-nowrap rounded-md border bg-muted px-3 font-mono text-xs md:h-9">
                {envLine}
              </code>
              <button
                type="button"
                className={btnGhost}
                onClick={() => {
                  navigator.clipboard?.writeText(envLine)
                  setCopied(true)
                  setTimeout(() => setCopied(false), 2500)
                }}
              >
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
              {connected
                ? 'Fetched directly from the environment — this is the live value the site is using.'
                : 'Add this line to your Vercel Environment Variables and redeploy. For local testing, put it in a .env.local file and restart the dev server.'}
            </p>
          </div>
        </div>
      </div>
    </Card>
  )
}

function AnalyticsTab({ tools, categories, gaId }: { tools: Tool[]; categories: Category[]; gaId: string | null }) {
  const topCategories = [...categories]
    .map((c) => ({ ...c, n: tools.filter((t) => t.category === c.slug).length }))
    .sort((a, b) => b.n - a.n)
    .slice(0, 6)
  const maxCat = Math.max(...topCategories.map((c) => c.n), 1)

  return (
    <div className="space-y-6">
      <PageHead title="Analytics" sub="Google Analytics setup and status, plus what the index itself says." />
      <GoogleAnalyticsCard gaId={gaId} />
      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { label: 'Searches (30d)', value: '—' },
          { label: 'Tool clicks (30d)', value: '—' },
          { label: 'Bookmark saves (30d)', value: '—' },
        ].map((s) => (
          <div key={s.label} className="rounded-lg border bg-card p-5">
            <p className="text-sm text-muted-foreground">{s.label}</p>
            <p className="mt-2 text-3xl font-semibold tracking-tight leading-tight">{s.value}</p>
          </div>
        ))}
      </div>
      <p className="text-sm text-muted-foreground">
        Live tracking starts when the site is deployed with analytics connected. Until then, here is what the index itself says:
      </p>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Tools by category">
          {topCategories.length === 0 ? (
            <p className="text-sm text-muted-foreground">No categories yet.</p>
          ) : (
          <ul className="space-y-2.5">
            {topCategories.map((c) => (
              <li key={c.slug} className="grid grid-cols-[110px_1fr_40px] items-center gap-3 text-sm">
                <span className="truncate">{c.name}</span>
                <span className="h-2 overflow-hidden rounded-full bg-muted">
                  <span className="block h-full rounded-full bg-brand" style={{ width: `${(c.n / maxCat) * 100}%` }} />
                </span>
                <span className="text-right font-mono text-xs tabular-nums text-muted-foreground">{c.n}</span>
              </li>
            ))}
          </ul>
          )}
        </Card>
        <Card title="Content gaps to watch">
          <ul className="space-y-3 text-sm">
            <li className="rounded-md bg-muted px-4 py-3">
              Zero-result searches will appear here — each one is a tool or category worth adding.
            </li>
            <li className="rounded-md bg-muted px-4 py-3">
              {tools.filter((t) => !t.tagline).length === 0
                ? 'Every tool has a tagline — search matching is at full strength.'
                : `${tools.filter((t) => !t.tagline).length.toLocaleString()} tools still have no tagline, which weakens search matching.`}
            </li>
            <li className="rounded-md bg-muted px-4 py-3">
              Smallest category: {[...categories].sort((a, b) => tools.filter((t) => t.category === a.slug).length - tools.filter((t) => t.category === b.slug).length)[0]?.name} — a candidate to grow next.
            </li>
          </ul>
        </Card>
      </div>
    </div>
  )
}

function SettingsTab({
  dirty,
  auth,
  onTab,
  onReset,
}: {
  dirty: boolean
  auth: { mode: 'supabase' | 'demo' | 'locked'; email: string | null; allowed: boolean }
  onTab: (t: Tab) => void
  tools: Tool[]
  categories: Category[]
  onReset: () => void
}) {
  const [siteName, setSiteName] = useState('DesignIndex')
  const [accent, setAccent] = useState('Editorial Blue')
  const [admins, setAdmins] = useState<string[]>([DEMO_EMAIL])
  const [newAdmin, setNewAdmin] = useState('')
  const [savedNote, setSavedNote] = useState<string | null>(null)
  const savedTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY)
      if (!raw) return
      const data = JSON.parse(raw)
      if (typeof data.siteName === 'string') setSiteName(data.siteName)
      if (typeof data.accent === 'string') setAccent(data.accent)
      if (Array.isArray(data.admins) && data.admins.length > 0) setAdmins(data.admins)
    } catch {
      // unreadable demo settings: keep the defaults shown
    }
  }, [])

  function flashSaved(note: string) {
    setSavedNote(note)
    if (savedTimer.current) clearTimeout(savedTimer.current)
    savedTimer.current = setTimeout(() => setSavedNote(null), 3000)
  }

  function saveSettings(nextAdmins = admins) {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify({ siteName, accent, admins: nextAdmins }))
      flashSaved('Saved in this browser (demo — not applied to the live site).')
    } catch {
      flashSaved('Could not save in this browser (storage may be full or blocked).')
    }
  }

  return (
    <div className="space-y-6">
      <PageHead title="Settings" sub="Site identity, accent, admins and demo data." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Site identity & defaults">
          <div className="space-y-4">
            <div>
              <label className={labelCls} htmlFor="set-name">Site name</label>
              <input id="set-name" type="text" className={inputCls} value={siteName} onChange={(e) => setSiteName(e.target.value)} />
            </div>
            <div>
              <span className={labelCls}>Accent color</span>
              <div className="flex flex-wrap gap-2">
                {[
                  ['Editorial Blue', '#006bff'],
                  ['Emerald', '#059669'],
                  ['Indigo', '#4f46e5'],
                  ['Crimson', '#dc2626'],
                  ['Amber', '#d97706'],
                  ['Charcoal', '#171717'],
                ].map(([name, hex]) => (
                  <button
                    key={name}
                    type="button"
                    aria-pressed={accent === name}
                    onClick={() => setAccent(name)}
                    className={cn(
                      'flex min-h-11 items-center gap-2 rounded-md border px-3 py-1.5 text-sm outline-none transition-colors focus-visible:ring-4 focus-visible:ring-brand/30 md:min-h-9',
                      accent === name ? 'border-foreground font-medium' : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    <span className="size-3 rounded-full" style={{ background: hex }} aria-hidden="true" />
                    {name}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-sm text-muted-foreground">Demo only — the live site name and accent stay as they are until the backend connects.</p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button type="button" className={btnPrimary} onClick={() => saveSettings()}>
                Save settings
              </button>
              <span aria-live="polite" className="text-sm text-muted-foreground">{savedNote}</span>
            </div>
          </div>
        </Card>

        <div className="space-y-6">
          <Card title={auth.mode === 'supabase' ? 'Admin account' : `Admin accounts (${admins.length})`}>
            {auth.mode === 'supabase' ? (
              <>
                <p className="rounded-md bg-muted px-4 py-3 text-sm">
                  <span className="font-medium">{auth.email ?? 'Signed in with Google'}</span>
                  <span className="block text-xs text-muted-foreground">Owner · Google login through Supabase</span>
                </p>
                <p className="mt-3 text-sm text-muted-foreground">
                  Admin access is enforced by Supabase Auth and the server allowlist — it cannot be changed from this
                  demo list.
                </p>
              </>
            ) : (
              <>
                <ul className="space-y-2">
                  {admins.map((email) => (
                    <li key={email} className="flex items-center justify-between gap-3 rounded-md bg-muted px-4 py-3 text-sm">
                      <span>
                        <span className="font-medium">{email}</span>
                        <span className="block text-xs text-muted-foreground">Owner (demo)</span>
                      </span>
                      {admins.length > 1 && (
                        <button
                          type="button"
                          className="inline-flex min-h-11 items-center px-2 text-red-600 hover:underline dark:text-red-400 md:min-h-9"
                          onClick={() => {
                            if (!window.confirm(`Remove ${email} from the demo admin list?`)) return
                            const next = admins.filter((a) => a !== email)
                            setAdmins(next)
                            saveSettings(next)
                          }}
                        >
                          Remove
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
                <form
                  className="mt-3 flex gap-2"
                  onSubmit={(e) => {
                    e.preventDefault()
                    const email = newAdmin.trim().toLowerCase()
                    if (email && !admins.includes(email)) {
                      const next = [...admins, email]
                      setAdmins(next)
                      saveSettings(next)
                    }
                    setNewAdmin('')
                  }}
                >
                  <input type="email" className={inputCls} placeholder="Add admin email…" value={newAdmin} onChange={(e) => setNewAdmin(e.target.value)} aria-label="New admin email" />
                  <button type="submit" className={btnGhost}><Plus className="size-4" aria-hidden="true" /> Add</button>
                </form>
                <p className="mt-3 text-sm text-muted-foreground">Demo list only — it grants no real access.</p>
              </>
            )}
          </Card>

          <Card title="Data & backups">
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Login</dt><dd className="font-medium">{auth.mode === 'supabase' ? 'Google login (Supabase)' : 'Demo login'}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Data source</dt><dd className="font-medium">Site data + edits in this browser</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Next step</dt><dd className="font-medium">{auth.mode === 'supabase' ? 'Live data in Supabase (login is already live)' : 'Supabase login + database'}</dd></div>
            </dl>
            <div className="mt-5 flex flex-wrap gap-3">
              <button type="button" className={btnGhost} onClick={() => onTab('import-export')}>
                <Download className="size-4" aria-hidden="true" /> Backups in Import / export
              </button>
              <button
                type="button"
                className={btnGhost}
                disabled={!dirty}
                onClick={() => {
                  if (window.confirm('Reset the demo data back to the real index?')) onReset()
                }}
              >
                <RotateCcw className="size-4" aria-hidden="true" /> Reset demo data
              </button>
            </div>
            <p className="mt-4 text-sm text-muted-foreground">
              {dirty ? 'You have demo edits saved in this browser.' : 'No demo edits yet — you are looking at the real index data.'}
            </p>
          </Card>
        </div>
      </div>
    </div>
  )
}

function AddToolTab({
  categories,
  existingSlugs,
  onAdd,
  onCancel,
}: {
  categories: Category[]
  existingSlugs: Set<string>
  onAdd: (t: Tool) => void
  onCancel: () => void
}) {
  const [error, setError] = useState('')
  const blank: Tool = {
    slug: '',
    name: '',
    url: '',
    host: '',
    builtIn: false,
    category: categories[0]?.slug ?? '',
    pricing: 'Free',
    featured: false,
    addedAt: new Date().toISOString().slice(0, 10),
  }
  return (
    <div>
      <PageHead title="Add tool" sub="Add a new resource to the index." />
      <Card>
        <ToolForm
          tool={blank}
          categories={categories}
          onCancel={onCancel}
          onSave={(t) => {
            const slug = slugify(t.name)
            if (!slug) {
              setError('That name does not produce a usable slug. Try letters or numbers.')
              return
            }
            if (existingSlugs.has(slug)) {
              setError(`A tool with the slug "${slug}" already exists. Edit it in the Tools tab, or pick a different name.`)
              return
            }
            setError('')
            onAdd({ ...t, slug })
          }}
        />
        {error && <p role="alert" className="mt-4 text-sm text-red-600 dark:text-red-400">{error}</p>}
        <p className="mt-4 text-sm text-muted-foreground">In demo mode the new tool appears in the Tools tab and Overview counts, saved in this browser.</p>
      </Card>
    </div>
  )
}
