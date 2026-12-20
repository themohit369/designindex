'use client'

import { Check, Copy } from 'lucide-react'
import { useState } from 'react'
import { cn } from '@/lib/utils'

export const inputClass =
  'h-10 w-full rounded-md border bg-background px-3 text-base transition-colors placeholder:text-muted-foreground focus-visible:border-brand sm:h-9 sm:text-sm'

export function Field({
  label,
  htmlFor,
  hint,
  children,
}: {
  label: string
  htmlFor: string
  hint?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={htmlFor} className="text-sm font-medium">
          {label}
        </label>
        {hint && <span className="font-mono text-xs text-muted-foreground">{hint}</span>}
      </div>
      {children}
    </div>
  )
}

export function CharCount({ value, limit }: { value: string; limit: number }) {
  return <span className={cn('tabular-nums', value.length > limit && 'text-destructive')}>{`${value.length}/${limit}`}</span>
}

export function CopyButton({ text, label = 'Copy' }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false)

  async function copy() {
    await navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <button
      type="button"
      onClick={copy}
      className="inline-flex h-8 min-w-20 items-center justify-center gap-1.5 rounded-md border bg-background px-2.5 text-xs font-medium transition-[color,background-color,transform] hover:bg-muted motion-safe:active:scale-[0.97] pointer-coarse:h-10"
    >
      {copied ? <Check className="size-3.5 text-brand-text" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
      <span aria-live="polite">{copied ? 'Copied' : label}</span>
    </button>
  )
}

export function CodeBlock({ code, title }: { code: string; title: string }) {
  return (
    <div className="flex min-w-0 flex-col overflow-hidden rounded-lg border">
      <div className="flex items-center justify-between gap-2 border-b bg-muted/50 px-3 py-2">
        <span className="font-mono text-xs text-muted-foreground">{title}</span>
        <CopyButton text={code} />
      </div>
      <pre className="max-h-96 overflow-auto p-4 font-mono text-xs leading-relaxed">
        <code>{code}</code>
      </pre>
    </div>
  )
}

export function Panel({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn('flex flex-col gap-4 rounded-lg border bg-card p-5', className)}>
      <h3 className="text-sm font-semibold">{title}</h3>
      {children}
    </div>
  )
}
