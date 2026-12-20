import { ArrowLeft, ArrowUpRight } from 'lucide-react'
import Link from 'next/link'
import { Content } from 'v0-cms/react'
import { BuiltInWorkspace } from '@/components/built-in/built-in-workspace'
import { Badge, ToolCard, ToolIcon } from '@/components/tool-card'
import type { Category, Tool } from '@/lib/types'

type ToolDetailProps = {
  tool: Tool
  body: string
  category?: Category
  related: Tool[]
  categoryCount: number
}

const dateFormat = new Intl.DateTimeFormat('en', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })

export function ToolDetail({ tool, body, category, related, categoryCount }: ToolDetailProps) {
  const categoryHref = `/?category=${tool.category}#browse`

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-12 px-4 py-8 md:px-6 md:py-12">
      <nav aria-label="Breadcrumb">
        <ol className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <li>
            <Link href="/" className="-my-1.5 inline-flex items-center gap-1.5 py-1.5 hover:text-foreground">
              <ArrowLeft className="size-4" aria-hidden="true" />
              All tools
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link href={categoryHref} className="-my-1.5 inline-block py-1.5 hover:text-foreground">
              {category?.name ?? tool.category}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="truncate text-foreground">
            {tool.name}
          </li>
        </ol>
      </nav>

      <header className="flex flex-col gap-6 border-b pb-10 md:flex-row md:items-end md:justify-between">
        <div className="flex items-start gap-5">
          <ToolIcon tool={tool} large xl />
          <div className="flex min-w-0 flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={tool.pricing === 'Open Source' || tool.builtIn ? 'brand' : 'gray'}>
                {tool.builtIn ? 'Built-in' : tool.pricing}
              </Badge>
              {tool.featured && <Badge>Featured</Badge>}
            </div>
            <h1 className="text-balance text-3xl font-semibold tracking-tight leading-tight md:text-4xl">{tool.name}</h1>
            <p className="max-w-2xl text-pretty leading-relaxed text-muted-foreground">
              {tool.tagline ?? `A ${category?.name ?? 'design'} resource${tool.host ? ` from ${tool.host}` : ''}.`}
            </p>
          </div>
        </div>

        {tool.builtIn ? (
          <a
            href="#workspace"
            className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-md bg-foreground px-4 text-sm font-medium text-background transition-[opacity,transform] hover:opacity-90 motion-safe:active:scale-[0.97] pointer-coarse:h-11"
          >
            Open tool
          </a>
        ) : (
          <a
            href={tool.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-md bg-foreground px-4 text-sm font-medium text-background transition-[opacity,transform] hover:opacity-90 motion-safe:active:scale-[0.97] pointer-coarse:h-11"
          >
            Visit {tool.host || 'website'}
            <ArrowUpRight className="size-4" aria-hidden="true" />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        )}
      </header>

      {tool.builtIn && (
        <section id="workspace" aria-labelledby="workspace-heading">
          <h2 id="workspace-heading" className="sr-only">
            Try {tool.name}
          </h2>
          <BuiltInWorkspace slug={tool.slug} />
        </section>
      )}

      <div className="grid gap-10 lg:grid-cols-[1fr_320px]">
        <section aria-labelledby="about-heading" className="flex flex-col gap-4">
          <h2 id="about-heading" className="text-lg font-semibold tracking-tight leading-tight">
            About {tool.name}
          </h2>
          {body ? (
            <Content
              markdown={body}
              className="flex max-w-2xl flex-col gap-4 leading-relaxed text-muted-foreground [&_a]:text-brand-text [&_a]:underline-offset-4 hover:[&_a]:underline [&_strong]:text-foreground [&_ul]:list-disc [&_ul]:pl-5"
            />
          ) : (
            <div className="flex max-w-2xl flex-col gap-3 leading-relaxed text-muted-foreground">
              <p>
                {tool.tagline ? `${tool.tagline}. ` : ''}
                {tool.name} is one of {categoryCount} tools in {category?.name ?? 'the index'} on DesignIndex
                {category?.description
                  ? ` — ${category.description.charAt(0).toLowerCase()}${category.description.slice(1)}`
                  : '.'}
              </p>
              <p>
                {tool.builtIn
                  ? 'It runs right here in your browser — nothing to install and no account needed.'
                  : `It is listed as ${tool.pricing.toLowerCase()}. Visit ${tool.host || 'the website'} to try it out and confirm current pricing and plans.`}
                {related.length > 0 &&
                  ` Designers comparing options also look at ${related
                    .slice(0, 3)
                    .map((item) => item.name)
                    .join(', ')}.`}
              </p>
            </div>
          )}
        </section>

        <aside aria-label="Details" className="h-fit rounded-lg border">
          <dl className="flex flex-col divide-y text-sm">
            <DetailRow label="Category">
              <Link href={categoryHref} className="hover:text-brand-text">
                {category?.name ?? tool.category}
              </Link>
            </DetailRow>
            <DetailRow label="Pricing">{tool.pricing}</DetailRow>
            <DetailRow label="Website">
              {tool.builtIn ? (
                'Runs on DesignIndex'
              ) : (
                <a href={tool.url} target="_blank" rel="noopener noreferrer" className="truncate font-mono text-xs hover:text-brand-text">
                  {tool.host}
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              )}
            </DetailRow>
            <DetailRow label="Added">{dateFormat.format(new Date(tool.addedAt))}</DetailRow>
          </dl>
        </aside>
      </div>

      {related.length > 0 && (
        <section aria-labelledby="related-heading" className="flex flex-col gap-5 border-t pt-10">
          <div className="flex items-end justify-between gap-4">
            <div className="flex flex-col gap-1">
              <h2 id="related-heading" className="text-lg font-semibold tracking-tight leading-tight">
                More in {category?.name ?? 'this category'}
              </h2>
              <p className="text-sm tabular-nums text-muted-foreground">{categoryCount} tools in this category.</p>
            </div>
            <Link href={categoryHref} className="-my-1.5 shrink-0 py-1.5 text-sm font-medium hover:text-brand-text">
              View all
            </Link>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((item) => (
              <li key={item.slug}>
                <ToolCard tool={item} categoryName={category?.name} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

function DetailRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 truncate text-right">{children}</dd>
    </div>
  )
}
