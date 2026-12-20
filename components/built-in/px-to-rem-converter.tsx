'use client'

import { Check } from 'lucide-react'
import { useState } from 'react'
import { CodeBlock, CopyButton, Field, Panel, inputClass } from '@/components/built-in/fields'
import { cn } from '@/lib/utils'

const COMMON = [4, 6, 8, 10, 12, 14, 16, 18, 20, 24, 28, 32, 36, 40, 48, 56, 64, 72, 80, 96]

function fmt(n: number) {
  if (!Number.isFinite(n)) return ''
  return String(Math.round(n * 10000) / 10000)
}

export function PxToRemConverter() {
  const [base, setBase] = useState('16')
  const [px, setPx] = useState('24')
  const [rem, setRem] = useState('1.5')
  const [copiedPx, setCopiedPx] = useState<number | null>(null)

  const baseNum = parseFloat(base)
  const validBase = Number.isFinite(baseNum) && baseNum > 0

  function onPx(value: string) {
    setPx(value)
    const n = parseFloat(value)
    setRem(validBase && Number.isFinite(n) ? fmt(n / baseNum) : '')
  }

  function onRem(value: string) {
    setRem(value)
    const n = parseFloat(value)
    setPx(validBase && Number.isFinite(n) ? fmt(n * baseNum) : '')
  }

  function onBase(value: string) {
    setBase(value)
    const b = parseFloat(value)
    const n = parseFloat(px)
    if (Number.isFinite(b) && b > 0 && Number.isFinite(n)) setRem(fmt(n / b))
  }

  async function copyRow(value: number) {
    if (!validBase) return
    await navigator.clipboard.writeText(`${fmt(value / baseNum)}rem`)
    setCopiedPx(value)
    setTimeout(() => setCopiedPx(null), 1500)
  }

  const css = validBase && px && rem
    ? `/* ${px}px at a ${base}px base */\nfont-size: ${rem}rem;\n\n/* Spacing scale */\n${COMMON.map((v) => `--space-${v}: ${fmt(v / baseNum)}rem; /* ${v}px */`).join('\n')}`
    : '/* Enter a base size and a value to generate CSS. */'

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="flex flex-col gap-6">
        <Panel title="Convert">
          <Field label="Base font size (px)" htmlFor="pxrem-base" hint="html { font-size }">
            <input id="pxrem-base" type="number" min="1" step="any" inputMode="decimal" value={base} onChange={(e) => onBase(e.target.value)} className={inputClass} />
          </Field>
          {!validBase && <p className="text-sm text-destructive">Base size must be a number greater than 0.</p>}
          <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-3">
            <Field label="Pixels (px)" htmlFor="pxrem-px">
              <input id="pxrem-px" type="number" step="any" inputMode="decimal" value={px} onChange={(e) => onPx(e.target.value)} className={inputClass} />
            </Field>
            <span className="pb-2 text-muted-foreground" aria-hidden="true">=</span>
            <Field label="Rem (rem)" htmlFor="pxrem-rem">
              <input id="pxrem-rem" type="number" step="any" inputMode="decimal" value={rem} onChange={(e) => onRem(e.target.value)} className={inputClass} />
            </Field>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <CopyButton text={rem ? `${rem}rem` : ''} label="Copy rem" />
            <CopyButton text={px ? `${px}px` : ''} label="Copy px" />
            <span className="text-sm text-muted-foreground" aria-live="polite">
              {validBase && px && rem ? `${px}px = ${rem}rem at a ${base}px base.` : 'Type in either field — the other updates live.'}
            </span>
          </div>
        </Panel>

        <Panel title="Common values">
          <p className="text-sm text-muted-foreground">Select a row to copy its rem value.</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {COMMON.map((v) => (
              <button
                key={v}
                type="button"
                disabled={!validBase}
                onClick={() => copyRow(v)}
                aria-label={`Copy ${validBase ? fmt(v / baseNum) : ''}rem for ${v} pixels`}
                className={cn(
                  'flex flex-col items-start gap-0.5 rounded-md border bg-background px-3 py-2 text-left transition-[color,background-color,transform] hover:bg-muted motion-safe:active:scale-[0.98] disabled:opacity-40',
                )}
              >
                <span className="font-mono text-xs text-muted-foreground">{v}px</span>
                <span className="flex items-center gap-1 font-mono text-sm font-medium">
                  {validBase ? `${fmt(v / baseNum)}rem` : '—'}
                  {copiedPx === v && <Check className="size-3.5 text-brand-text" aria-hidden="true" />}
                </span>
              </button>
            ))}
          </div>
          <span className="sr-only" aria-live="polite">{copiedPx ? `Copied ${copiedPx} pixels in rem` : ''}</span>
        </Panel>
      </div>

      <div className="flex min-w-0 flex-col gap-3">
        <CodeBlock title="CSS snippet" code={css} />
        <p className="text-sm leading-relaxed text-muted-foreground">
          Rem units scale with the root font size, so layouts respect a reader&apos;s browser font settings. Most browsers default to a 16px base.
        </p>
      </div>
    </div>
  )
}
