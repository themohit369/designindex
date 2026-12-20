'use client'

import { ArrowUpDown, Check, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Field, Panel, inputClass } from '@/components/built-in/fields'
import { cn } from '@/lib/utils'

function normalizeHex(raw: string) {
  const value = raw.trim().replace(/^#/, '')
  if (/^[0-9a-f]{3}$/i.test(value)) return `#${value.split('').map((c) => c + c).join('')}`.toUpperCase()
  if (/^[0-9a-f]{6}$/i.test(value)) return `#${value}`.toUpperCase()
  return null
}

function rgb(hex: string) {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function luminance(hex: string) {
  const [r, g, b] = rgb(hex).map((v) => {
    const channel = v / 255
    return channel <= 0.03928 ? channel / 12.92 : Math.pow((channel + 0.055) / 1.055, 2.4)
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrastRatio(a: string, b: string) {
  const [lighter, darker] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (lighter + 0.05) / (darker + 0.05)
}

function hexToHsl(hex: string) {
  const [r, g, b] = rgb(hex).map((v) => v / 255)
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  if (max === min) return { h: 0, s: 0, l: l * 100 }
  const d = max - min
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  const h = max === r ? ((g - b) / d + (g < b ? 6 : 0)) * 60 : max === g ? ((b - r) / d + 2) * 60 : ((r - g) / d + 4) * 60
  return { h, s: s * 100, l: l * 100 }
}

function hslToHex(h: number, s: number, l: number) {
  const hue = ((h % 360) + 360) % 360
  const sat = Math.min(100, Math.max(0, s)) / 100
  const light = Math.min(100, Math.max(0, l)) / 100
  const c = (1 - Math.abs(2 * light - 1)) * sat
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1))
  const m = light - c / 2
  const [r, g, b] =
    hue < 60 ? [c, x, 0] : hue < 120 ? [x, c, 0] : hue < 180 ? [0, c, x] : hue < 240 ? [0, x, c] : hue < 300 ? [x, 0, c] : [c, 0, x]
  const channel = (v: number) =>
    Math.round((v + m) * 255)
      .toString(16)
      .padStart(2, '0')
  return `#${channel(r)}${channel(g)}${channel(b)}`.toUpperCase()
}

/** Nearest shade of `fg` (same hue/saturation) reaching `target` against `bg`, stepping lightness in `direction`. */
function suggestShade(fg: string, bg: string, target: number, direction: -1 | 1) {
  if (contrastRatio(fg, bg) >= target) return null
  const { h, s, l } = hexToHsl(fg)
  for (let step = 1; step <= 100; step++) {
    const nextL = l + direction * step
    if (nextL < 0 || nextL > 100) return null
    const candidate = hslToHex(h, s, nextL)
    if (contrastRatio(candidate, bg) >= target) return candidate
  }
  return null
}

function HexInput({ hex, label, onCommit }: { hex: string; label: string; onCommit: (hex: string) => void }) {
  const [draft, setDraft] = useState(hex)
  const inputRef = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (document.activeElement !== inputRef.current) setDraft(hex)
  }, [hex])
  return (
    <input
      ref={inputRef}
      aria-label={label}
      value={draft}
      spellCheck={false}
      autoComplete="off"
      onChange={(e) => {
        setDraft(e.target.value)
        const normalized = normalizeHex(e.target.value)
        if (normalized && e.target.value.replace(/^#/, '').length === 6) onCommit(normalized)
      }}
      onBlur={() => {
        const normalized = normalizeHex(draft)
        if (normalized) {
          onCommit(normalized)
          setDraft(normalized)
        } else setDraft(hex)
      }}
      className={cn(inputClass, 'min-w-0 flex-1 font-mono uppercase')}
    />
  )
}

function ColorField({
  id,
  label,
  value,
  onChange,
}: {
  id: string
  label: string
  value: string
  onChange: (hex: string) => void
}) {
  return (
    <Field label={label} htmlFor={id}>
      <div className="flex items-center gap-2">
        <input
          id={id}
          type="color"
          aria-label={`${label} picker`}
          value={value}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          className="h-10 w-12 shrink-0 cursor-pointer rounded-md border bg-background p-1 sm:h-9"
        />
        <HexInput hex={value} label={`${label} hex value`} onCommit={onChange} />
        <span className="size-9 shrink-0 rounded-md border" style={{ backgroundColor: value }} aria-hidden="true" />
      </div>
    </Field>
  )
}

const GRADES = [
  { label: 'AA normal text', requirement: '4.5:1', target: 4.5 },
  { label: 'AA large text', requirement: '3:1', target: 3 },
  { label: 'AAA normal text', requirement: '7:1', target: 7 },
  { label: 'AAA large text', requirement: '4.5:1', target: 4.5 },
]

export function ContrastChecker() {
  const [foreground, setForeground] = useState('#006BFF')
  const [background, setBackground] = useState('#FFFFFF')

  const ratio = contrastRatio(foreground, background)
  const verdict =
    ratio >= 7 ? 'Excellent contrast for all text sizes.' : ratio >= 4.5 ? 'Good for normal and large text.' : ratio >= 3 ? 'Only large text and UI components.' : 'Too low for text.'

  const suggestions = [
    { label: 'Darken text to pass AA', hex: suggestShade(foreground, background, 4.5, -1) },
    { label: 'Lighten text to pass AA', hex: suggestShade(foreground, background, 4.5, 1) },
    { label: 'Darken text to pass AAA', hex: suggestShade(foreground, background, 7, -1) },
    { label: 'Lighten text to pass AAA', hex: suggestShade(foreground, background, 7, 1) },
  ].filter((s): s is { label: string; hex: string } => s.hex !== null)

  return (
    <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
      <div className="flex h-fit flex-col gap-5 rounded-lg border bg-card p-5">
        <ColorField id="contrast-foreground" label="Text color" value={foreground} onChange={setForeground} />
        <button
          type="button"
          onClick={() => {
            setForeground(background)
            setBackground(foreground)
          }}
          className="inline-flex h-9 items-center justify-center gap-2 self-center rounded-md border bg-background px-3 text-sm font-medium transition-[background-color,transform] hover:bg-muted motion-safe:active:scale-[0.97] pointer-coarse:h-10"
        >
          <ArrowUpDown className="size-4" aria-hidden="true" />
          Swap colors
        </button>
        <ColorField id="contrast-background" label="Background color" value={background} onChange={setBackground} />

        <div className="flex flex-col gap-1 border-t pt-4" aria-live="polite">
          <span className="text-sm text-muted-foreground">Contrast ratio</span>
          <span className="text-4xl font-semibold tabular-nums">{ratio.toFixed(2)}:1</span>
          <span className="text-sm text-muted-foreground">{verdict}</span>
        </div>

        <ul className="flex flex-col gap-2">
          {GRADES.map((grade) => {
            const pass = ratio >= grade.target
            return (
              <li key={grade.label} className="flex items-center justify-between gap-3 rounded-md border px-3 py-2 text-sm">
                <span>
                  {grade.label} <span className="text-muted-foreground">({grade.requirement})</span>
                </span>
                <span
                  className={cn(
                    'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium',
                    pass ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400' : 'bg-red-500/15 text-red-700 dark:text-red-400',
                  )}
                >
                  {pass ? <Check className="size-3.5" aria-hidden="true" /> : <X className="size-3.5" aria-hidden="true" />}
                  {pass ? 'Pass' : 'Fail'}
                </span>
              </li>
            )
          })}
        </ul>

        {suggestions.length > 0 && (
          <div className="flex flex-col gap-2">
            <h3 className="text-sm font-semibold">Nearest passing shade</h3>
            <p className="text-sm text-muted-foreground">Same hue, lightness adjusted just enough. Click to apply.</p>
            {suggestions.map((suggestion) => (
              <button
                key={suggestion.label}
                type="button"
                onClick={() => setForeground(suggestion.hex)}
                className="flex items-center gap-3 rounded-md border px-3 py-2 text-left text-sm transition-[background-color,transform] hover:bg-muted motion-safe:active:scale-[0.98] pointer-coarse:py-3"
              >
                <span className="size-6 shrink-0 rounded border" style={{ backgroundColor: suggestion.hex }} aria-hidden="true" />
                <span className="flex-1">{suggestion.label}</span>
                <span className="font-mono text-xs text-muted-foreground">
                  {suggestion.hex} · {contrastRatio(suggestion.hex, background).toFixed(2)}:1
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      <Panel title="Preview">
        <div className="flex flex-col gap-4 rounded-lg border p-6" style={{ backgroundColor: background, color: foreground }}>
          <h4 className="text-3xl font-semibold leading-tight">Large heading text</h4>
          <h5 className="text-xl font-semibold">Smaller heading at 20px</h5>
          <p className="max-w-prose text-base leading-relaxed">
            Normal body text at 16px. Good contrast keeps paragraphs readable for everyone, including people with low vision and
            anyone reading in bright sunlight.
          </p>
          <p className="text-sm leading-relaxed">Small text at 14px, like captions, labels and footnotes.</p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              className="h-10 rounded-md px-4 text-sm font-medium transition-transform motion-safe:active:scale-[0.97]"
              style={{ backgroundColor: foreground, color: background }}
            >
              Primary button
            </button>
            <button
              type="button"
              className="h-10 rounded-md border px-4 text-sm font-medium transition-transform motion-safe:active:scale-[0.97]"
              style={{ borderColor: foreground, color: foreground }}
            >
              Outline button
            </button>
            <a href="#contrast-preview" onClick={(e) => e.preventDefault()} className="inline-flex h-10 items-center text-sm font-medium underline underline-offset-4">
              Text link
            </a>
          </div>
        </div>
        <p className="text-sm leading-relaxed text-muted-foreground">
          WCAG 2.1: AA needs 4.5:1 for normal text and 3:1 for large text (18pt, or 14pt bold). AAA needs 7:1 and 4.5:1.
        </p>
      </Panel>
    </div>
  )
}
