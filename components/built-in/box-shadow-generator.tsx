'use client'

import { Plus, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { CodeBlock, Field, Panel, inputClass } from '@/components/built-in/fields'
import { cn } from '@/lib/utils'

type Layer = {
  id: number
  x: number
  y: number
  blur: number
  spread: number
  opacity: number
  color: string
  inset: boolean
}

const PRESETS: { label: string; layers: Omit<Layer, 'id'>[] }[] = [
  { label: 'Subtle', layers: [{ x: 0, y: 1, blur: 3, spread: 0, opacity: 12, color: '#000000', inset: false }] },
  {
    label: 'Card',
    layers: [
      { x: 0, y: 4, blur: 12, spread: -2, opacity: 14, color: '#000000', inset: false },
      { x: 0, y: 2, blur: 4, spread: -2, opacity: 10, color: '#000000', inset: false },
    ],
  },
  { label: 'Elevated', layers: [{ x: 0, y: 20, blur: 40, spread: -12, opacity: 28, color: '#000000', inset: false }] },
  { label: 'Inset', layers: [{ x: 0, y: 2, blur: 6, spread: 0, opacity: 22, color: '#000000', inset: true }] },
]

function normalizeHex(raw: string) {
  const value = raw.trim().replace(/^#/, '')
  if (/^[0-9a-f]{3}$/i.test(value)) return `#${value.split('').map((c) => c + c).join('')}`.toUpperCase()
  if (/^[0-9a-f]{6}$/i.test(value)) return `#${value}`.toUpperCase()
  return null
}

function rgba(hex: string, opacity: number) {
  const n = parseInt(hex.slice(1), 16)
  const alpha = Math.round(opacity) / 100
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`
}

function layerCss(layer: Layer) {
  return `${layer.inset ? 'inset ' : ''}${layer.x}px ${layer.y}px ${layer.blur}px ${layer.spread}px ${rgba(layer.color, layer.opacity)}`
}

function Slider({
  id,
  label,
  value,
  min,
  max,
  unit,
  onChange,
}: {
  id: string
  label: string
  value: number
  min: number
  max: number
  unit: string
  onChange: (value: number) => void
}) {
  return (
    <Field label={label} htmlFor={id} hint={`${value}${unit}`}>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={1}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full text-foreground accent-current"
      />
    </Field>
  )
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

export function BoxShadowGenerator() {
  const nextId = useRef(3)
  const [layers, setLayers] = useState<Layer[]>([
    { id: 1, x: 0, y: 10, blur: 24, spread: -6, opacity: 22, color: '#000000', inset: false },
    { id: 2, x: 0, y: 2, blur: 6, spread: -2, opacity: 12, color: '#000000', inset: false },
  ])
  const [activeId, setActiveId] = useState(1)
  const [checkered, setCheckered] = useState(true)

  const active = layers.find((l) => l.id === activeId) ?? layers[0]
  const shadow = layers.map(layerCss).join(', ')
  const css = `box-shadow: ${shadow};`
  const tailwind = `shadow-[${shadow.replace(/ /g, '_')}]`

  function update(patch: Partial<Layer>) {
    setLayers((prev) => prev.map((l) => (l.id === active.id ? { ...l, ...patch } : l)))
  }

  function addLayer() {
    if (layers.length >= 4) return
    const layer: Layer = { id: nextId.current++, x: 0, y: 8, blur: 16, spread: 0, opacity: 18, color: '#000000', inset: false }
    setLayers((prev) => [...prev, layer])
    setActiveId(layer.id)
  }

  function removeLayer(id: number) {
    setLayers((prev) => {
      const next = prev.filter((l) => l.id !== id)
      if (id === activeId && next.length > 0) setActiveId(next[0].id)
      return next
    })
  }

  function applyPreset(preset: (typeof PRESETS)[number]) {
    const next = preset.layers.map((layer) => ({ ...layer, id: nextId.current++ }))
    setLayers(next)
    setActiveId(next[0].id)
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[400px_1fr]">
      <div className="flex h-fit flex-col gap-5 rounded-lg border bg-card p-5">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Shadow presets">
          {PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => applyPreset(preset)}
              className="h-8 rounded-md border px-3 text-sm text-muted-foreground transition-[color,background-color,transform] hover:bg-muted hover:text-foreground motion-safe:active:scale-[0.96] pointer-coarse:h-9"
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">Layers</h3>
            <span className="font-mono text-xs text-muted-foreground">{layers.length}/4</span>
          </div>
          {layers.map((layer, index) => (
            <div
              key={layer.id}
              className={cn(
                'flex items-center gap-2 rounded-md border px-3 py-2',
                layer.id === active.id && 'border-foreground/40 bg-muted/60',
              )}
            >
              <button
                type="button"
                onClick={() => setActiveId(layer.id)}
                aria-pressed={layer.id === active.id}
                className="min-w-0 flex-1 text-left"
              >
                <span className="block text-sm font-medium">Layer {index + 1}{layer.inset ? ' (inset)' : ''}</span>
                <span className="block truncate font-mono text-xs text-muted-foreground">{layerCss(layer)}</span>
              </button>
              <button
                type="button"
                onClick={() => removeLayer(layer.id)}
                disabled={layers.length <= 1}
                aria-label={`Remove layer ${index + 1}`}
                className="grid size-8 shrink-0 place-items-center rounded-md text-muted-foreground transition-[color,background-color,transform] hover:bg-muted hover:text-foreground motion-safe:active:scale-[0.94] disabled:opacity-40 pointer-coarse:size-10"
              >
                <Trash2 className="size-4" aria-hidden="true" />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={addLayer}
            disabled={layers.length >= 4}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-dashed text-sm text-muted-foreground transition-[color,background-color,transform] hover:bg-muted hover:text-foreground motion-safe:active:scale-[0.98] disabled:opacity-40"
          >
            <Plus className="size-4" aria-hidden="true" />
            Add layer
          </button>
        </div>

        <div className="grid grid-cols-2 gap-x-4 gap-y-4 border-t pt-4">
          <Slider id="shadow-x" label="Offset X" value={active.x} min={-60} max={60} unit="px" onChange={(x) => update({ x })} />
          <Slider id="shadow-y" label="Offset Y" value={active.y} min={-60} max={60} unit="px" onChange={(y) => update({ y })} />
          <Slider id="shadow-blur" label="Blur" value={active.blur} min={0} max={120} unit="px" onChange={(blur) => update({ blur })} />
          <Slider id="shadow-spread" label="Spread" value={active.spread} min={-60} max={60} unit="px" onChange={(spread) => update({ spread })} />
          <Slider id="shadow-opacity" label="Opacity" value={active.opacity} min={0} max={100} unit="%" onChange={(opacity) => update({ opacity })} />
          <Field label="Color" htmlFor="shadow-color">
            <div className="flex items-center gap-2">
              <input
                id="shadow-color"
                type="color"
                aria-label="Shadow color picker"
                value={active.color}
                onChange={(e) => update({ color: e.target.value.toUpperCase() })}
                className="h-10 w-11 shrink-0 cursor-pointer rounded-md border bg-background p-1 sm:h-9"
              />
              <HexInput hex={active.color} label="Shadow color hex value" onCommit={(color) => update({ color })} />
            </div>
          </Field>
        </div>

        <label htmlFor="shadow-inset" className="flex cursor-pointer items-center justify-between gap-3 rounded-md border px-3 py-2.5 text-sm">
          <span>
            <span className="block font-medium">Inset shadow</span>
            <span className="block text-muted-foreground">Draw the shadow inside the element.</span>
          </span>
          <input
            id="shadow-inset"
            type="checkbox"
            checked={active.inset}
            onChange={(e) => update({ inset: e.target.checked })}
            className="size-5 shrink-0 text-foreground accent-current"
          />
        </label>
      </div>

      <div className="flex min-w-0 flex-col gap-6">
        <Panel title="Preview">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm text-muted-foreground">Background</span>
            <div role="tablist" aria-label="Preview background" className="flex gap-1 rounded-md border p-1">
              {[
                { label: 'Checkered', value: true },
                { label: 'Plain', value: false },
              ].map((option) => (
                <button
                  key={option.label}
                  type="button"
                  role="tab"
                  aria-selected={checkered === option.value}
                  onClick={() => setCheckered(option.value)}
                  className={cn(
                    'h-8 rounded px-3 text-sm transition-[color,background-color,transform] motion-safe:active:scale-[0.97] pointer-coarse:h-9',
                    checkered === option.value ? 'bg-muted text-foreground' : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
          <div
            className={cn('grid min-h-72 place-items-center rounded-lg border p-10 sm:min-h-80', !checkered && 'bg-muted')}
            style={
              checkered
                ? {
                    backgroundImage: 'repeating-conic-gradient(rgb(127 127 127 / 0.14) 0% 25%, transparent 0% 50%)',
                    backgroundSize: '20px 20px',
                  }
                : undefined
            }
          >
            <div className="w-full max-w-xs rounded-xl border bg-card p-6" style={{ boxShadow: shadow }}>
              <p className="text-sm font-semibold">Preview card</p>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                Adjust the layers on the left and watch the shadow update here.
              </p>
              <span className="mt-4 inline-flex h-9 items-center rounded-md bg-foreground px-3 text-sm font-medium text-background">
                Button
              </span>
            </div>
          </div>
        </Panel>
        <CodeBlock title="CSS" code={css} />
        <CodeBlock title="Tailwind class" code={tailwind} />
      </div>
    </div>
  )
}
