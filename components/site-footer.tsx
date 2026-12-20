import { ArrowUpRight } from 'lucide-react'

export function SiteFooter() {
  return (
    <footer className="border-t">
      <div className="mx-auto flex max-w-7xl flex-col gap-10 px-4 py-14 md:px-6">
        <section
          id="submit"
          aria-labelledby="submit-title"
          className="flex flex-col items-start justify-between gap-6 rounded-xl border bg-muted/40 p-8 md:flex-row md:items-center"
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
            data-ga-event="submit_tool_click"
            className="group/submit flex h-10 shrink-0 items-center gap-2 rounded-md bg-foreground px-4 text-sm font-medium text-background transition-[opacity,transform] hover:opacity-90 motion-safe:active:scale-[0.97] pointer-coarse:h-11"
          >
            Submit a tool
            <ArrowUpRight className="size-4 transition-transform duration-200 motion-safe:group-hover/submit:-translate-y-0.5 motion-safe:group-hover/submit:translate-x-0.5" aria-hidden="true" />
          </a>
        </section>

        <div className="flex flex-col justify-between gap-2 text-sm text-muted-foreground md:flex-row">
          <p>© {new Date().getFullYear()} DesignIndex. Curated for designers.</p>
          <nav aria-label="Footer" className="flex items-center gap-4">
            <a href="/?category=built-in-tools#browse" className="hover:text-foreground">Built-in tools</a>
            <a href="/about" className="-my-2 py-2 hover:text-foreground">About</a>
            <a href="/privacy" className="-my-2 py-2 hover:text-foreground">Privacy</a>
            <span className="font-mono text-xs">Built with care, not with ads.</span>
          </nav>
        </div>
      </div>
    </footer>
  )
}
