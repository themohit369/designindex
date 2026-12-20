'use client'

import { Check, Lock, Unlock } from 'lucide-react'
import { useMemo, useState } from 'react'
import { CodeBlock, CopyButton, Field, Panel, inputClass } from '@/components/built-in/fields'
import { cn } from '@/lib/utils'

const PRESETS: [number, number][] = [[16, 9], [4, 3], [1, 1], [3, 2], [21, 9], [9, 16]]
const TABLE_WIDTHS = [320, 480, 640, 800, 1024, 1280, 1600, 1920]

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b)
}

function fmt(n: number) {
  return String(Math.round(n * 100) / 100)
}

export function AspectRatioCalculator() {
  const [width, setWidth] = useState('1920')
  const [height, setHeight] = useState('1080')
  const [locked, setLocked] = useState(true)
  const [ratioW, setRatioW] = useState(16)
  const [ratioH, setRatioH] = useState(9)
  const [copiedSize, setCopiedSize] = useState<string | null>(null)

  const w = parseFloat(width)
  const h = parseFloat(height)
  const valid = Number.isFinite(w) && Number.isFinite(h) && w > 0 && h > 0

  const simplified = useMemo(() => {
    if (!valid) return null
    if (Number.isInteger(w) && Number.isInteger(h)) {
      const d = gcd(w, h)
      return { rw: w / d, rh: h / d }
    }
    return { rw: Math.round((w / h) * 100) / 100, rh: 1 }
  }, [valid, w, h])

  // The ratio used for scaling / table: locked ratio when locked, else current size.
  const activeRatio = locked ? { rw: ratioW, rh: ratioH } : simplified

  function applyPreset(rw: number, rh: number) {
    setRatioW(rw)
    setRatioH(rh)
    setLocked(true)
    const baseW = Number.isFinite(w) && w > 0 ? w : 1920
    setWidth(fmt(baseW))
    setHeight(fmt((baseW * rh) / rw))
  }

  function onWidth(value: string) {
    setWidth(value)
    const n = parseFloat(value)
    if (locked && Number.isFinite(n) && ratioW > 0) setHeight(fmt((n * ratioH) / ratioW))
  }

  function onHeight(value: string) {
    setHeight(value)
    const n = parseFloat(value)
    if (locked && Number.isFinite(n) && ratioH > 0) setWidth(fmt((n * ratioW) / ratioH))
  }

  function toggleLock() {
    if (!locked && simplified) {
      setRatioW(simplified.rw)
      setRatioH(simplified.rh)
    }
    setLocked((v) => !v)
  }

  async function copySize(size: string) {
    await navigator.clipboard.writeText(size)
    setCopiedSize(size)
    setTimeout(() => setCopiedSize(null), 1500)
  }

  const ratioText = simplified ? `${simplified.rw}:${simplified.rh}` : '—'
  const css = valid && simplified
    ? `aspect-ratio: ${simplified.rw} / ${simplified.rh};\nwidth: ${fmt(w)}px;\nheight: ${fmt(h)}px;`
    : '/* Enter a width and height to generate CSS. */'

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="flex flex-col gap-6">
        <Panel title="Dimensions">
          <div className="flex flex-wrap gap-1 rounded-md border p-1" role="group" aria-label="Ratio presets">
            {PRESETS.map(([rw, rh]) => {
              const active = locked && ratioW === rw && ratioH === rh
              return (
                <button
                  key={`${rw}:${rh}`}
                  type="button"
                  aria-pressed={active}
                  onClick={() => applyPreset(rw, rh)}
                  className={cn(
                    'h-8 flex-1 rounded px-2 font-mono text-sm transition-[color,background-color,transform] motion-safe:active:scale-[0.97] pointer-coarse:h-9',
                    active ? 'bg-muted text-foreground' : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {rw}:{rh}
                </button>
              )
            })}
          </div>

          <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-3">
            <Field label="Width (px)" htmlFor="ar-width">
              <input id="ar-width" type="number" min="0" step="any" inputMode="decimal" value={width} onChange={(e) => onWidth(e.target.value)} className={inputClass} />
            </Field>
            <button
              type="button"
              onClick={toggleLock}
              aria-pressed={locked}
              aria-label={locked ? `Ratio locked at ${ratioW}:${ratioH}. Unlock ratio` : 'Lock current ratio while scaling'}
              title={locked ? 'Ratio locked' : 'Ratio unlocked'}
              className={cn(
                'mb-0.5 grid size-9 place-items-center rounded-md border transition-[color,background-color,transform] hover:bg-muted motion-safe:active:scale-[0.97] pointer-coarse:size-10',
                locked ? 'bg-muted text-foreground' : 'text-muted-foreground',
              )}
            >
              {locked ? <Lock className="size-4" aria-hidden="true" /> : <Unlock className="size-4" aria-hidden="true" />}
            </button>
            <Field label="Height (px)" htmlFor="ar-height">
              <input id="ar-height" type="number" min="0" step="any" inputMode="decimal" value={height} onChange={(e) => onHeight(e.target.value)} className={inputClass} />
            </Field>
          </div>

          <p className="text-sm text-muted-foreground" aria-live="polite">
            {valid ? (
              <>Simplified ratio <span className="font-mono font-medium text-foreground">{ratioText}</span>
              {locked ? <> — locked, so editing one side scales the other.</> : <> — unlocked, edit both sides freely.</>}</>
            ) : 'Enter a width and height greater than 0.'}
          </p>

          {valid && simplified && (
            <div className="flex justify-center rounded-md border bg-muted/40 p-4">
              <div
                aria-hidden="true"
                className="grid min-h-10 place-items-center rounded border bg-background px-2 font-mono text-xs text-muted-foreground"
                style={{
                  aspectRatio: `${simplified.rw} / ${simplified.rh}`,
                  width: `min(20rem, 100%, calc(10rem * ${simplified.rw} / ${simplified.rh}))`,
                }}
              >
                {fmt(w)} × {fmt(h)}
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <CopyButton text={valid ? `${fmt(w)}x${fmt(h)}` : ''} label="Copy size" />
            <CopyButton text={simplified ? ratioText : ''} label="Copy ratio" />
          </div>
        </Panel>
      </div>

      <div className="flex min-w-0 flex-col gap-6">
        <Panel title={activeRatio ? `Common sizes at ${activeRatio.rw}:${activeRatio.rh}` : 'Common sizes'}>
          {activeRatio ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th scope="col" className="py-2 pr-3 font-medium">Width</th>
                    <th scope="col" className="py-2 pr-3 font-medium">Height</th>
                    <th scope="col" className="py-2 font-medium"><span className="sr-only">Copy</span></th>
                  </tr>
                </thead>
                <tbody>
                  {TABLE_WIDTHS.map((tw) => {
                    const th = Math.round((tw * activeRatio.rh) / activeRatio.rw)
                    const size = `${tw}x${th}`
                    return (
                      <tr key={tw} className="border-b last:border-0">
                        <td className="py-2 pr-3 font-mono">{tw}</td>
                        <td className="py-2 pr-3 font-mono">{th}</td>
                        <td className="py-1 text-right">
                          <button
                            type="button"
                            onClick={() => copySize(size)}
                            aria-label={`Copy size ${tw} by ${th}`}
                            className="inline-flex h-7 items-center gap-1 rounded-md border bg-background px-2 font-mono text-xs transition-[color,background-color,transform] hover:bg-muted motion-safe:active:scale-[0.97] pointer-coarse:h-9"
                          >
                            {size}
                            {copiedSize === size && <Check className="size-3.5 text-brand-text" aria-hidden="true" />}
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Enter valid dimensions to see matching sizes.</p>
          )}
        </Panel>
        <CodeBlock title="CSS" code={css} />
      </div>
    </div>
  )
}
