import { ArrowUpRight } from 'lucide-react'
import { NewsletterForm } from '@/components/newsletter-form'

export function SiteFooter() {
  return (
    <footer className="border-t">
      <div className="mx-auto flex max-w-7xl flex-col gap-10 px-4 py-14 md:px-6">
        <section
          id="submit"
          aria-labelledby="submit-title"
          className="flex scroll-mt-24 flex-col items-start justify-between gap-6 rounded-xl border bg-muted/40 p-8 md:flex-row md:items-center"
        >
          <div className="flex flex-col gap-2">
            <h2 id="submit-title" className="text-balance text-2xl font-semibold tracking-tight leading-tight">
              Know a tool we missed?
            </h2>
            <p className="max-w-md leading-relaxed text-muted-foreground">
              Every listing is reviewed by hand. Send us the link and why designers will love it.
            </p>
          </div>
          <a
            href="mailto:hello@designindex.studio?subject=Tool%20submission"
            className="flex h-10 shrink-0 items-center gap-2 rounded-md bg-foreground px-4 text-sm font-medium text-background transition-opacity hover:opacity-90"
          >
            Submit a tool
            <ArrowUpRight className="size-4" aria-hidden="true" />
          </a>
        </section>

        <section
          aria-labelledby="newsletter-title"
          className="flex flex-col items-start justify-between gap-6 rounded-xl border p-8 md:flex-row md:items-center"
        >
          <div className="flex flex-col gap-2">
            <h2 id="newsletter-title" className="text-balance text-2xl font-semibold tracking-tight leading-tight">
              Get the weekly DesignIndex
            </h2>
            <p className="max-w-md leading-relaxed text-muted-foreground">
              The best new design tools and resources, every week. No spam.
            </p>
          </div>
          <NewsletterForm />
        </section>

        <div className="flex flex-col justify-between gap-2 text-sm text-muted-foreground md:flex-row">
          <p>© {new Date().getFullYear()} DesignIndex. Curated for designers.</p>
          <nav aria-label="Footer" className="flex items-center gap-4">
            <a href="/about" className="hover:text-foreground">About</a>
            <a href="/privacy" className="hover:text-foreground">Privacy</a>
            <span className="font-mono text-xs">Built with care, not with ads.</span>
          </nav>
        </div>
      </div>
    </footer>
  )
}
