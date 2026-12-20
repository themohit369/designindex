import type { Metadata } from 'next'
import { SiteFooter } from '@/components/site-footer'
import { SubmitToolButton } from '@/components/submit-tool'
import { SiteHeaderData } from '@/components/site-header-data'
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
      <SiteHeaderData />
      <main id="main" tabIndex={-1} className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-12 focus:outline-none md:px-6 md:py-16">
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
            Thirteen tools are built into DesignIndex itself and run free in your browser:{' '}
            <a href="/tools/font-pairings-studio" className="text-brand-text underline-offset-4 hover:underline">
              Font Pairings Studio
            </a>{', '}
            <a href="/tools/color-palette-generator" className="text-brand-text underline-offset-4 hover:underline">
              Color Palette Generator
            </a>{', '}
            <a href="/tools/gradient-generator" className="text-brand-text underline-offset-4 hover:underline">
              Gradient Generator
            </a>{', '}
            <a href="/tools/contrast-checker" className="text-brand-text underline-offset-4 hover:underline">
              Contrast Checker
            </a>{', '}
            <a href="/tools/box-shadow-generator" className="text-brand-text underline-offset-4 hover:underline">
              Box Shadow Generator
            </a>{', '}
            <a href="/tools/border-radius-generator" className="text-brand-text underline-offset-4 hover:underline">
              Border Radius Generator
            </a>{', '}
            <a href="/tools/px-to-rem-converter" className="text-brand-text underline-offset-4 hover:underline">
              PX to REM Converter
            </a>{', '}
            <a href="/tools/aspect-ratio-calculator" className="text-brand-text underline-offset-4 hover:underline">
              Aspect Ratio Calculator
            </a>{', '}
            <a href="/tools/favicon-generator" className="text-brand-text underline-offset-4 hover:underline">
              Favicon Generator
            </a>{', '}
            <a href="/tools/lorem-ipsum-generator" className="text-brand-text underline-offset-4 hover:underline">
              Lorem Ipsum Generator
            </a>{', '}
            <a href="/tools/svg-to-jsx" className="text-brand-text underline-offset-4 hover:underline">
              SVG to JSX Converter
            </a>{', '}
            <a href="/tools/serp-and-opengraph-previewer" className="text-brand-text underline-offset-4 hover:underline">
              SERP &amp; OpenGraph Previewer
            </a>{', and '}
            <a href="/tools/json-ld-schema-generator" className="text-brand-text underline-offset-4 hover:underline">
              JSON-LD Schema Generator
            </a>{'.'}
          </p>
          <p>
            Know a tool we missed?{' '}
            <SubmitToolButton className="text-brand-text underline-offset-4 hover:underline">
              Submit it here
            </SubmitToolButton>{' '}
            and why designers will love it.
          </p>
        </div>
        <section aria-labelledby="curator-heading" className="flex flex-col gap-3 border-t pt-8">
          <h2 id="curator-heading" className="text-lg font-semibold leading-tight tracking-tight">
            Curated by Mohit Panchal
          </h2>
          <div className="flex flex-col gap-4 leading-relaxed text-muted-foreground">
            <p>
              I&apos;m Mohit Panchal, a UI/UX designer. I kept losing good tools in bookmarks, tabs
              and old notes, so I built the index I wanted for myself — and I still review every
              listing by hand before it goes in. If a tool is here, it&apos;s because I&apos;d
              reach for it in real work.
            </p>
            <p>
              More of my work is at{' '}
              <a
                href="https://mohitpanchal.vercel.app"
                target="_blank"
                rel="noopener noreferrer"
                className="text-brand-text underline-offset-4 hover:underline"
              >
                mohitpanchal.vercel.app
              </a>
              .
            </p>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  )
}
