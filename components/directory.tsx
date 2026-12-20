'use client'

import { useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { CategoryNav } from '@/components/category-nav'
import { FilterBar, type SortOrder } from '@/components/filter-bar'
import { Hero } from '@/components/hero'
import { SectionHeading } from '@/components/section-heading'
import { focusToolSearch } from '@/components/site-header'
import { SubmitToolButton } from '@/components/submit-tool'
import { ToolCard } from '@/components/tool-card'
import {
  PRICING_VALUES,
  type Category,
  type PricingFilter,
  type SlimTool,
  type Tool,
  isNew,
  matchesPricing,
} from '@/lib/types'

type DirectoryProps = {
  index: SlimTool[]
  categories: Category[]
}

function hostOf(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return ''
  }
}

/**
 * Category preview sections below the fold mount only as they approach the
 * viewport, so the first paint carries ~24 cards instead of ~180 (and their
 * favicons). The placeholder reserves roughly the section's height at each
 * breakpoint so mounting does not shove the page around; the look once
 * mounted is unchanged.
 */
function LazySection({
  id,
  eager,
  children,
}: {
  id: string
  eager: boolean
  children: React.ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(eager)

  useEffect(() => {
    if (visible || !ref.current) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true)
          observer.disconnect()
        }
      },
      { rootMargin: '1200px 0px' },
    )
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [visible])

  if (visible) return <>{children}</>
  return (
    <div
      ref={ref}
      id={id}
      aria-hidden="true"
      className="min-h-[940px] sm:min-h-[510px] xl:min-h-[370px]"
    />
  )
}

// Layout effect on the client so a shared filtered link applies its filters
// before first paint; plain effect on the server to avoid the SSR warning.
const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect

const PAGE_SIZE = 48
const PREVIEW_SIZE = 6

function sortTools(tools: Tool[], sort: SortOrder) {
  const sorted = [...tools]
  if (sort === 'az') return sorted.sort((a, b) => a.name.localeCompare(b.name))
  if (sort === 'newest') return sorted.sort((a, b) => b.addedAt.localeCompare(a.addedAt))
  return sorted.sort((a, b) => Number(b.featured) - Number(a.featured) || a.name.localeCompare(b.name))
}

const grid = 'grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3'

export function Directory({ index, categories }: DirectoryProps) {
  // Decode the slim tuples once; object identity stays stable so memoized
  // cards do not re-render on every keystroke.
  const tools = useMemo<Tool[]>(
    () =>
      index.map(([slug, name, tagline, url, categoryIndex, pricingIndex, flags, addedDay]) => ({
        slug,
        name,
        tagline: tagline ?? undefined,
        url,
        host: hostOf(url),
        builtIn: (flags & 2) !== 0,
        category: categories[categoryIndex]?.slug ?? '',
        pricing: PRICING_VALUES[pricingIndex] ?? 'Free',
        featured: (flags & 1) !== 0,
        addedAt: new Date(addedDay * 86_400_000).toISOString(),
      })),
    [index, categories],
  )
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<string | null>(null)
  const [pricing, setPricing] = useState<PricingFilter | null>(null)
  const [sort, setSort] = useState<SortOrder>('featured')
  const [visible, setVisible] = useState(PAGE_SIZE)

  // Discrete filter changes (category, pricing, sort, clear) push a history
  // entry so the back button restores the previous filter instead of leaving
  // the page. Typing in search only replaces, so back is not buried under
  // one entry per keystroke.
  const pushNextRef = useRef(false)

  // Filters live in the URL (?category=&pricing=&q=&sort=) so views can be
  // shared and the back button restores them. Read before first paint (the
  // inline script in the root layout hides <main> until this runs when the
  // URL carries filters, so a shared link never flashes the full home page)
  // and again on popstate; the page itself stays static.
  useIsomorphicLayoutEffect(() => {
    function readUrl() {
      const params = new URLSearchParams(window.location.search)
      const cat = params.get('category')
      setCategory(categories.some((c) => c.slug === cat) ? cat : null)
      const price = params.get('pricing')
      setPricing(price === 'Free' || price === 'Freemium' || price === 'Paid' || price === 'Open Source' ? price : null)
      setQuery(params.get('q') ?? '')
      const sortParam = params.get('sort')
      setSort(sortParam === 'az' || sortParam === 'newest' ? sortParam : 'featured')
      setVisible(PAGE_SIZE)
      if (params.get('focus') === 'search') focusToolSearch()
    }
    readUrl()
    delete document.documentElement.dataset.pendingFilter
    window.addEventListener('popstate', readUrl)
    return () => window.removeEventListener('popstate', readUrl)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const params = new URLSearchParams()
    if (category) params.set('category', category)
    if (pricing) params.set('pricing', pricing)
    if (query.trim()) params.set('q', query.trim())
    if (sort !== 'featured') params.set('sort', sort)
    const next = params.toString() ? `/?${params}${window.location.hash}` : `/${window.location.hash}`
    if (next !== window.location.pathname + window.location.search + window.location.hash) {
      if (pushNextRef.current) window.history.pushState(null, '', next)
      else window.history.replaceState(null, '', next)
    }
    pushNextRef.current = false
  }, [category, pricing, query, sort])

  // "#latest" only exists while browsing; clear filters first so the
  // header "New" link never points at a section that is not rendered.
  useEffect(() => {
    function onHashChange() {
      if (window.location.hash === '#latest' && (category || pricing || query)) {
        setCategory(null)
        setPricing(null)
        setQuery('')
        requestAnimationFrame(() =>
          document.getElementById('latest')?.scrollIntoView({
            behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
            block: 'start',
          }),
        )
      }
    }
    onHashChange()
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [category, pricing, query])

  const categoryNames = useMemo(() => Object.fromEntries(categories.map((c) => [c.slug, c.name])), [categories])
  const categoryDescriptions = useMemo(
    () => Object.fromEntries(categories.map((c) => [c.slug, c.description])),
    [categories],
  )

  const counts = useMemo(() => {
    const result: Record<string, number> = {}
    for (const tool of tools) result[tool.category] = (result[tool.category] ?? 0) + 1
    return result
  }, [tools])

  // Typing stays instant in the input; the (heavier) result list follows a
  // deferred copy so a keystroke never blocks on filtering 1,300+ tools.
  const deferredQuery = useDeferredValue(query)
  const normalizedQuery = deferredQuery.trim().toLowerCase()
  const isBrowsing = !normalizedQuery && !category && !pricing

  // Search haystacks are built once per catalogue, not rebuilt (and
  // re-lowercased) for every tool on every keystroke.
  const haystacks = useMemo(
    () =>
      tools.map((tool) =>
        `${tool.name} ${tool.tagline ?? ''} ${tool.host} ${categoryNames[tool.category] ?? ''} ${categoryDescriptions[tool.category] ?? ''} ${tool.pricing}`.toLowerCase(),
      ),
    [tools, categoryNames, categoryDescriptions],
  )

  const results = useMemo(() => {
    if (isBrowsing) return []
    const words = normalizedQuery ? normalizedQuery.split(/\s+/) : []
    const filtered = tools.filter((tool, i) => {
      if (category && tool.category !== category) return false
      if (pricing && !matchesPricing(tool.pricing, pricing)) return false
      if (words.length === 0) return true
      return words.every((word) => haystacks[i].includes(word))
    })
    const sorted = sortTools(filtered, sort)
    // A tool can sit in two categories (e.g. ColorZilla + its extension entry);
    // search results show it once.
    if (!normalizedQuery) return sorted
    const seen = new Set<string>()
    return sorted.filter((tool) => {
      const key = tool.url.toLowerCase().replace(/\/$/, '')
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
  }, [tools, category, pricing, normalizedQuery, sort, haystacks, isBrowsing])

  const byCategory = useMemo(() => {
    const map: Record<string, Tool[]> = {}
    for (const tool of sortTools(tools, 'featured')) (map[tool.category] ??= []).push(tool)
    return map
  }, [tools])

  const featured = useMemo(() => {
    const picks = sortTools(tools.filter((tool) => tool.featured), 'az')
    if (picks.length <= 6) return picks
    // Rotate daily so every featured tool gets home-page time, not just A–F.
    const day = Math.floor(Date.now() / 86_400_000)
    const start = day % picks.length
    return [...picks.slice(start), ...picks.slice(0, start)].slice(0, 6)
  }, [tools])
  const latest = useMemo(
    () =>
      sortTools(
        tools.filter((tool) => Date.now() - new Date(tool.addedAt).getTime() < 30 * 86_400_000),
        'newest',
      ).slice(0, 6),
    [tools],
  )

  function selectCategory(slug: string | null) {
    if (slug !== category) pushNextRef.current = true
    setCategory(slug)
    setVisible(PAGE_SIZE)
    // Instant, never animated: this is a many-times-a-day action, and the
    // old 750ms smooth yank also produced the largest measured layout
    // shift. Only scroll when the results are not already at the top.
    const browse = document.getElementById('browse')
    if (browse) {
      const top = browse.getBoundingClientRect().top
      if (top < 0 || top > 160) browse.scrollIntoView({ behavior: 'auto', block: 'start' })
    }
  }

  function updateQuery(value: string) {
    setQuery(value)
    setVisible(PAGE_SIZE)
  }

  function updatePricing(value: PricingFilter | null) {
    if (value !== pricing) pushNextRef.current = true
    setPricing(value)
    setVisible(PAGE_SIZE)
  }

  function updateSort(value: SortOrder) {
    if (value !== sort) pushNextRef.current = true
    setSort(value)
  }

  function resetFilters() {
    pushNextRef.current = true
    setQuery('')
    setCategory(null)
    setPricing(null)
    setVisible(PAGE_SIZE)
  }

  const [announcedCount, setAnnouncedCount] = useState('')
  useEffect(() => {
    if (isBrowsing) {
      setAnnouncedCount('')
      return
    }
    const timer = setTimeout(
      () => setAnnouncedCount(`${results.length} ${results.length === 1 ? 'tool' : 'tools'} found`),
      500,
    )
    return () => clearTimeout(timer)
  }, [isBrowsing, results.length])

  const activeCategory = categories.find((c) => c.slug === category)
  const resultTitle = activeCategory
    ? activeCategory.name
    : normalizedQuery
      ? `Results for “${deferredQuery.trim()}”`
      : 'All tools'

  return (
    <>
      <Hero
        toolCount={tools.length}
        categories={categories}
        query={query}
        onQueryChange={updateQuery}
        onSelectCategory={selectCategory}
      />

      <div className="mx-auto grid max-w-7xl gap-6 px-4 pb-20 pt-12 md:px-6 lg:grid-cols-[232px_1fr] lg:gap-12">
        <aside id="categories" className="min-w-0">
          <CategoryNav
            categories={categories}
            counts={counts}
            total={tools.length}
            active={category}
            onSelect={selectCategory}
          />
        </aside>

        <div className="flex min-w-0 flex-col gap-14">
          <p aria-live="polite" className="sr-only">
            {announcedCount}
          </p>
          <div id="browse" className="flex flex-col gap-6">
            <FilterBar pricing={pricing} onPricingChange={updatePricing} sort={sort} onSortChange={updateSort} />

            {isBrowsing ? (
              <section aria-labelledby="featured" className="flex flex-col gap-4">
                <SectionHeading id="featured" title="Featured" description="The tools our curators reach for every week." />
                <ul className={grid}>
                  {featured.map((tool) => (
                    <li key={tool.slug}>
                      <ToolCard
                        tool={tool}
                        size="large"
                        categoryName={categoryNames[tool.category]}
                        isNew={isNew(tool.addedAt)}
                      />
                    </li>
                  ))}
                </ul>
              </section>
            ) : (
              <section aria-labelledby="results" className="flex flex-col gap-4">
                <SectionHeading
                  id="results"
                  title={resultTitle}
                  count={results.length}
                  description={activeCategory?.description}
                  action={
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="h-8 shrink-0 rounded-md border px-3 text-sm text-muted-foreground transition-[color,background-color,transform] hover:bg-muted hover:text-foreground motion-safe:active:scale-[0.97] pointer-coarse:h-10"
                    >
                      Clear filters
                    </button>
                  }
                />
                {results.length > 0 ? (
                  <>
                    <ul className={grid}>
                      {results.slice(0, visible).map((tool) => (
                        <li key={tool.slug}>
                          <ToolCard
                            tool={tool}
                            categoryName={activeCategory ? undefined : categoryNames[tool.category]}
                            isNew={isNew(tool.addedAt)}
                          />
                        </li>
                      ))}
                    </ul>
                    {results.length > visible && (
                      <div className="flex flex-col items-center gap-2 pt-2">
                        <button
                          type="button"
                          onClick={() => setVisible((v) => v + PAGE_SIZE)}
                          className="h-10 rounded-md border bg-background px-4 text-sm font-medium transition-[color,background-color,transform] hover:bg-muted motion-safe:active:scale-[0.97] pointer-coarse:h-11"
                        >
                          Show more
                        </button>
                        <p className="text-xs tabular-nums text-muted-foreground">
                          Showing {visible} of {results.length}
                        </p>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed px-6 py-16 text-center">
                    <p className="font-medium">Nothing matches yet.</p>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      Try a broader word, or{' '}
                      <SubmitToolButton className="text-brand-text underline-offset-4 hover:underline">
                        suggest the tool
                      </SubmitToolButton>{' '}
                      you were looking for.
                    </p>
                  </div>
                )}
              </section>
            )}
          </div>

          {isBrowsing && (
            <>
              {latest.length > 0 && (
              <section aria-labelledby="latest" className="flex flex-col gap-4">
                <SectionHeading id="latest" title="New this month" description="Fresh additions to the index." />
                <ul className={grid}>
                  {latest.map((tool) => (
                    <li key={tool.slug}>
                      <ToolCard
                        tool={tool}
                        categoryName={categoryNames[tool.category]}
                        isNew={isNew(tool.addedAt)}
                      />
                    </li>
                  ))}
                </ul>
              </section>
              )}

              {categories.map((cat, catIndex) => {
                const inCategory = byCategory[cat.slug] ?? []
                if (inCategory.length === 0) return null
                return (
                  <LazySection key={cat.slug} id={`cat-${cat.slug}`} eager={catIndex < 2}>
                  <section aria-labelledby={`cat-${cat.slug}`} className="flex flex-col gap-4 [contain-intrinsic-size:auto_420px] [content-visibility:auto]">
                    <SectionHeading
                      id={`cat-${cat.slug}`}
                      title={cat.name}
                      count={inCategory.length}
                      description={cat.description}
                      action={
                        inCategory.length > PREVIEW_SIZE ? (
                          <button
                            type="button"
                            onClick={() => selectCategory(cat.slug)}
                            className="group/viewall flex h-8 shrink-0 items-center gap-1 rounded-md px-2 text-sm font-medium text-foreground transition-[color,background-color,transform] hover:bg-muted motion-safe:active:scale-[0.97] pointer-coarse:h-10"
                          >
                            View all
                            <ArrowRight className="size-4 transition-transform duration-200 motion-safe:group-hover/viewall:translate-x-0.5" aria-hidden="true" />
                          </button>
                        ) : null
                      }
                    />
                    <ul className={grid}>
                      {inCategory.slice(0, PREVIEW_SIZE).map((tool) => (
                        <li key={tool.slug}>
                          <ToolCard tool={tool} isNew={isNew(tool.addedAt)} />
                        </li>
                      ))}
                    </ul>
                  </section>
                  </LazySection>
                )
              })}
            </>
          )}
        </div>
      </div>
    </>
  )
}
