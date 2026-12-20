'use client'

import { useEffect, useState, type ComponentType } from 'react'

// Built-in workspaces load with a plain dynamic import() inside an effect,
// so their JS is fetched only on the three built-in tool pages. next/dynamic
// was tried first, but its chunk still landed in every tool page's script
// tags via the client-reference manifest — 1,379 pages paying for tools
// they never render. Trade-off: the workspace is client-rendered (it is an
// interactive app; the page's title/tagline/about stay server-rendered),
// with a reserved-height placeholder while the chunk arrives.
const LOADERS: Record<string, () => Promise<{ default: ComponentType }>> = {
  'font-pairings-studio': () =>
    import('@/components/built-in/font-pairings-studio').then((m) => ({ default: m.FontPairingsStudio })),
  'json-ld-schema-generator': () =>
    import('@/components/built-in/json-ld-generator').then((m) => ({ default: m.JsonLdGenerator })),
  'serp-and-opengraph-previewer': () =>
    import('@/components/built-in/serp-previewer').then((m) => ({ default: m.SerpPreviewer })),
}

export function BuiltInWorkspace({ slug }: { slug: string }) {
  const [Workspace, setWorkspace] = useState<ComponentType | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const load = LOADERS[slug]
    if (!load) {
      setFailed(true)
      return
    }
    let cancelled = false
    load()
      .then((m) => {
        if (!cancelled) setWorkspace(() => m.default)
      })
      .catch(() => {
        if (!cancelled) setFailed(true)
      })
    return () => {
      cancelled = true
    }
  }, [slug])

  if (failed) {
    return (
      <p className="rounded-lg border border-dashed p-6 text-sm text-muted-foreground">
        This built-in tool isn&apos;t available yet.
      </p>
    )
  }
  if (!Workspace) {
    return (
      <div
        aria-busy="true"
        aria-label="Loading tool"
        className="min-h-[480px] rounded-lg border border-dashed bg-muted/30"
      />
    )
  }
  return <Workspace />
}
