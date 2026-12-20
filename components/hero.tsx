'use client'

import { useEffect, useRef } from 'react'
import { Command, Search, X } from 'lucide-react'
import type { Category, CategoryGroup } from '@/lib/types'
import { CATEGORY_GROUPS } from '@/lib/types'

type HeroProps = {
  toolCount: number
  categories: Category[]
  query: string
  onQueryChange: (value: string) => void
  onSelectCategory: (slug: string) => void
}

function CornerMark({ className }: { className: string }) {
  return (
    <span aria-hidden="true" className={`pointer-events-none absolute size-4 ${className}`}>
      <span className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-foreground/40" />
      <span className="absolute left-0 top-1/2 h-px w-full -translate-y-1/2 bg-foreground/40" />
    </span>
  )
}

export function Hero({ toolCount, categories, query, onQueryChange, onSelectCategory }: HeroProps) {
  const frameRef = useRef<HTMLDivElement>(null)
  const glowRaf = useRef(0)
  // Glow position eases toward the cursor (lerp) instead of snapping to it,
  // so fast mouse moves glide rather than jitter. Direct CSS-var writes,
  // no re-renders; the loop stops once settled to save CPU.
  const glow = useRef({ x: 0, y: 0, tx: 0, ty: 0, active: false, primed: false })

  function runGlow() {
    const frame = frameRef.current
    const g = glow.current
    if (!frame || !g.active) {
      glowRaf.current = 0
      return
    }
    g.x += (g.tx - g.x) * 0.14
    g.y += (g.ty - g.y) * 0.14
    frame.style.setProperty('--hero-x', `${g.x.toFixed(1)}px`)
    frame.style.setProperty('--hero-y', `${g.y.toFixed(1)}px`)
    if (Math.abs(g.tx - g.x) < 0.5 && Math.abs(g.ty - g.y) < 0.5) {
      glowRaf.current = 0
      return
    }
    glowRaf.current = requestAnimationFrame(runGlow)
  }

  function onPointerMove(event: React.PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== 'mouse') return
    const frame = frameRef.current
    if (!frame) return
    const rect = frame.getBoundingClientRect()
    const g = glow.current
    g.tx = event.clientX - rect.left
    g.ty = event.clientY - rect.top
    if (!g.primed) {
      // First entry: start at the cursor so the glow fades in in place
      // instead of flying in from a corner.
      g.x = g.tx
      g.y = g.ty
      g.primed = true
      frame.style.setProperty('--hero-x', `${g.x}px`)
      frame.style.setProperty('--hero-y', `${g.y}px`)
    }
    g.active = true
    frame.dataset.heroHover = 'true'
    if (!glowRaf.current) glowRaf.current = requestAnimationFrame(runGlow)
  }

  function onPointerLeave() {
    glow.current.active = false
    glow.current.primed = false
    cancelAnimationFrame(glowRaf.current)
    glowRaf.current = 0
    if (frameRef.current) frameRef.current.dataset.heroHover = 'false'
  }

  useEffect(() => () => cancelAnimationFrame(glowRaf.current), [])

  const firstByGroup = CATEGORY_GROUPS.map((group: CategoryGroup) => ({
    group,
    items: categories.filter((c) => c.group === group).slice(0, 2),
  }))

  return (
    <section className="mx-auto max-w-7xl px-4 pt-10 md:px-6 md:pt-16">
      <div
        ref={frameRef}
        onPointerMove={onPointerMove}
        onPointerLeave={onPointerLeave}
        className="relative border"
      >
        <CornerMark className="-left-2 -top-2" />
        <CornerMark className="-right-2 -top-2" />
        <CornerMark className="-bottom-2 -left-2" />
        <CornerMark className="-bottom-2 -right-2" />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-60 [background-image:linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] [background-size:52px_52px] [background-position:center] [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_75%)]"
        />
        {/* Brighter mesh revealed around the cursor (see .hero-mesh-glow). */}
        <div aria-hidden="true" className="hero-mesh-glow pointer-events-none absolute inset-0" />

        <div className="relative flex flex-col items-center gap-6 px-5 py-14 text-center md:py-20">
          <p className="rounded-full border bg-background px-3 py-1 font-mono text-xs text-muted-foreground">
            {toolCount.toLocaleString('en-US')} tools · {categories.length} categories
          </p>
          <h1 className="max-w-3xl text-balance text-4xl font-semibold leading-none tracking-tighter md:text-6xl">
            Every tool a designer needs, in one index.
          </h1>
          <p className="max-w-xl text-pretty leading-relaxed text-muted-foreground md:text-lg">
            Design apps, assets, builders and learning resources — sorted by what you&apos;re making, so you can stop
            digging through bookmarks.
          </p>

          <label htmlFor="tool-search" className="sr-only">
            Search tools
          </label>
          <div className="flex h-12 w-full max-w-xl items-center gap-3 rounded-lg border bg-background px-4 shadow-sm transition-colors focus-within:border-foreground/40 focus-within:ring-4 focus-within:ring-brand/15">
            <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <input
              id="tool-search"
              type="search"
              value={query}
              onChange={(event) => onQueryChange(event.target.value)}
              placeholder={`Search ${toolCount.toLocaleString('en-US')} tools: icons, fonts, SEO, mockups…`}
              autoComplete="off"
              className="h-full min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:hidden"
            />
            {query ? (
              <button
                type="button"
                onClick={() => onQueryChange('')}
                className="grid size-6 place-items-center rounded text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="size-4" aria-hidden="true" />
                <span className="sr-only">Clear search</span>
              </button>
            ) : (
              <kbd className="hidden h-5 items-center gap-0.5 rounded border bg-muted px-1.5 font-sans text-xs text-muted-foreground sm:flex">
                <Command className="size-3" aria-hidden="true" />
                <span className="sr-only">Command</span>K
              </kbd>
            )}
          </div>

          <div className="flex max-w-2xl flex-wrap justify-center gap-2">
            {firstByGroup.flatMap(({ items }) =>
              items.map((category) => (
                <button
                  key={category.slug}
                  type="button"
                  onClick={() => onSelectCategory(category.slug)}
                  className="rounded-full border bg-background px-3 py-1 text-sm text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground"
                >
                  {category.name}
                </button>
              )),
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
