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

// Demo dashboard in the site's own Geist design system. Login is a
// placeholder (shown on the login card) and edits live in this browser's
// localStorage. Real auth + data come later with Supabase; the UI, tabs
// and design stay the same. Sections mirror what a directory admin needs:
// overview health, featured picks, jobs feed, link checking, automations
// and analytics.

const DEMO_EMAIL = 'demo@designindex.studio'
const DEMO_PASSWORD = 'demo123'
const SESSION_KEY = 'designindex-dashboard-session'
const DATA_KEY = 'designindex-dashboard-demo-data'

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
  { id: 'featured', label: 'Featured', icon: Star },
  { id: 'categories', label: 'Categories', icon: FolderOpen },
  { id: 'jobs', label: 'Jobs & Portals', icon: Briefcase },
  { id: 'blog', label: 'Blog', icon: FileText },
  { id: 'media', label: 'Media', icon: ImageIcon },
  { id: 'newsletter', label: 'Newsletter', icon: Mail },
  { id: 'submissions', label: 'Submissions', icon: Inbox },
  { id: 'import-export', label: 'Import / Export', icon: Upload },
  { id: 'link-checker', label: 'Link Checker', icon: Link2 },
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
        <span className="font-mono text-xs text-muted-foreground">
          {progress.done.toLocaleString()} / {progress.total.toLocaleString()} · {pct}%
        </span>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={progress.label}>
        <div className="h-full rounded-full bg-brand transition-all duration-300" style={{ width: `${pct}%` }} />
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

function Logo() {
  return (
    <span className="flex items-center gap-2 text-base font-semibold tracking-tight">
      <span aria-hidden="true" className="grid size-6 place-items-center rounded-md bg-foreground">
        <span className="size-2.5 rotate-45 rounded-[2px] bg-background" />
      </span>
      DesignIndex
      <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
        Dashboard
      </span>
    </span>
  )
}

const inputCls =
  'h-9 w-full rounded-md border bg-background px-3 text-sm outline-none transition placeholder:text-muted-foreground focus:border-brand focus:ring-4 focus:ring-brand/20'
const labelCls = 'mb-1.5 block text-sm font-medium'
const btnPrimary =
  'inline-flex h-9 items-center justify-center gap-1.5 rounded-md bg-foreground px-4 text-sm font-medium text-background transition hover:opacity-85 disabled:opacity-50'
const btnGhost =
  'inline-flex h-9 items-center justify-center gap-1.5 rounded-md border bg-background px-3 text-sm font-medium transition hover:bg-muted disabled:opacity-50'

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
  auth: { mode: 'supabase' | 'demo'; email: string | null; allowed: boolean }
}) {
  const [authed, setAuthed] = useState<boolean | null>(auth.mode === 'supabase' ? auth.allowed : null)
  const [tab, setTab] = useState<Tab>('overview')
  const [tools, setTools] = useState<Tool[]>(initialTools)
  const [categories, setCategories] = useState<Category[]>(initialCategories)
  const [posts, setPosts] = useState<BlogPost[]>(SEED_POSTS)
  const [submissions, setSubmissions] = useState<Submission[]>(SEED_SUBMISSIONS)
  const [featuredOrder, setFeaturedOrder] = useState<string[]>(() =>
    initialTools.filter((t) => t.featured).map((t) => t.slug),
  )
  const [dirty, setDirty] = useState(false)
  const [linkResults, setLinkResults] = useState<LinkResult[]>([])
  const [checkProgress, setCheckProgress] = useState<CheckProgress | null>(null)

  useEffect(() => {
    if (auth.mode === 'demo') setAuthed(sessionStorage.getItem(SESSION_KEY) === '1')
    try {
      const raw = localStorage.getItem(DATA_KEY)
      if (raw) {
        const data = JSON.parse(raw)
        if (Array.isArray(data.tools)) {
          // Refresh stale demo copies from the real index: fill in fields
          // the stored copy is missing (e.g. taglines added later) and
          // pick up tools added since, without dropping demo edits.
          const fresh = new Map(initialTools.map((t) => [t.slug, t]))
          const merged = (data.tools as Tool[]).map((t) => {
            const f = fresh.get(t.slug)
            if (!f) return t
            return { ...t, ...f }
          })
          const known = new Set(merged.map((t) => t.slug))
          for (const f of initialTools) if (!known.has(f.slug)) merged.push(f)
          setTools(merged)
        }
        if (Array.isArray(data.categories)) setCategories(data.categories)
        if (Array.isArray(data.posts)) setPosts(data.posts)
        if (Array.isArray(data.submissions)) setSubmissions(data.submissions)
        if (Array.isArray(data.featuredOrder)) setFeaturedOrder(data.featuredOrder)
        setDirty(true)
      }
    } catch {
      // corrupted demo data: fall back to the real index
    }
  }, [])

  function persist(next: Partial<DemoData>) {
    const data: DemoData = { tools, categories, posts, submissions, featuredOrder, ...next }
    localStorage.setItem(DATA_KEY, JSON.stringify(data))
    setDirty(true)
  }

  const pending = submissions.filter((s) => s.status === 'Pending').length
  const broken = linkResults.filter((r) => r.status === 'Broken').length

  if (authed === null) return null
  if (!authed) return <Login onLogin={() => setAuthed(true)} auth={auth} />

  return (
    <div className="min-h-dvh bg-background">
      <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur-md">
        <div className="flex h-16 w-full items-center justify-between gap-4 px-4 md:px-6">
          <Logo />
          <div className="flex items-center gap-2">
            <button type="button" className={cn(btnGhost, 'relative')} aria-label="Notifications" onClick={() => setTab('submissions')}>
              <Bell className="size-4" aria-hidden="true" />
              {pending > 0 && (
                <span className="absolute -right-1.5 -top-1.5 grid size-4 place-items-center rounded-full bg-brand font-mono text-xs font-semibold text-brand-foreground">
                  {pending}
                </span>
              )}
            </button>
            <ThemeToggle />
            <button type="button" className={btnPrimary} onClick={() => setTab('add-tool')}>
              <Plus className="size-4" aria-hidden="true" /> Add tool
            </button>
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

      <div className="grid w-full md:grid-cols-[230px_1fr]">
        <nav aria-label="Dashboard" className="flex gap-1 overflow-x-auto px-4 py-4 md:sticky md:top-16 md:h-[calc(100dvh-4rem)] md:flex-col md:overflow-y-auto md:border-r md:px-4 md:py-6">
          {TABS.map(({ id, label, icon: Icon }, i) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={cn(
                'flex shrink-0 items-center gap-2.5 rounded-md px-3 py-2 text-left text-sm transition-colors',
                tab === id ? 'bg-muted font-medium text-foreground' : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground',
              )}
            >
              <span className="font-mono text-xs text-muted-foreground">{String(i).padStart(2, '0')}</span>
              <Icon className="size-4" aria-hidden="true" />
              {label}
              {id === 'link-checker' && checkProgress && (
                <span className="ml-auto rounded-full bg-brand/12 px-1.5 font-mono text-xs font-medium text-brand">
                  {checkProgress.total ? Math.round((checkProgress.done / checkProgress.total) * 100) : 0}%
                </span>
              )}
              {id === 'submissions' && pending > 0 && (
                <span className="ml-auto rounded-full bg-brand/12 px-1.5 font-mono text-xs font-medium text-brand">{pending}</span>
              )}
            </button>
          ))}
        </nav>

        <main className="min-w-0 px-4 py-6 md:px-8 md:py-8">
          <div className="mb-6 flex items-center gap-2 rounded-lg border border-dashed bg-muted/40 px-4 py-3 text-sm text-muted-foreground">
            <BarChart3 className="size-4 shrink-0" aria-hidden="true" />
            <p>
              {auth.mode === 'supabase' ? (
                <>
                  <span className="font-medium text-foreground">Secure login on.</span> Edits are saved in this browser only
                  for now — live data connects through Supabase next, the dashboard stays the same.
                </>
              ) : (
                <>
                  <span className="font-medium text-foreground">Demo mode.</span> Edits are saved in this browser only.
                  Secure login and live data will connect through Supabase later — the dashboard stays the same.
                </>
              )}
            </p>
          </div>

          {checkProgress && tab !== 'link-checker' && (
            <div className="mb-6 rounded-lg border bg-card px-4 py-3">
              <ProgressBar progress={checkProgress} />
            </div>
          )}

          {tab === 'overview' && (
            <Overview tools={tools} categories={categories} pending={pending} broken={broken} linkChecked={linkResults.length > 0} gaId={gaId} authMode={auth.mode} onTab={setTab} />
          )}
          {tab === 'tools' && (
            <ToolsTab tools={tools} categories={categories} onChange={(next) => { setTools(next); persist({ tools: next }) }} />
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
            <SubmissionsTab submissions={submissions} onChange={(next) => { setSubmissions(next); persist({ submissions: next }) }} />
          )}
          {tab === 'import-export' && (
            <ImportExportTab
              tools={tools}
              categories={categories}
              onImport={(next) => { setTools(next); persist({ tools: next }) }}
            />
          )}
          {tab === 'link-checker' && (
            <LinkCheckerTab tools={tools} results={linkResults} onResults={setLinkResults} progress={checkProgress} onProgress={setCheckProgress} onToolsChange={(next) => { setTools(next); persist({ tools: next }) }} />
          )}
          {tab === 'automations' && <AutomationsTab />}
          {tab === 'analytics' && <AnalyticsTab tools={tools} categories={categories} gaId={gaId} />}
          {tab === 'settings' && (
            <SettingsTab
              dirty={dirty}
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
              onAdd={(tool) => {
                const next = [tool, ...tools]
                setTools(next)
                persist({ tools: next })
                setTab('tools')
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
  auth: { mode: 'supabase' | 'demo'; email: string | null; allowed: boolean }
}) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  return (
    <div className="relative grid min-h-dvh place-items-center bg-background px-4">
      <div className="absolute right-4 top-4 md:right-6">
        <ThemeToggle />
      </div>
      <div className="w-full max-w-sm">
        <div className="mb-8 flex justify-center">
          <Logo />
        </div>
        {auth.mode === 'supabase' ? (
          <div className="rounded-lg border bg-card p-6">
            <h1 className="text-lg font-semibold tracking-tight leading-tight">Welcome back</h1>
            <p className="mt-1 text-sm text-muted-foreground">Sign in to manage the DesignIndex directory.</p>
            {auth.email && !auth.allowed && (
              <p className="mt-4 rounded-md bg-muted px-4 py-3 text-sm">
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
          {error && <p className="mt-4 text-sm text-red-600 dark:text-red-400">{error}</p>}
          <button type="submit" className={cn(btnPrimary, 'mt-6 w-full')}>
            <Lock className="size-4" aria-hidden="true" /> Sign in
          </button>
          <div className="mt-6 rounded-md bg-muted px-4 py-3 text-sm">
            <p className="text-sm text-muted-foreground">Demo login</p>
            <p className="mt-1.5 font-mono text-xs">{DEMO_EMAIL}</p>
            <p className="font-mono text-xs">{DEMO_PASSWORD}</p>
            <button
              type="button"
              className="mt-2 text-sm font-medium text-brand hover:underline"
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
  authMode: 'supabase' | 'demo'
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
      title: 'Site',
      checks: [
        { label: 'Homepage', value: 'Static, CDN-ready', ok: true },
        { label: 'Tool pages', value: `${tools.length.toLocaleString()} prerendered`, ok: true },
        { label: 'Sitemap & robots', value: 'Generated', ok: true },
        { label: 'Share preview (OG)', value: 'Installed', ok: true },
        { label: 'Theme', value: 'Light / dark toggle', ok: true },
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
        { label: 'Tools without tagline', value: String(noTagline), ok: noTagline === 0, tab: 'tools' },
      ],
    },
  ]

  const scored = groups.flatMap((g) => g.checks).filter((c) => c.ok !== null)
  const score = scored.length ? Math.round((scored.filter((c) => c.ok).length / scored.length) * 100) : 100

  return (
    <Card title="System overview & health suite">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          Live checks across the site, its data and its integrations. Amber means it needs you, grey is information.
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
                      className="flex w-full items-center justify-between gap-3 py-2 text-left text-sm transition-colors hover:text-brand"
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
                    <div className="flex items-center justify-between gap-3 py-2 text-sm">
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
  authMode: 'supabase' | 'demo'
  onTab: (t: Tab) => void
}) {
  const now = new Date()
  const newThisMonth = tools.filter((t) => {
    const d = new Date(t.addedAt)
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth()
  }).length
  const jobPortals = tools.filter((t) => t.category === 'job-portals').length
  const noTagline = tools.filter((t) => !t.tagline).length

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
  const donutColors = ['#006bff', '#47a8ff', '#a1a1a1', '#666666', '#d4d4d4', '#171717']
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
          <button type="button" className={btnPrimary} onClick={() => onTab('add-tool')}>
            <Plus className="size-4" aria-hidden="true" /> Add tool
          </button>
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
            <p className="mt-2 text-3xl font-semibold tracking-tight leading-tight">{s.value}</p>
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
          <ul className="space-y-2.5">
            {topCategories.map((c) => (
              <li key={c.slug} className="grid grid-cols-[110px_1fr_40px] items-center gap-3 text-sm">
                <span className="truncate">{c.name}</span>
                <span className="h-2 overflow-hidden rounded-full bg-muted">
                  <span className="block h-full rounded-full bg-brand" style={{ width: `${(c.n / maxCat) * 100}%` }} />
                </span>
                <span className="text-right font-mono text-xs text-muted-foreground">{c.n}</span>
              </li>
            ))}
          </ul>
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
                  stroke={seg.color}
                  strokeWidth="6"
                  strokeDasharray={`${seg.frac} ${100 - seg.frac}`}
                  strokeDashoffset={seg.offset}
                />
              ))}
            </svg>
            <ul className="space-y-1.5 text-sm">
              {donut.map((seg) => (
                <li key={seg.p} className="flex items-center gap-2">
                  <span className="size-2.5 rounded-[3px]" style={{ background: seg.color }} aria-hidden="true" />
                  {seg.p} <span className="font-mono text-xs text-muted-foreground">{seg.n}</span>
                </li>
              ))}
            </ul>
          </div>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Recently added">
          <ul className="divide-y">
            {latest.map((t) => (
              <li key={t.slug} className="flex items-center justify-between gap-4 py-2.5 text-sm first:pt-0 last:pb-0">
                <span className="min-w-0">
                  <span className="font-medium">{t.name}</span>{' '}
                  <span className="font-mono text-xs text-muted-foreground">{t.host}</span>
                </span>
                <span className="shrink-0 font-mono text-xs text-muted-foreground">{t.addedAt.slice(0, 10)}</span>
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => onTab('tools')} className={cn(btnGhost, 'mt-4')}>
            All tools
          </button>
        </Card>

        <Card title="Needs attention">
          <ul className="space-y-3 text-sm">
            <li className="flex items-center justify-between gap-3 rounded-md bg-muted px-4 py-3">
              <span>{pending} pending submission{pending === 1 ? '' : 's'} awaiting approval</span>
              <button type="button" className="shrink-0 font-medium text-brand hover:underline" onClick={() => onTab('submissions')}>
                Review
              </button>
            </li>
            <li className="flex items-center justify-between gap-3 rounded-md bg-muted px-4 py-3">
              <span>
                {linkChecked ? `${broken} broken link${broken === 1 ? '' : 's'} in the last check` : 'Links have not been checked yet this session'}
              </span>
              <button type="button" className="shrink-0 font-medium text-brand hover:underline" onClick={() => onTab('link-checker')}>
                Check
              </button>
            </li>
            <li className="flex items-center justify-between gap-3 rounded-md bg-muted px-4 py-3">
              <span>{noTagline.toLocaleString()} tools have no tagline yet — cards fall back to the domain</span>
              <button type="button" className="shrink-0 font-medium text-brand hover:underline" onClick={() => onTab('tools')}>
                Fix
              </button>
            </li>
          </ul>
        </Card>
      </div>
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
        <input id="tf-name" className={inputCls} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} required />
      </div>
      <div>
        <label className={labelCls} htmlFor="tf-url">Website URL</label>
        <input id="tf-url" className={inputCls} value={draft.url} onChange={(e) => setDraft({ ...draft, url: e.target.value })} required />
      </div>
      <div className="sm:col-span-2">
        <label className={labelCls} htmlFor="tf-tagline">Tagline</label>
        <input id="tf-tagline" className={inputCls} value={draft.tagline ?? ''} onChange={(e) => setDraft({ ...draft, tagline: e.target.value || undefined })} placeholder="One line on what it does" />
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
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" className="size-4 accent-current" checked={draft.featured} onChange={(e) => setDraft({ ...draft, featured: e.target.checked })} />
        Featured on the homepage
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
          <input className={cn(inputCls, 'pl-9')} placeholder="Search tools…" value={query} onChange={(e) => { setQuery(e.target.value); setShown(50) }} aria-label="Search tools" />
        </div>
        <select className={cn(inputCls, 'w-auto')} value={category} onChange={(e) => { setCategory(e.target.value); setShown(50) }} aria-label="Filter by category">
          <option value="all">All categories</option>
          {categories.map((c) => (
            <option key={c.slug} value={c.slug}>{c.name}</option>
          ))}
        </select>
      </div>
      <p className="font-mono text-xs text-muted-foreground">{filtered.length.toLocaleString()} tools</p>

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
  const featured = order.map((slug) => bySlug.get(slug)).filter((t): t is Tool => Boolean(t))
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
      <PageHead title="Featured" sub="Rank order for the Editor's Picks strip shown on the homepage." />

      <Card title={`Live home preview — top 6 of ${featured.length} featured`}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {featured.slice(0, 6).map((t, i) => (
            <div key={t.slug} className="rounded-lg border bg-background p-4">
              <p className="flex items-center justify-between text-sm font-medium">
                {t.name}
                <span className="font-mono text-xs text-muted-foreground">#{i + 1}</span>
              </p>
              <p className="mt-0.5 font-mono text-xs text-muted-foreground">{t.host}</p>
              {t.tagline && <p className="mt-2 text-sm text-muted-foreground">{t.tagline}</p>}
            </div>
          ))}
          {featured.length === 0 && <p className="text-sm text-muted-foreground">No featured tools yet. Add one below.</p>}
        </div>
      </Card>

      <Card title="Add a tool to Featured">
        <input className={inputCls} placeholder="Type a tool name (e.g. Figma, Framer, Linear)…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search tools to feature" />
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
          All featured tools ({featured.length}) — use the arrows to reorder
        </p>
        <ul className="divide-y">
          {featured.map((t, i) => (
            <li key={t.slug} className="flex items-center gap-3 px-4 py-3">
              <span className="font-mono text-xs text-muted-foreground">#{i + 1}</span>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 text-sm font-medium">
                  <span className="truncate">{t.name}</span>
                  {i < 6 && <span className="rounded-full bg-brand/12 px-2 py-0.5 text-xs font-medium text-brand">Home strip</span>}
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
                onClick={() =>
                  onChange(
                    order.filter((slug) => slug !== t.slug),
                    tools.map((x) => (x.slug === t.slug ? { ...x, featured: false } : x)),
                  )
                }
              >
                <Trash2 className="size-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

function CategoriesTab({ tools, categories, onChange }: { tools: Tool[]; categories: Category[]; onChange: (c: Category[]) => void }) {
  const [editing, setEditing] = useState<string | null>(null)
  const [newName, setNewName] = useState('')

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
      </div>

      <Card title="Add a category">
        <form
          className="flex flex-wrap gap-3"
          onSubmit={(e) => {
            e.preventDefault()
            const name = newName.trim()
            if (!name) return
            onChange([
              ...categories,
              { slug: slugify(name), name, description: '', order: Math.max(...categories.map((c) => c.order), 0) + 1, group: 'Design' },
            ])
            setNewName('')
          }}
        >
          <input className={cn(inputCls, 'min-w-56 flex-1')} placeholder="Category name, e.g. Chrome Extensions" value={newName} onChange={(e) => setNewName(e.target.value)} aria-label="New category name" />
          <button type="submit" className={btnPrimary}><Plus className="size-4" aria-hidden="true" /> Add category</button>
        </form>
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
  const [syncedAt, setSyncedAt] = useState<string | null>(null)
  const portals = tools.filter((t) => t.category === 'job-portals')
  const sources = [
    { name: 'Remote OK', url: 'remoteok.com/api', newsletter: true },
    { name: 'Remotive', url: 'remotive.com/api/remote-jobs?category=design', newsletter: false },
    { name: 'We Work Remotely', url: 'weworkremotely.com/categories/remote-design-jobs.rss', newsletter: true },
  ]

  return (
    <div className="space-y-6">
      <PageHead title="Jobs & Portals" sub={`Live job listings feed and the ${portals.length} curated job portals in the index.`} />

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
            className={cn('rounded-md px-3 py-1.5 text-sm transition-colors', view === id ? 'bg-muted font-medium' : 'text-muted-foreground hover:text-foreground')}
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
                  <span className="rounded-full bg-brand/12 px-2 py-0.5 text-xs font-medium text-brand">Enabled</span>
                </p>
                <p className="mt-1 truncate font-mono text-xs text-muted-foreground">{s.url}</p>
                <p className="mt-3 text-sm text-muted-foreground">
                  {syncedAt ? `Last sync: ${syncedAt}` : 'Demo feed — live sync connects with the backend.'}
                </p>
                <p className="mt-3">
                  <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium', s.newsletter ? 'bg-brand/12 text-brand' : 'bg-muted text-muted-foreground')}>
                    {s.newsletter ? 'Allowed in newsletter' : 'Site display only'}
                  </span>
                </p>
              </Card>
            ))}
          </div>

          <div className="flex justify-end">
            <button type="button" className={btnPrimary} onClick={() => setSyncedAt(new Date().toLocaleString())}>
              <RotateCcw className="size-4" aria-hidden="true" /> Sync now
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
                  <span className="rounded-full bg-brand/12 px-2 py-0.5 text-xs font-medium text-brand">Live</span>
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
      <PageHead title="Blog" sub="Drafts and published posts for the DesignIndex blog." />
      <div className="overflow-hidden rounded-lg border bg-card">
        <ul className="divide-y">
          {posts.map((p) => (
            <li key={p.id} className="flex items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{p.title}</p>
                <p className="font-mono text-xs text-muted-foreground">{p.date}</p>
              </div>
              <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium', p.status === 'Published' ? 'bg-brand/12 text-brand' : 'bg-muted text-muted-foreground')}>
                {p.status}
              </span>
              <button
                type="button"
                className={btnGhost}
                onClick={() => onChange(posts.map((x) => (x.id === p.id ? { ...x, status: x.status === 'Draft' ? 'Published' : 'Draft' } : x)))}
              >
                {p.status === 'Draft' ? 'Publish' : 'Unpublish'}
              </button>
            </li>
          ))}
        </ul>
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
          <input className={cn(inputCls, 'min-w-56 flex-1')} placeholder="Post title" value={title} onChange={(e) => setTitle(e.target.value)} aria-label="New post title" />
          <button type="submit" className={btnPrimary}><Plus className="size-4" aria-hidden="true" /> Create draft</button>
        </form>
        <p className="mt-4 text-sm text-muted-foreground">Demo only — the blog editor and publishing come with the Supabase setup.</p>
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
      {files.length > 0 && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {files.map((f) => (
            <figure key={f.url} className="overflow-hidden rounded-lg border bg-card">
              {/* eslint-disable-next-line @next/next/no-img-element -- local demo preview */}
              <img src={f.url} alt={f.name} className="aspect-video w-full object-cover" />
              <figcaption className="truncate px-3 py-2 font-mono text-xs text-muted-foreground">{f.name}</figcaption>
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
          { label: 'Subscribers', value: '0' },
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

function SubmissionsTab({ submissions, onChange }: { submissions: Submission[]; onChange: (s: Submission[]) => void }) {
  return (
    <div className="space-y-4">
      <PageHead title="Submissions" sub="Tools the community suggested through the site's Submit form." />
      <div className="overflow-hidden rounded-lg border bg-card">
        <ul className="divide-y">
          {submissions.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">{s.name}</p>
                <p className="truncate font-mono text-xs text-muted-foreground">{s.url} · {s.category}</p>
              </div>
              <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium', s.status === 'Pending' ? 'bg-brand/12 text-brand' : 'bg-muted text-muted-foreground')}>
                {s.status}
              </span>
              {s.status === 'Pending' && (
                <>
                  <button type="button" className={btnPrimary} onClick={() => onChange(submissions.map((x) => (x.id === s.id ? { ...x, status: 'Approved' } : x)))}>Approve</button>
                  <button type="button" className={btnGhost} onClick={() => onChange(submissions.map((x) => (x.id === s.id ? { ...x, status: 'Rejected' } : x)))}>Reject</button>
                </>
              )}
            </li>
          ))}
        </ul>
        <p className="border-t px-4 py-3 text-sm text-muted-foreground">Real submissions land here once Supabase is connected.</p>
      </div>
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
    const lines = text.split(/\r?\n/).filter(Boolean)
    const header = lines[0]?.toLowerCase() ?? ''
    const start = header.includes('name') && header.includes('url') ? 1 : 0
    const catSlugs = new Set(categories.map((c) => c.slug))
    const existing = new Set(tools.map((t) => t.slug))
    const added: Tool[] = []
    for (const line of lines.slice(start)) {
      const cells = line.split(',').map((c) => c.trim().replace(/^"|"$/g, ''))
      const [name, url, category, pricing, tagline] = cells
      if (!name || !url) continue
      const slug = slugify(name)
      if (existing.has(slug)) continue
      existing.add(slug)
      added.push({
        slug,
        name,
        url,
        host: safeHost(url),
        builtIn: false,
        category: catSlugs.has(category) ? category : categories[0]?.slug ?? '',
        pricing: (PRICINGS as string[]).includes(pricing) ? (pricing as Pricing) : 'Free',
        tagline: tagline || undefined,
        featured: false,
        addedAt: new Date().toISOString().slice(0, 10),
      })
    }
    if (added.length > 0) onImport([...added, ...tools])
    setMessage(
      added.length > 0
        ? `Imported ${added.length} new tool${added.length === 1 ? '' : 's'} into the demo data.`
        : 'No new tools found in that CSV (duplicates are skipped).',
    )
  }

  return (
    <div className="space-y-6">
      <PageHead title="Import / Export" sub="Move the index in and out as CSV or JSON." />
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
              if (file) importCsv(await file.text())
            }}
          />
          <button type="button" className={btnPrimary} onClick={() => fileRef.current?.click()}>
            <Upload className="size-4" aria-hidden="true" /> Import CSV
          </button>
          <p className="mt-4 text-sm text-muted-foreground">
            Columns: <span className="font-mono text-xs">name,url,category,pricing,tagline</span>. Category uses the slug
            (e.g. <span className="font-mono text-xs">chrome-extensions</span>). Duplicates are skipped.
          </p>
          {message && <p className="mt-3 text-sm font-medium">{message}</p>}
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
  const [running, setRunning] = useState(false)
  const [filter, setFilter] = useState('All')
  const [checkedAt, setCheckedAt] = useState<string | null>(null)
  const [error, setError] = useState('')
  const byUrl = useMemo(() => new Map(tools.map((t) => [t.url, t])), [tools])
  const [fixes, setFixes] = useState<Record<string, string | null>>({})
  const [fixing, setFixing] = useState<string | null>(null)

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
    onToolsChange(tools.filter((t) => t.url !== url))
    onResults(results.filter((r) => r.url !== url))
  }

  async function run() {
    setRunning(true)
    setError('')
    const urls = [...new Set(tools.filter((t) => !t.builtIn).map((t) => t.url))].slice(0, batch)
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
        onResults([...collected])
        onProgress({ label: 'Checking links…', done: Math.min(i + chunk.length, urls.length), total: urls.length })
        setCheckedAt(new Date(data.checkedAt ?? Date.now()).toLocaleString())
      }
    } catch {
      setError(
        collected.length
          ? `The check stopped after ${collected.length} of ${urls.length} links. Results so far are shown below.`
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
      <PageHead title="Link Checker" sub="Probe outbound URLs for redirects and broken endpoints." />
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-medium">Link health auditor</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Checks run on the server, so results are real HTTP statuses — not browser guesses.
              {checkedAt && <> Last checked: {checkedAt}.</>}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <select className={cn(inputCls, 'w-auto')} value={batch} onChange={(e) => setBatch(Number(e.target.value))} aria-label="How many URLs to check">
              <option value={20}>Check 20 URLs</option>
              <option value={60}>Check 60 URLs</option>
              <option value={200}>Check 200 URLs</option>
              <option value={500}>Check 500 URLs</option>
              <option value={100000}>Check all URLs</option>
            </select>
            <button type="button" className={btnPrimary} disabled={running} onClick={run}>
              <Play className="size-4" aria-hidden="true" /> {running ? 'Checking…' : 'Run check'}
            </button>
          </div>
        </div>
        {progress && (
          <div className="mt-4">
            <ProgressBar progress={progress} />
          </div>
        )}
        {error && <p className="mt-3 text-sm text-red-600 dark:text-red-400">{error}</p>}
      </Card>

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
                onClick={() => setFilter(f)}
                className={cn(
                  'rounded-md px-3 py-1.5 text-sm transition-colors',
                  filter === f ? 'bg-foreground font-medium text-background' : 'border bg-background text-muted-foreground hover:text-foreground',
                )}
              >
                {f} ({f === 'All' ? results.length : results.filter((r) => r.status === f).length})
              </button>
            ))}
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
      <PageHead title="Automations" sub="Scheduled jobs that keep the directory fresh." />
      <div className="grid gap-4 lg:grid-cols-2">
        {jobs.map((job) => (
          <Card key={job.id}>
            <p className="flex items-center justify-between gap-3 font-medium">
              {job.name} <span className="font-mono text-xs text-muted-foreground">({job.id})</span>
              <span className="shrink-0 rounded-full bg-brand/12 px-2 py-0.5 text-xs font-medium text-brand">{job.schedule}</span>
            </p>
            <p className="mt-2 text-sm text-muted-foreground">{job.detail}</p>
            <p className="mt-3 font-mono text-xs text-muted-foreground">
              {runs[job.id] ? `Last run: ${runs[job.id]} · Errors logged: 0` : 'Not run yet in this demo session.'}
            </p>
            <button
              type="button"
              className={cn(btnGhost, 'mt-4')}
              onClick={() => setRuns((prev) => ({ ...prev, [job.id]: new Date().toLocaleString() }))}
            >
              <Play className="size-4" aria-hidden="true" /> Run now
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
    if (value) localStorage.setItem(GA_KEY, value)
    else localStorage.removeItem(GA_KEY)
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
                className={cn(inputCls, 'font-mono')}
                placeholder="G-XXXXXXXXXX"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
              />
              <button type="button" className={btnPrimary} onClick={save}>Save</button>
            </div>
            {message && <p className="mt-2 text-sm text-muted-foreground">{message}</p>}
          </div>

          <div>
            <span className={labelCls}>Environment variable</span>
            <div className="flex gap-2">
              <code className="flex h-9 flex-1 items-center overflow-x-auto whitespace-nowrap rounded-md border bg-muted px-3 font-mono text-xs">
                {envLine}
              </code>
              <button
                type="button"
                className={btnGhost}
                onClick={() => {
                  navigator.clipboard?.writeText(envLine)
                  setCopied(true)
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
          <ul className="space-y-2.5">
            {topCategories.map((c) => (
              <li key={c.slug} className="grid grid-cols-[110px_1fr_40px] items-center gap-3 text-sm">
                <span className="truncate">{c.name}</span>
                <span className="h-2 overflow-hidden rounded-full bg-muted">
                  <span className="block h-full rounded-full bg-brand" style={{ width: `${(c.n / maxCat) * 100}%` }} />
                </span>
                <span className="text-right font-mono text-xs text-muted-foreground">{c.n}</span>
              </li>
            ))}
          </ul>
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
  tools,
  categories,
  onReset,
}: {
  dirty: boolean
  tools: Tool[]
  categories: Category[]
  onReset: () => void
}) {
  const [siteName, setSiteName] = useState('DesignIndex')
  const [accent, setAccent] = useState('Editorial Blue')
  const [admins, setAdmins] = useState<string[]>([DEMO_EMAIL])
  const [newAdmin, setNewAdmin] = useState('')
  const [saved, setSaved] = useState(false)

  return (
    <div className="space-y-6">
      <PageHead title="Settings" sub="Site identity, accent, admins and backups." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Site identity & defaults">
          <div className="space-y-4">
            <div>
              <label className={labelCls} htmlFor="set-name">Site name</label>
              <input id="set-name" className={inputCls} value={siteName} onChange={(e) => setSiteName(e.target.value)} />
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
                    onClick={() => setAccent(name)}
                    className={cn(
                      'flex items-center gap-2 rounded-md border px-3 py-1.5 text-sm transition-colors',
                      accent === name ? 'border-foreground font-medium' : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    <span className="size-3 rounded-full" style={{ background: hex }} aria-hidden="true" />
                    {name}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-sm text-muted-foreground">Demo only — the live accent stays Editorial Blue until the backend connects.</p>
            </div>
            <button type="button" className={btnPrimary} onClick={() => setSaved(true)}>
              {saved ? 'Saved (demo)' : 'Save settings'}
            </button>
          </div>
        </Card>

        <div className="space-y-6">
          <Card title={`Admin accounts (${admins.length})`}>
            <ul className="space-y-2">
              {admins.map((email) => (
                <li key={email} className="flex items-center justify-between gap-3 rounded-md bg-muted px-4 py-3 text-sm">
                  <span>
                    <span className="font-medium">{email}</span>
                    <span className="block text-xs text-muted-foreground">Owner</span>
                  </span>
                  {admins.length > 1 && (
                    <button
                      type="button"
                      className="text-red-600 hover:underline dark:text-red-400"
                      onClick={() => setAdmins(admins.filter((a) => a !== email))}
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
                if (email && !admins.includes(email)) setAdmins([...admins, email])
                setNewAdmin('')
              }}
            >
              <input className={inputCls} placeholder="Add admin email…" value={newAdmin} onChange={(e) => setNewAdmin(e.target.value)} aria-label="New admin email" />
              <button type="submit" className={btnGhost}><Plus className="size-4" aria-hidden="true" /> Add</button>
            </form>
            <p className="mt-3 text-sm text-muted-foreground">Real admin access is enforced by Supabase Auth later.</p>
          </Card>

          <Card title="Data & backups">
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Login</dt><dd className="font-medium">Demo (placeholder)</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Data source</dt><dd className="font-medium">Markdown files + this browser</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Next step</dt><dd className="font-medium">Supabase Auth + database</dd></div>
            </dl>
            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                className={btnGhost}
                onClick={() => download('designindex-data.json', JSON.stringify({ tools, categories }, null, 2), 'application/json')}
              >
                <Download className="size-4" aria-hidden="true" /> Download full backup (JSON)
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

function AddToolTab({ categories, onAdd }: { categories: Category[]; onAdd: (t: Tool) => void }) {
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
      <PageHead title="Add Tool" sub="Add a new resource to the index." />
      <Card>
        <ToolForm tool={blank} categories={categories} onCancel={() => {}} onSave={(t) => onAdd({ ...t, slug: slugify(t.name) })} />
        <p className="mt-4 text-sm text-muted-foreground">In demo mode the new tool appears in the Tools tab and Overview counts, saved in this browser.</p>
      </Card>
    </div>
  )
}
