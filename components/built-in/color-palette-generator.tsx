'use client'

import { Check, Dices, Lock, LockOpen } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { CodeBlock, Panel, inputClass } from '@/components/built-in/fields'
import { cn } from '@/lib/utils'

type Harmony = 'random' | 'analogous' | 'complementary' | 'triadic' | 'monochrome'
type Swatch = { hex: string; locked: boolean }

const HARMONIES: { value: Harmony; label: string }[] = [
  { value: 'random', label: 'Random' },
  { value: 'analogous', label: 'Analogous' },
  { value: 'complementary', label: 'Complementary' },
  { value: 'triadic', label: 'Triadic' },
  { value: 'monochrome', label: 'Monochrome' },
]

const INITIAL: Swatch[] = ['#0F172A', '#006BFF', '#38BDF8', '#A5F3FC', '#F59E0B'].map((hex) => ({ hex, locked: false }))

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

function hslToHex(h: number, s: number, l: number) {
  const hue = ((h % 360) + 360) % 360
  const sat = clamp(s, 0, 100) / 100
  const light = clamp(l, 0, 100) / 100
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

function hexToHsl(hex: string) {
  const n = parseInt(hex.slice(1), 16)
  const r = ((n >> 16) & 255) / 255
  const g = ((n >> 8) & 255) / 255
  const b = (n & 255) / 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  if (max === min) return { h: 0, s: 0, l: l * 100 }
  const d = max - min
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  const h = max === r ? ((g - b) / d + (g < b ? 6 : 0)) * 60 : max === g ? ((b - r) / d + 2) * 60 : ((r - g) / d + 4) * 60
  return { h, s: s * 100, l: l * 100 }
}

function isLight(hex: string) {
  const n = parseInt(hex.slice(1), 16)
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255]
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.6
}

function normalizeHex(raw: string) {
  const value = raw.trim().replace(/^#/, '')
  if (/^[0-9a-f]{3}$/i.test(value)) return `#${value.split('').map((c) => c + c).join('')}`.toUpperCase()
  if (/^[0-9a-f]{6}$/i.test(value)) return `#${value}`.toUpperCase()
  return null
}

function randomBetween(min: number, max: number) {
  return min + Math.random() * (max - min)
}

function generatePalette(harmony: Harmony, baseHue: number): string[] {
  const jitter = (amount: number) => randomBetween(-amount, amount)
  switch (harmony) {
    case 'analogous':
      return [-44, -22, 0, 22, 44].map((offset, i) =>
        hslToHex(baseHue + offset + jitter(6), randomBetween(55, 85), [38, 52, 62, 52, 42][i] + jitter(6)),
      )
    case 'complementary':
      return [0, 180, 24, 204, -24].map((offset, i) =>
        hslToHex(baseHue + offset + jitter(8), randomBetween(55, 88), [52, 52, 66, 38, 72][i] + jitter(6)),
      )
    case 'triadic':
      return [0, 120, 240, 0, 120].map((offset, i) =>
        hslToHex(baseHue + offset + jitter(8), randomBetween(55, 85), [52, 52, 52, 72, 34][i] + jitter(5)),
      )
    case 'monochrome': {
      const sat = randomBetween(45, 80)
      return [22, 38, 54, 70, 86].map((l) => hslToHex(baseHue + jitter(4), sat + jitter(8), l))
    }
    default:
      return Array.from({ length: 5 }, () => hslToHex(randomBetween(0, 360), randomBetween(50, 88), randomBetween(38, 68)))
  }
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
        } else {
          setDraft(hex)
        }
      }}
      className={cn(inputClass, 'min-w-0 flex-1 px-2 font-mono uppercase')}
    />
  )
}

export function ColorPaletteGenerator() {
  const [colors, setColors] = useState<Swatch[]>(INITIAL)
  const [harmony, setHarmony] = useState<Harmony>('analogous')
  const [selected, setSelected] = useState(1)
  const [copied, setCopied] = useState<string | null>(null)
  const [focusedWithin, setFocusedWithin] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  function generate() {
    setColors((prev) => {
      const locked = prev.find((c) => c.locked)
      const baseHue = locked ? hexToHsl(locked.hex).h : randomBetween(0, 360)
      const next = generatePalette(harmony, baseHue)
      return prev.map((color, i) => (color.locked ? color : { ...color, hex: next[i] }))
    })
  }

  // Spacebar generates, but only while focus is inside this tool and the user
  // is not typing or activating a button (space keeps its native job there).
  useEffect(() => {
    if (!focusedWithin) return
    function onKeyDown(e: KeyboardEvent) {
      if (e.code !== 'Space' || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return
      const target = e.target as HTMLElement | null
      if (!target || !rootRef.current?.contains(target)) return
      if (target.closest('input, textarea, select, button, a, [contenteditable="true"]')) return
      e.preventDefault()
      generate()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
    // generate reads current harmony/colors via setState updater + harmony closure
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusedWithin, harmony])

  async function copy(hex: string) {
    await navigator.clipboard.writeText(hex)
    setCopied(hex)
    if (copyTimer.current) clearTimeout(copyTimer.current)
    copyTimer.current = setTimeout(() => setCopied(null), 1500)
  }

  function update(index: number, patch: Partial<Swatch>) {
    setColors((prev) => prev.map((c, i) => (i === index ? { ...c, ...patch } : c)))
  }

  const selectedHex = colors[selected]?.hex ?? colors[0].hex
  const { h, s } = hexToHsl(selectedHex)
  const scale = [12, 24, 36, 48, 60, 72, 84, 92].map((l) => hslToHex(h, s, l))
  const cssVars = `:root {\n${colors.map((c, i) => `  --color-${i + 1}: ${c.hex};`).join('\n')}\n}`

  return (
    <div
      ref={rootRef}
      tabIndex={0}
      aria-label="Color palette generator. Press space to generate a new palette."
      onFocus={() => setFocusedWithin(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocusedWithin(false)
      }}
      className="flex flex-col gap-6 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-brand"
    >
      <div className="flex flex-col gap-4 rounded-lg border bg-card p-5">
        <div className="flex flex-wrap items-center gap-3">
          <div role="tablist" aria-label="Harmony mode" className="flex flex-wrap gap-1 rounded-md border p-1">
            {HARMONIES.map((mode) => (
              <button
                key={mode.value}
                type="button"
                role="tab"
                aria-selected={harmony === mode.value}
                onClick={() => setHarmony(mode.value)}
                className={cn(
                  'h-8 rounded px-3 text-sm transition-[color,background-color,transform] motion-safe:active:scale-[0.97] pointer-coarse:h-9',
                  harmony === mode.value ? 'bg-muted text-foreground' : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {mode.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={generate}
            className="inline-flex h-9 items-center gap-2 rounded-md bg-foreground px-4 text-sm font-medium text-background transition-transform motion-safe:active:scale-[0.97] pointer-coarse:h-10"
          >
            <Dices className="size-4" aria-hidden="true" />
            Generate
          </button>
          <p className="text-sm text-muted-foreground">
            Press <kbd className="rounded border bg-muted px-1.5 py-0.5 font-mono text-xs">Space</kbd> to generate. Lock a color to keep it.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {colors.map((color, index) => {
            const light = isLight(color.hex)
            return (
              <div key={index} className="flex min-w-0 flex-col gap-2">
                <div
                  className={cn(
                    'relative h-32 overflow-hidden rounded-lg border sm:h-48',
                    selected === index && 'ring-2 ring-brand ring-offset-2 ring-offset-card',
                  )}
                  style={{ backgroundColor: color.hex }}
                >
                  <button
                    type="button"
                    aria-label={`Select color ${index + 1}, ${color.hex}`}
                    aria-pressed={selected === index}
                    onClick={() => setSelected(index)}
                    className="absolute inset-0 size-full cursor-pointer transition-transform motion-safe:active:scale-[0.99]"
                  />
                  <button
                    type="button"
                    aria-label={color.locked ? `Unlock color ${index + 1}` : `Lock color ${index + 1}`}
                    aria-pressed={color.locked}
                    onClick={(e) => {
                      e.stopPropagation()
                      update(index, { locked: !color.locked })
                    }}
                    className={cn(
                      'absolute right-2 top-2 z-10 grid size-8 place-items-center rounded-md transition-[background-color,transform] motion-safe:active:scale-[0.94] pointer-coarse:size-10',
                      light ? 'text-neutral-900 hover:bg-black/10' : 'text-white hover:bg-white/15',
                      color.locked && (light ? 'bg-black/10' : 'bg-white/20'),
                    )}
                  >
                    {color.locked ? <Lock className="size-4" aria-hidden="true" /> : <LockOpen className="size-4" aria-hidden="true" />}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => copy(color.hex)}
                  aria-label={`Copy ${color.hex}`}
                  className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md font-mono text-sm font-medium transition-[background-color,transform] hover:bg-muted motion-safe:active:scale-[0.97] pointer-coarse:h-10"
                >
                  {copied === color.hex && <Check className="size-3.5 text-brand-text" aria-hidden="true" />}
                  <span aria-live="polite">{copied === color.hex ? 'Copied' : color.hex}</span>
                </button>

                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    aria-label={`Pick color ${index + 1}`}
                    value={color.hex}
                    onChange={(e) => update(index, { hex: e.target.value.toUpperCase() })}
                    className="h-9 w-10 shrink-0 cursor-pointer rounded-md border bg-background p-1 pointer-coarse:h-10"
                  />
                  <HexInput
                    hex={color.hex}
                    label={`Hex value for color ${index + 1}`}
                    onCommit={(hex) => update(index, { hex })}
                  />
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title={`Shades and tints of ${selectedHex}`}>
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
            {scale.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => copy(hex)}
                aria-label={`Copy ${hex}`}
                title={hex}
                className="flex flex-col gap-1.5 text-left transition-transform motion-safe:active:scale-[0.97]"
              >
                <span className="h-12 w-full rounded-md border" style={{ backgroundColor: hex }} aria-hidden="true" />
                <span className="font-mono text-[11px] leading-none text-muted-foreground">
                  {copied === hex ? 'Copied' : hex}
                </span>
              </button>
            ))}
          </div>
          <p className="text-sm text-muted-foreground">Click a swatch above to select it, then click any shade or tint to copy its hex.</p>
        </Panel>

        <CodeBlock title="CSS variables" code={cssVars} />
      </div>
    </div>
  )
}
