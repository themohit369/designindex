import type { Metadata } from 'next'
import Link from 'next/link'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeaderData } from '@/components/site-header-data'

export const metadata: Metadata = {
  title: 'Page not found — DesignIndex',
  description: 'This page is not in the index. Browse the curated toolbox for designers instead.',
}

export default function NotFound() {
  return (
    <>
      <SiteHeaderData />
      <main id="main" tabIndex={-1} className="mx-auto flex max-w-3xl flex-col items-start gap-6 px-4 py-16 focus:outline-none md:px-6 md:py-24">
        <p className="font-mono text-sm text-muted-foreground">404</p>
        <h1 className="text-balance text-3xl font-semibold leading-tight tracking-tight md:text-4xl">
          This page is not in the index.
        </h1>
        <p className="max-w-xl leading-relaxed text-muted-foreground">
          The tool or page you are looking for may have moved, or the link may be wrong. The full
          index is still here — every tool a designer needs, in one place.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/"
            className="inline-flex h-10 items-center justify-center rounded-md bg-foreground px-4 text-sm font-medium text-background transition-opacity hover:opacity-90"
          >
            Browse all tools
          </Link>
          <Link
            href="/about"
            className="inline-flex h-10 items-center justify-center rounded-md border px-4 text-sm font-medium transition-colors hover:bg-muted"
          >
            About DesignIndex
          </Link>
        </div>
      </main>
      <SiteFooter />
    </>
  )
}
