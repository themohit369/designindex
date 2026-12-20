'use client'

import { useEffect, useRef, useState } from 'react'
import { ArrowRight, ChevronDown, Command, Menu, Moon, Search, Sun, X } from 'lucide-react'
import { CATEGORY_GROUPS } from '@/lib/types'
import { cn } from '@/lib/utils'
import { SubmitToolButton } from '@/components/submit-tool'

export type HeaderCategory = {
  slug: string
  name: string
  group: string
  count: number
}

export type HeaderLatestTool = {
  slug: string
  name: string
  tagline?: string
  host: string
  categoryName: string
  addedAt: string
}

type MenuId = 'browse' | 'new' | 'categories'

export function focusToolSearch() {
  const input = document.getElementById('tool-search') as HTMLInputElement | null
  if (!input) {
    window.location.href = '/?focus=search'
    return
  }
  input.scrollIntoView({ behavior: 'smooth', block: 'center' })
  input.focus({ preventScroll: true })
}

const THEME_KEY = 'designindex-theme'

function savedTheme(): 'dark' | 'light' | null {
  try {
    const t = localStorage.getItem(THEME_KEY)
    if (t === 'dark' || t === 'light') return t
  } catch {}
  const m = document.cookie.match(/(?:^|; )designindex-theme=(dark|light)/)
  return m ? (m[1] as 'dark' | 'light') : null
}

function applyTheme(dark: boolean) {
  const root = document.documentElement
  // Instant swap, like Vercel/GitHub. Suppress every element's own
  // transition for one frame so nothing trails behind the swap —
  // the old global cross-fade over thousands of nodes felt laggy.
  root.classList.add('no-theme-transition')
  root.classList.toggle('dark', dark)
  root.style.colorScheme = dark ? 'dark' : 'light'
  root.style.backgroundColor = dark ? '#0a0a0a' : '#ffffff'
  const color = dark ? '#0a0a0a' : '#ffffff'
  document
    .querySelectorAll('meta[name="theme-color"]')
    .forEach((el) => el.setAttribute('content', color))
  // Force the swap to paint with transitions off, then restore them
  // so normal hover transitions work again.
  void root.offsetHeight
  requestAnimationFrame(() => {
    requestAnimationFrame(() => root.classList.remove('no-theme-transition'))
  })
}

function persistTheme(dark: boolean) {
  const value = dark ? 'dark' : 'light'
  try {
    localStorage.setItem(THEME_KEY, value)
  } catch {}
  // Cookie backup (1 year): survives localStorage being cleared/blocked,
  // and the pre-paint script in app/layout.tsx reads either store.
  document.cookie = `${THEME_KEY}=${value}; path=/; max-age=31536000; SameSite=Lax`
}

export function ThemeToggle() {
  const [dark, setDark] = useState(false)
  useEffect(() => {
    setDark(document.documentElement.classList.contains('dark'))
    // Follow the system only while the user has made no explicit choice.
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    function onSystemChange(event: MediaQueryListEvent) {
      if (savedTheme()) return
      setDark(event.matches)
      applyTheme(event.matches)
    }
    media.addEventListener('change', onSystemChange)
    // Keep open tabs in sync when the theme changes in another tab.
    function onStorage(event: StorageEvent) {
      if (event.key !== THEME_KEY) return
      const next = event.newValue === 'dark'
      setDark(next)
      applyTheme(next)
    }
    window.addEventListener('storage', onStorage)
    return () => {
      media.removeEventListener('change', onSystemChange)
      window.removeEventListener('storage', onStorage)
    }
  }, [])
  function toggle() {
    const next = !dark
    setDark(next)
    applyTheme(next)
    persistTheme(next)
  }
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
      className="grid size-8 shrink-0 place-items-center rounded-md border bg-background text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
    >
      {dark ? <Sun className="size-4" aria-hidden="true" /> : <Moon className="size-4" aria-hidden="true" />}
    </button>
  )
}

const BROWSE_GROUPS: Array<{
  title: string
  items: Array<{ label: string; href: string; description: string; action?: 'submit' }>
}> = [
  {
    title: 'Explore',
    items: [
      { label: 'All tools', href: '/#browse', description: 'Every tool in the index' },
      { label: 'New this month', href: '/#latest', description: 'Fresh additions, last 30 days' },
      { label: 'Featured', href: '/#featured', description: 'What our curators reach for' },
      { label: 'Job boards', href: '/?category=job-portals#browse', description: 'Design and creative roles' },
      { label: 'Submit a tool', href: '/#submit', description: 'Know one we missed?', action: 'submit' },
    ],
  },
  {
    title: 'By pricing',
    items: [
      { label: 'Free', href: '/?pricing=Free#browse', description: 'No card, no catch' },
      { label: 'Freemium', href: '/?pricing=Freemium#browse', description: 'Free tier, paid extras' },
      { label: 'Paid', href: '/?pricing=Paid#browse', description: 'Worth paying for' },
      { label: 'Open source', href: '/?pricing=Open%20Source#browse', description: 'Free as in freedom' },
    ],
  },
  {
    title: 'Built-in tools',
    items: [
      {
        label: 'Font Pairings Studio',
        href: '/tools/font-pairings-studio',
        description: 'Pair typefaces side by side',
      },
      {
        label: 'JSON-LD Schema Generator',
        href: '/tools/json-ld-schema-generator',
        description: 'Structured data, copy-ready',
      },
      {
        label: 'SERP & OpenGraph Previewer',
        href: '/tools/serp-and-opengraph-previewer',
        description: 'See how links will look',
      },
      {
        label: 'Color Palette Generator',
        href: '/tools/color-palette-generator',
        description: 'Palettes with one keypress',
      },
      {
        label: 'Contrast Checker',
        href: '/tools/contrast-checker',
        description: 'WCAG ratios, fixed shades',
      },
      {
        label: 'View all built-in tools',
        href: '/?category=built-in-tools#browse',
        description: '13 free tools, no sign-up',
      },
    ],
  },
]

function formatAdded(addedAt: string) {
  return new Date(addedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}

function LatestToolItem({ tool, onNavigate }: { tool: HeaderLatestTool; onNavigate: () => void }) {
  const [faviconFailed, setFaviconFailed] = useState(false)
  return (
    <a
      href={`/tools/${tool.slug}`}
      onClick={onNavigate}
      className="flex items-start gap-3 rounded-lg px-3 py-2.5 transition-colors hover:bg-muted"
    >
      <span className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-md border bg-background text-sm font-semibold">
        {tool.host && !faviconFailed ? (
          // eslint-disable-next-line @next/next/no-img-element -- remote favicons from many domains
          <img
            src={`https://www.google.com/s2/favicons?domain=${tool.host}&sz=64`}
            alt=""
            width={20}
            height={20}
            loading="lazy"
            onError={() => setFaviconFailed(true)}
            className="size-5"
          />
        ) : (
          tool.name.charAt(0)
        )}
      </span>
      <span className="min-w-0">
        <span className="flex items-center gap-2">
          <span className="truncate text-sm font-medium text-foreground">{tool.name}</span>
          <span className="shrink-0 rounded-full border px-1.5 py-px text-[10px] font-medium leading-4 text-muted-foreground">
            New
          </span>
        </span>
        {tool.tagline && <span className="mt-0.5 block truncate text-sm text-muted-foreground">{tool.tagline}</span>}
        <span className="mt-0.5 block text-xs text-muted-foreground">
          {tool.categoryName} · {formatAdded(tool.addedAt)}
        </span>
      </span>
    </a>
  )
}

export function SiteHeader({
  categories = [],
  latest = [],
  total = 0,
}: {
  categories?: HeaderCategory[]
  latest?: HeaderLatestTool[]
  total?: number
}) {
  const [openMenu, setOpenMenu] = useState<MenuId | null>(null)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [mobileSection, setMobileSection] = useState<MenuId | null>(null)
  const openTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const headerRef = useRef<HTMLElement>(null)
  const buttonRefs = useRef<Partial<Record<MenuId, HTMLButtonElement | null>>>({})

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        focusToolSearch()
      }
      if (event.key === 'Escape') {
        setOpenMenu((current) => {
          if (current) buttonRefs.current[current]?.focus()
          return null
        })
        setMobileOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  // Desktop nav takes over at lg; never leave the mobile panel open there.
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)')
    function onChange(event: MediaQueryListEvent) {
      if (event.matches) setMobileOpen(false)
      else setOpenMenu(null)
    }
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  // Close on scroll: the panel hangs under a sticky header, so scrolling
  // the page with it open just leaves it floating over new content.
  useEffect(() => {
    if (!openMenu) return
    const startY = window.scrollY
    function onScroll() {
      if (Math.abs(window.scrollY - startY) > 60) setOpenMenu(null)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [openMenu])

  function clearTimers() {
    if (openTimer.current) clearTimeout(openTimer.current)
    if (closeTimer.current) clearTimeout(closeTimer.current)
    openTimer.current = null
    closeTimer.current = null
  }

  function scheduleOpen(menu: MenuId) {
    clearTimers()
    // Small intent delay so sweeping across the header does not flash
    // panels; switching between open menus is instant.
    if (openMenu) setOpenMenu(menu)
    else openTimer.current = setTimeout(() => setOpenMenu(menu), 70)
  }

  function scheduleClose() {
    clearTimers()
    closeTimer.current = setTimeout(() => setOpenMenu(null), 160)
  }

  function closeNow() {
    clearTimers()
    setOpenMenu(null)
    setMobileOpen(false)
  }

  const navItems: Array<{ id: MenuId; label: string }> = [
    { id: 'browse', label: 'Browse' },
    { id: 'new', label: 'New' },
    { id: 'categories', label: 'Categories' },
  ]

  return (
    <header
      ref={headerRef}
      onMouseLeave={scheduleClose}
      onBlur={(event) => {
        if (!headerRef.current?.contains(event.relatedTarget as Node)) setOpenMenu(null)
      }}
      className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur-md"
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 md:px-6">
        <div className="flex items-center gap-8">
          <a href="/" className="flex items-center gap-2 text-base font-semibold tracking-tight">
            <span aria-hidden="true" className="grid size-6 place-items-center rounded-md bg-foreground">
              <span className="size-2.5 rotate-45 rounded-[2px] bg-background" />
            </span>
            DesignIndex
          </a>
          <nav aria-label="Primary" className="hidden items-center gap-1 text-sm lg:flex">
            {navItems.map((item) => (
              <button
                key={item.id}
                ref={(el) => {
                  buttonRefs.current[item.id] = el
                }}
                type="button"
                aria-haspopup="true"
                aria-expanded={openMenu === item.id}
                onMouseEnter={() => scheduleOpen(item.id)}
                onFocus={() => scheduleOpen(item.id)}
                onClick={() => {
                  clearTimers()
                  setOpenMenu((current) => (current === item.id ? null : item.id))
                }}
                className={cn(
                  'flex items-center gap-1 rounded-md px-3 py-1.5 transition-colors hover:bg-muted hover:text-foreground',
                  openMenu === item.id ? 'bg-muted text-foreground' : 'text-muted-foreground',
                )}
              >
                {item.label}
                <ChevronDown
                  aria-hidden="true"
                  className={cn('size-3.5 transition-transform duration-150', openMenu === item.id && 'rotate-180')}
                />
              </button>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={focusToolSearch}
            className="flex h-8 items-center gap-2 rounded-md border bg-background px-2.5 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground sm:w-44 lg:w-56"
          >
            <Search className="size-4" aria-hidden="true" />
            <span className="hidden truncate whitespace-nowrap sm:inline">Search tools…</span>
            <span className="sr-only sm:hidden">Search tools</span>
            <kbd className="ml-auto hidden h-5 items-center gap-0.5 rounded border bg-muted px-1.5 font-sans text-xs sm:flex">
              <Command className="size-3" aria-hidden="true" />
              <span className="sr-only">Command</span>K
            </kbd>
          </button>
          <ThemeToggle />
          <SubmitToolButton className="hidden h-8 items-center rounded-md bg-foreground px-3 text-sm font-medium text-background transition-opacity hover:opacity-90 sm:flex">
            Submit a tool
          </SubmitToolButton>
          <button
            type="button"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((value) => !value)}
            className="grid size-8 shrink-0 place-items-center rounded-md border bg-background text-muted-foreground transition-colors hover:bg-muted hover:text-foreground lg:hidden"
          >
            {mobileOpen ? <X className="size-4" aria-hidden="true" /> : <Menu className="size-4" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* Desktop mega menu panel */}
      {openMenu && (
        <div className="absolute inset-x-0 top-full hidden lg:block" onMouseEnter={clearTimers}>
          <div className="mx-auto max-w-7xl px-4 md:px-6">
            <div className="mega-menu-panel mt-2 rounded-xl border bg-background p-6 shadow-lg shadow-black/5 dark:shadow-black/40">
              {openMenu === 'categories' && (
                <div className="grid grid-cols-5 gap-8">
                  {CATEGORY_GROUPS.map((group) => {
                    const items = categories.filter((c) => c.group === group)
                    if (items.length === 0) return null
                    return (
                      <div key={group}>
                        <p className="px-2.5 pb-2 text-xs font-medium text-foreground">{group}</p>
                        <ul className="flex flex-col gap-0.5">
                          {items.map((category) => (
                            <li key={category.slug}>
                              <a
                                href={`/?category=${category.slug}#browse`}
                                onClick={closeNow}
                                className="flex h-8 items-center justify-between gap-2 rounded-md px-2.5 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                              >
                                <span className="truncate">{category.name}</span>
                                <span className="font-mono text-xs tabular-nums">{category.count}</span>
                              </a>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )
                  })}
                </div>
              )}

              {openMenu === 'browse' && (
                <div className="grid grid-cols-3 gap-8">
                  {BROWSE_GROUPS.map((group) => (
                    <div key={group.title}>
                      <p className="px-3 pb-2 text-xs font-medium text-foreground">{group.title}</p>
                      <ul className="flex flex-col gap-0.5">
                        {group.items.map((item) => (
                          <li key={item.href}>
                            {item.action === 'submit' ? (
                              <SubmitToolButton
                                onOpen={closeNow}
                                className="block w-full rounded-lg px-3 py-2 text-left transition-colors hover:bg-muted"
                              >
                                <span className="block text-sm font-medium text-foreground">{item.label}</span>
                                <span className="mt-0.5 block text-sm text-muted-foreground">{item.description}</span>
                              </SubmitToolButton>
                            ) : (
                              <a
                                href={item.href}
                                onClick={closeNow}
                                className="block rounded-lg px-3 py-2 transition-colors hover:bg-muted"
                              >
                                <span className="block text-sm font-medium text-foreground">{item.label}</span>
                                <span className="mt-0.5 block text-sm text-muted-foreground">{item.description}</span>
                              </a>
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              )}

              {openMenu === 'new' && (
                <div>
                  <div className="flex items-baseline justify-between px-3 pb-2">
                    <p className="text-xs font-medium text-foreground">Latest additions</p>
                    <p className="text-xs text-muted-foreground">{total.toLocaleString('en-US')} tools and counting</p>
                  </div>
                  <ul className="grid grid-cols-2 gap-x-4 gap-y-0.5">
                    {latest.map((tool) => (
                      <li key={tool.slug}>
                        <LatestToolItem tool={tool} onNavigate={closeNow} />
                      </li>
                    ))}
                  </ul>
                  <div className="mt-4 border-t px-3 pt-4">
                    <a
                      href="/?sort=newest#browse"
                      onClick={closeNow}
                      className="inline-flex items-center gap-1 text-sm font-medium text-foreground transition-opacity hover:opacity-70"
                    >
                      View all new tools
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="mega-menu-panel absolute inset-x-0 top-full max-h-[calc(100dvh-4rem)] overflow-y-auto border-b bg-background lg:hidden">
          <nav aria-label="Mobile" className="flex flex-col px-4 py-3">
            {navItems.map((item) => (
              <div key={item.id} className="border-b last:border-b-0">
                <button
                  type="button"
                  aria-expanded={mobileSection === item.id}
                  onClick={() => setMobileSection((current) => (current === item.id ? null : item.id))}
                  className="flex h-11 w-full items-center justify-between text-sm font-medium"
                >
                  {item.label}
                  <ChevronDown
                    aria-hidden="true"
                    className={cn('size-4 text-muted-foreground transition-transform duration-150', mobileSection === item.id && 'rotate-180')}
                  />
                </button>

                {mobileSection === 'browse' && item.id === 'browse' && (
                  <ul className="flex flex-col pb-3">
                    {BROWSE_GROUPS.flatMap((group) => group.items).map((link) => (
                      <li key={link.href}>
                        {link.action === 'submit' ? (
                          <SubmitToolButton
                            onOpen={closeNow}
                            className="flex h-9 w-full items-center rounded-md px-2 text-left text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
                          >
                            {link.label}
                          </SubmitToolButton>
                        ) : (
                          <a href={link.href} onClick={closeNow} className="flex h-9 items-center rounded-md px-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground">
                            {link.label}
                          </a>
                        )}
                      </li>
                    ))}
                  </ul>
                )}

                {mobileSection === 'new' && item.id === 'new' && (
                  <div className="pb-3">
                    <ul className="flex flex-col">
                      {latest.slice(0, 5).map((tool) => (
                        <li key={tool.slug}>
                          <LatestToolItem tool={tool} onNavigate={closeNow} />
                        </li>
                      ))}
                    </ul>
                    <a href="/?sort=newest#browse" onClick={closeNow} className="mt-2 inline-flex items-center gap-1 px-3 text-sm font-medium">
                      View all new tools
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </a>
                  </div>
                )}

                {mobileSection === 'categories' && item.id === 'categories' && (
                  <div className="flex flex-col gap-4 pb-4">
                    {CATEGORY_GROUPS.map((group) => {
                      const items = categories.filter((c) => c.group === group)
                      if (items.length === 0) return null
                      return (
                        <div key={group}>
                          <p className="px-2 pb-1 text-xs font-medium">{group}</p>
                          <ul className="flex flex-col">
                            {items.map((category) => (
                              <li key={category.slug}>
                                <a
                                  href={`/?category=${category.slug}#browse`}
                                  onClick={closeNow}
                                  className="flex h-9 items-center justify-between rounded-md px-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
                                >
                                  {category.name}
                                  <span className="font-mono text-xs tabular-nums">{category.count}</span>
                                </a>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            ))}
            <SubmitToolButton onOpen={closeNow} className="flex h-11 items-center text-left text-sm font-medium">
              Submit a tool
            </SubmitToolButton>
          </nav>
        </div>
      )}
    </header>
  )
}
