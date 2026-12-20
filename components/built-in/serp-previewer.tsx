'use client'

import { ImageIcon } from 'lucide-react'
import { useState } from 'react'
import { CharCount, CodeBlock, Field, Panel, inputClass } from '@/components/built-in/fields'
import { cn } from '@/lib/utils'

function truncate(text: string, max: number) {
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text
}

function parseUrl(raw: string) {
  try {
    const url = new URL(raw.startsWith('http') ? raw : `https://${raw}`)
    return { host: url.hostname.replace(/^www\./, ''), crumbs: url.pathname.split('/').filter(Boolean) }
  } catch {
    return { host: raw || 'example.com', crumbs: [] as string[] }
  }
}

function escapeAttr(value: string) {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
}

function isHttpUrl(value: string) {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' || url.protocol === 'http:'
  } catch {
    return false
  }
}

function OgImage({ src, className }: { src: string; className?: string }) {
  return (
    <div className={cn('grid aspect-[1.91/1] w-full place-items-center overflow-hidden bg-muted', className)}>
      {isHttpUrl(src) ? (
        // eslint-disable-next-line @next/next/no-img-element -- arbitrary user-provided preview URL
        <img src={src} alt="" className="size-full object-cover" />
      ) : (
        <ImageIcon className="size-6 text-muted-foreground" aria-hidden="true" />
      )}
    </div>
  )
}

export function SerpPreviewer() {
  const [title, setTitle] = useState('DesignIndex — The curated toolbox for designers')
  const [description, setDescription] = useState(
    'Over 1,383 hand-picked tools for designers across 28 categories: design apps, AI, typography, color, icons, mockups, SEO and more.',
  )
  const [url, setUrl] = useState('https://designindex-tools.vercel.app/tools')
  const [image, setImage] = useState('')
  const [siteName, setSiteName] = useState('DesignIndex')

  const { host, crumbs } = parseUrl(url)

  const metaTags = [
    `<title>${escapeAttr(title)}</title>`,
    `<meta name="description" content="${escapeAttr(description)}" />`,
    `<link rel="canonical" href="${escapeAttr(url)}" />`,
    '',
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="${escapeAttr(siteName)}" />`,
    `<meta property="og:title" content="${escapeAttr(title)}" />`,
    `<meta property="og:description" content="${escapeAttr(description)}" />`,
    `<meta property="og:url" content="${escapeAttr(url)}" />`,
    image && `<meta property="og:image" content="${escapeAttr(image)}" />`,
    '',
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escapeAttr(title)}" />`,
    `<meta name="twitter:description" content="${escapeAttr(description)}" />`,
    image && `<meta name="twitter:image" content="${escapeAttr(image)}" />`,
  ]
    .filter((line): line is string => typeof line === 'string')
    .join('\n')

  return (
    <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
      <div className="flex h-fit flex-col gap-4 rounded-lg border bg-card p-5">
        <Field label="Title" htmlFor="serp-title" hint={<CharCount value={title} limit={60} />}>
          <input id="serp-title" value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} />
        </Field>
        <Field label="Description" htmlFor="serp-description" hint={<CharCount value={description} limit={160} />}>
          <textarea
            id="serp-description"
            value={description}
            rows={4}
            onChange={(e) => setDescription(e.target.value)}
            className={cn(inputClass, 'h-auto resize-y py-2 leading-relaxed')}
          />
        </Field>
        <Field label="Page URL" htmlFor="serp-url">
          <input id="serp-url" type="url" value={url} onChange={(e) => setUrl(e.target.value)} className={inputClass} />
        </Field>
        <Field label="Site name" htmlFor="serp-site">
          <input id="serp-site" value={siteName} onChange={(e) => setSiteName(e.target.value)} className={inputClass} />
        </Field>
        <Field label="Share image URL" htmlFor="serp-image" hint="1200×630">
          <input
            id="serp-image"
            type="url"
            value={image}
            placeholder="https://…/og.png"
            onChange={(e) => setImage(e.target.value)}
            className={inputClass}
          />
        </Field>
      </div>

      <div className="flex min-w-0 flex-col gap-6">
        <Panel title="Google search result">
          <div className="flex max-w-xl flex-col gap-1">
            <div className="flex items-center gap-3">
              <span className="grid size-7 place-items-center rounded-full border bg-muted font-mono text-xs" aria-hidden="true">
                {(siteName || host).charAt(0).toUpperCase()}
              </span>
              <div className="flex min-w-0 flex-col">
                <span className="truncate text-sm">{siteName || host}</span>
                <span className="truncate text-xs text-muted-foreground">
                  {['https://' + host, ...crumbs].join(' › ')}
                </span>
              </div>
            </div>
            <p className="mt-1 text-xl leading-snug text-brand">{truncate(title, 60)}</p>
            <p className="text-sm leading-relaxed text-muted-foreground">{truncate(description, 160)}</p>
          </div>
        </Panel>

        <div className="grid gap-6 xl:grid-cols-2">
          <Panel title="X / Twitter">
            <div className="overflow-hidden rounded-2xl border">
              <div className="relative">
                <OgImage src={image} />
                <span className="absolute bottom-2 left-2 max-w-[80%] truncate rounded bg-foreground/70 px-1.5 py-0.5 text-xs text-background">
                  {truncate(title, 70)}
                </span>
              </div>
            </div>
            <span className="text-xs text-muted-foreground">From {host}</span>
          </Panel>

          <Panel title="LinkedIn / Facebook / Slack">
            <div className="overflow-hidden rounded-md border">
              <OgImage src={image} />
              <div className="flex flex-col gap-1 border-t bg-muted/40 p-3">
                <span className="font-mono text-xs uppercase text-muted-foreground">{host}</span>
                <span className="line-clamp-2 text-sm font-semibold">{title}</span>
                <span className="line-clamp-1 text-xs text-muted-foreground">{description}</span>
              </div>
            </div>
          </Panel>
        </div>

        <CodeBlock title="meta tags" code={metaTags} />
      </div>
    </div>
  )
}
