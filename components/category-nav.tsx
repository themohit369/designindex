'use client'

import { useEffect, useRef } from 'react'

import { type Category, CATEGORY_GROUPS } from '@/lib/types'
import { cn } from '@/lib/utils'

type CategoryNavProps = {
  categories: Category[]
  counts: Record<string, number>
  total: number
  active: string | null
  onSelect: (slug: string | null) => void
}

function NavItem({
  label,
  count,
  selected,
  onClick,
}: {
  label: string
  count: number
  selected: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={cn(
        'flex h-8 w-full items-center justify-between gap-2 rounded-md px-2.5 text-left text-sm transition-[color,background-color,transform] motion-safe:active:scale-[0.98] pointer-coarse:h-10',
        selected ? 'bg-muted font-medium text-foreground' : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground',
      )}
    >
      <span className="truncate">{label}</span>
      <span className="font-mono text-xs tabular-nums text-muted-foreground">{count}</span>
    </button>
  )
}

export function CategoryNav({ categories, counts, total, active, onSelect }: CategoryNavProps) {
  const stripRef = useRef<HTMLElement>(null)
  const sidebarRef = useRef<HTMLElement>(null)
  const firstRun = useRef(true)

  // Keep the active category visible: centre it in the mobile chip strip
  // (and in the desktop sidebar) instead of leaving it off-screen after a
  // shared link or a back-button restore. First run is instant; later
  // changes glide, unless the user prefers reduced motion.
  useEffect(() => {
    const behavior: ScrollBehavior =
      firstRun.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
    firstRun.current = false
    const strip = stripRef.current
    const chip = strip?.querySelector<HTMLElement>('[aria-pressed="true"]')
    if (strip && chip && (chip.offsetLeft < strip.scrollLeft || chip.offsetLeft + chip.clientWidth > strip.scrollLeft + strip.clientWidth)) {
      strip.scrollTo({ left: chip.offsetLeft - (strip.clientWidth - chip.clientWidth) / 2, behavior })
    }
    const sidebar = sidebarRef.current
    const item = sidebar?.querySelector<HTMLElement>('[aria-pressed="true"]')
    if (
      sidebar &&
      item &&
      (item.offsetTop < sidebar.scrollTop || item.offsetTop + item.clientHeight > sidebar.scrollTop + sidebar.clientHeight)
    ) {
      sidebar.scrollTo({ top: item.offsetTop - (sidebar.clientHeight - item.clientHeight) / 2, behavior })
    }
  }, [active])

  return (
    <>
      <nav
        ref={stripRef}
        aria-label="Categories"
        className="scrollbar-none relative -mx-4 flex gap-2 overflow-x-auto px-4 lg:hidden"
      >
        {[{ slug: null, name: 'All', count: total }, ...categories.map((c) => ({ slug: c.slug, name: c.name, count: counts[c.slug] ?? 0 }))].map(
          (item) => {
            const selected = active === item.slug
            return (
              <button
                key={item.slug ?? 'all'}
                type="button"
                onClick={() => onSelect(item.slug)}
                aria-pressed={selected}
                className={cn(
                  'flex h-9 shrink-0 items-center gap-2 rounded-full border px-3.5 text-sm transition-[color,background-color,border-color,transform] motion-safe:active:scale-[0.97] pointer-coarse:h-10',
                  selected ? 'border-foreground bg-foreground text-background' : 'bg-background text-muted-foreground hover:text-foreground',
                )}
              >
                {item.name}
                <span className={cn('font-mono text-xs tabular-nums', selected ? 'text-background/70' : 'text-muted-foreground')}>
                  {item.count}
                </span>
              </button>
            )
          },
        )}
      </nav>

      <nav
        ref={sidebarRef}
        aria-label="Categories"
        className="scrollbar-none sticky top-20 hidden max-h-[calc(100dvh-6rem)] flex-col gap-5 overflow-y-auto pb-6 lg:flex"
      >
        <NavItem label="All tools" count={total} selected={active === null} onClick={() => onSelect(null)} />
        {CATEGORY_GROUPS.map((group) => {
          const items = categories.filter((c) => c.group === group)
          if (items.length === 0) return null
          return (
            <div key={group} className="flex flex-col gap-0.5">
              <p className="px-2.5 pb-1 text-xs font-medium text-foreground">{group}</p>
              {items.map((category) => (
                <NavItem
                  key={category.slug}
                  label={category.name}
                  count={counts[category.slug] ?? 0}
                  selected={active === category.slug}
                  onClick={() => onSelect(category.slug)}
                />
              ))}
            </div>
          )
        })}
      </nav>
    </>
  )
}
