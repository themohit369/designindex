'use client'

import { memo, useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import Link from 'next/link'
import type { Tool } from '@/lib/types'
import { cn } from '@/lib/utils'

type ToolCardProps = {
  tool: Tool
  categoryName?: string
  isNew?: boolean
  size?: 'default' | 'large'
}

export function Badge({ children, tone = 'gray' }: { children: React.ReactNode; tone?: 'gray' | 'brand' }) {
  return (
    <span
      className={cn(
        'inline-flex h-5 items-center rounded-full px-2 text-xs font-medium',
        tone === 'brand' ? 'bg-brand/12 text-brand-text' : 'bg-muted text-muted-foreground',
      )}
    >
      {children}
    </span>
  )
}

export function ToolIcon({ tool, large, xl }: { tool: Tool; large: boolean; xl?: boolean }) {
  const [faviconState, setFaviconState] = useState<'loading' | 'loaded' | 'failed'>('loading')
  return (
    <span
      className={cn(
        'relative grid shrink-0 place-items-center overflow-hidden rounded-md border bg-background',
        xl ? 'size-16 rounded-xl' : large ? 'size-11' : 'size-9',
      )}
    >
      <span aria-hidden="true" className={cn('font-mono font-semibold', xl ? 'text-2xl' : 'text-sm')}>
        {tool.name.charAt(0)}
      </span>
      {tool.host && faviconState !== 'failed' && (
        // eslint-disable-next-line @next/next/no-img-element -- remote favicons from many domains
        <img
          src={`https://www.google.com/s2/favicons?domain=${tool.host}&sz=${xl ? 64 : 32}`}
          alt=""
          width={xl ? 32 : 20}
          height={xl ? 32 : 20}
          loading="lazy"
          decoding="async"
          onLoad={() => setFaviconState('loaded')}
          onError={() => setFaviconState('failed')}
          className={cn(
            'absolute bg-background transition-opacity',
            xl ? 'size-8' : 'size-5',
            faviconState === 'loaded' ? 'opacity-100' : 'opacity-0',
          )}
        />
      )}
    </span>
  )
}

// Memoized: with ~180 cards on the home page, a search keystroke must not
// re-render every card. Props are stable (decoded once in Directory).
export const ToolCard = memo(function ToolCard({ tool, categoryName, isNew, size = 'default' }: ToolCardProps) {
  const large = size === 'large'
  const description = tool.tagline ?? tool.host

  const body = (
    <>
      <div className="flex items-start gap-3">
        <ToolIcon tool={tool} large={large} />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h3 className="flex items-center gap-2 text-base font-medium leading-snug">
            <span className="truncate">{tool.name}</span>
            {isNew && <Badge tone="brand">New</Badge>}
          </h3>
          {description && (
            <p className={cn('line-clamp-2 text-pretty text-sm leading-relaxed text-muted-foreground', !tool.tagline && 'truncate font-mono text-xs')}>
              {description}
            </p>
          )}
        </div>
        {/* Direct link: opens the tool's own website in a new tab.
            Built-in tools open their workspace on the detail page. */}
        <a
          href={tool.builtIn ? `/tools/${tool.slug}#workspace` : tool.url}
          {...(tool.builtIn ? {} : { target: '_blank', rel: 'noopener noreferrer' })}
          aria-label={tool.builtIn ? `Open ${tool.name}` : `Visit ${tool.name} website (opens in a new tab)`}
          title={tool.builtIn ? `Open ${tool.name}` : `Visit ${tool.host}`}
          className="pointer-events-auto relative z-10 -m-2 shrink-0 rounded-md p-2 text-muted-foreground opacity-60 transition-[color,background-color,opacity,transform] hover:bg-muted hover:text-foreground focus-visible:opacity-100 active:scale-90 lg:opacity-0 lg:group-hover:opacity-100 lg:group-focus-within:opacity-100"
        >
          <ArrowUpRight className="size-4 transition-transform duration-200 motion-safe:group-hover:-translate-y-0.5 motion-safe:group-hover:translate-x-0.5" aria-hidden="true" />
        </a>
      </div>

      <div className="mt-auto flex items-center justify-between gap-2">
        <Badge tone={tool.pricing === 'Open Source' ? 'brand' : 'gray'}>{tool.pricing}</Badge>
        {tool.builtIn ? (
          <span className="text-xs font-medium text-brand-text">Try it free</span>
        ) : (
          categoryName && <span className="truncate text-xs text-muted-foreground">{categoryName}</span>
        )}
      </div>
    </>
  )

  // Stretched-link pattern: the whole card opens the detail page, while the
  // arrow above stays a separate, real link to the tool's own website.
  return (
    <div
      className={cn(
        'group relative flex h-full flex-col gap-4 rounded-lg border bg-card p-4 transition-[color,background-color,border-color,transform] duration-200 motion-safe:active:scale-[0.99]',
        'hover:border-foreground/25 hover:bg-muted/40',
        large && 'p-5',
        tool.builtIn && 'border-dashed',
      )}
    >
      <Link
        href={`/tools/${tool.slug}`}
        prefetch={false}
        aria-label={`${tool.name} details`}
        className="absolute inset-0 rounded-lg"
      />
      <div className="pointer-events-none flex h-full flex-col gap-4">{body}</div>
    </div>
  )
})
