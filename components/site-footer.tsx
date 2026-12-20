import { ArrowUpRight } from 'lucide-react'
import { SubmitToolButton } from '@/components/submit-tool'

export function SiteFooter() {
  return (
    <footer className="border-t">
      <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 py-10 md:gap-10 md:px-6 md:py-14">
        <section
          id="submit"
          aria-labelledby="submit-title"
          className="flex flex-col items-start justify-between gap-5 rounded-xl border bg-muted/40 p-6 md:flex-row md:gap-6 md:p-8 md:items-center"
        >
          <div className="flex flex-col gap-2">
            <h2 id="submit-title" className="text-balance text-[1.375rem] font-semibold md:text-2xl tracking-tight leading-tight">
              Know a tool we missed?
            </h2>
            <p className="max-w-md leading-relaxed text-muted-foreground">
              Every listing is reviewed by hand. Tell us what it is and why designers will love it.
            </p>
          </div>
          <SubmitToolButton
            className="group/submit flex h-11 w-full shrink-0 items-center justify-center gap-2 md:h-10 md:w-auto rounded-md bg-foreground px-4 text-sm font-medium text-background transition-[opacity,transform] hover:opacity-90 motion-safe:active:scale-[0.97] pointer-coarse:h-11"
          >
            Submit a tool
            <ArrowUpRight className="size-4 transition-transform duration-200 motion-safe:group-hover/submit:-translate-y-0.5 motion-safe:group-hover/submit:translate-x-0.5" aria-hidden="true" />
          </SubmitToolButton>
        </section>

        <div className="flex flex-col justify-between gap-4 text-sm text-muted-foreground md:flex-row md:gap-2">
          <p>© {new Date().getFullYear()} DesignIndex. Curated for designers.</p>
          <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-5 gap-y-3 md:flex-nowrap md:gap-4">
            <a href="/?category=built-in-tools#browse" className="-my-2 whitespace-nowrap py-2 hover:text-foreground">Built-in tools</a>
            <a href="/about" className="-my-2 whitespace-nowrap py-2 hover:text-foreground">About</a>
            <a href="/privacy" className="-my-2 whitespace-nowrap py-2 hover:text-foreground">Privacy</a>
            <span className="w-full font-mono text-xs md:w-auto">Built with care, not with ads.</span>
          </nav>
        </div>
      </div>
    </footer>
  )
}
