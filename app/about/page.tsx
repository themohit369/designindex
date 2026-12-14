import type { Metadata } from 'next'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { getDirectory } from '@/lib/cms'

export const metadata: Metadata = {
  title: 'About — DesignIndex',
  description: 'DesignIndex is a hand-curated index of tools and resources for designers.',
  alternates: { canonical: '/about' },
}

export default async function AboutPage() {
  const { tools, categories } = await getDirectory()
  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-12 md:px-6 md:py-16">
        <h1 className="text-balance text-3xl font-semibold leading-tight tracking-tight md:text-4xl">
          Every tool a designer needs, in one index.
        </h1>
        <div className="flex flex-col gap-4 leading-relaxed text-muted-foreground">
          <p>
            DesignIndex is a hand-curated directory of {tools.length.toLocaleString('en-US')} tools and resources
            across {categories.length} categories — design apps, AI, inspiration, UX, typography, color, icons,
            mockups, motion, web builders, SEO, learning and more.
          </p>
          <p>
            Every listing is reviewed by hand and sorted by what you are making, so you can stop digging through
            bookmarks. Pricing is labelled on every card, and a few tools run right here in your browser — no
            install, no account.
          </p>
          <p>
            Know a tool we missed?{' '}
            <a
              href="mailto:hello@designindex.studio?subject=Tool%20submission"
              className="text-brand underline-offset-4 hover:underline"
            >
              Send us the link
            </a>{' '}
            and why designers will love it.
          </p>
        </div>
      </main>
      <SiteFooter />
    </>
  )
}
