'use client'

import { useEffect, useState } from 'react'
import { Command, Moon, Search, Sun } from 'lucide-react'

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

export function SiteHeader() {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        focusToolSearch()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 md:px-6">
        <div className="flex items-center gap-8">
          <a href="/" className="flex items-center gap-2 text-base font-semibold tracking-tight">
            <span aria-hidden="true" className="grid size-6 place-items-center rounded-md bg-foreground">
              <span className="size-2.5 rotate-45 rounded-[2px] bg-background" />
            </span>
            DesignIndex
          </a>
          <nav aria-label="Primary" className="hidden items-center gap-1 text-sm md:flex">
            {[
              ['Browse', '/#browse'],
              ['New', '/#latest'],
              ['Categories', '/#categories'],
            ].map(([label, href]) => (
              <a
                key={href}
                href={href}
                className="rounded-md px-3 py-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                {label}
              </a>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={focusToolSearch}
            className="flex h-8 items-center gap-2 rounded-md border bg-background px-2.5 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground sm:w-56"
          >
            <Search className="size-4" aria-hidden="true" />
            <span className="hidden sm:inline">Search tools…</span>
            <span className="sr-only sm:hidden">Search tools</span>
            <kbd className="ml-auto hidden h-5 items-center gap-0.5 rounded border bg-muted px-1.5 font-sans text-xs sm:flex">
              <Command className="size-3" aria-hidden="true" />
              <span className="sr-only">Command</span>K
            </kbd>
          </button>
          <ThemeToggle />
          <a
            href="/#submit"
            className="hidden h-8 items-center rounded-md bg-foreground px-3 text-sm font-medium text-background transition-opacity hover:opacity-90 sm:flex"
          >
            Submit a tool
          </a>
        </div>
      </div>
    </header>
  )
}
