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

function ThemeToggle() {
  const [dark, setDark] = useState(false)
  useEffect(() => {
    setDark(document.documentElement.classList.contains('dark'))
  }, [])
  function toggle() {
    const next = !dark
    setDark(next)
    document.documentElement.classList.toggle('dark', next)
    try {
      localStorage.setItem('designindex-theme', next ? 'dark' : 'light')
    } catch {}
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
