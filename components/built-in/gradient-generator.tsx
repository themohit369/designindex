'use client'

import { ArrowLeftRight, Dices, Plus, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { CodeBlock, Field, Panel, inputClass } from '@/components/built-in/fields'
import { cn } from '@/lib/utils'

type GradientType = 'linear' | 'radial'
type Stop = { id: number; color: string; position: number }

const ANGLE_PRESETS = [0, 45, 90, 135, 180, 225, 270, 315]

function normalizeHex(raw: string) {
  const value = raw.trim().replace(/^#/, '')
  if (/^[0-9a-f]{3}$/i.test(value)) return `#${value.split('').map((c) => c + c).join('')}`.toUpperCase()
  if (/^[0-9a-f]{6}$/i.test(value)) return `#${value}`.toUpperCase()
  return null
}

function randomColor() {
  const channel = () => Math.floor(40 + Math.random() * 200)
  return `#${[channel(), channel(), channel()].map((v) => v.toString(16).padStart(2, '0')).join('')}`.toUpperCase()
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

export function GradientGenerator() {
  const nextId = useRef(3)
  const [type, setType] = useState<GradientType>('linear')
  const [angle, setAngle] = useState(90)
  const [stops, setStops] = useState<Stop[]>([
    { id: 1, color: '#006BFF', position: 0 },
    { id: 2, color: '#7C3AED', position: 55 },
    { id: 3, color: '#EC4899', position: 100 },
  ])

  const sorted = [...stops].sort((a, b) => a.position - b.position)
  const stopList = sorted.map((s) => `${s.color} ${s.position}%`).join(', ')
  const gradient = type === 'linear' ? `linear-gradient(${angle}deg, ${stopList})` : `radial-gradient(circle, ${stopList})`
  const css = `background: ${gradient};`
  const tailwind = `bg-[${gradient.replace(/ /g, '_')}]`

  function updateStop(id: number, patch: Partial<Stop>) {
    setStops((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)))
  }

  function addStop() {
    if (stops.length >= 4) return
    const positions = sorted.map((s) => s.position)
    let position = 50
    let widest = -1
    for (let i = 0; i < positions.length - 1; i++) {
      const gap = positions[i + 1] - positions[i]
      if (gap > widest) {
        widest = gap
        position = Math.round((positions[i] + positions[i + 1]) / 2)
      }
    }
    setStops((prev) => [...prev, { id: nextId.current++, color: randomColor(), position }])
  }

  function randomize() {
    const count = 2 + Math.floor(Math.random() * 3)
    setStops(
      Array.from({ length: count }, (_, i) => ({
        id: nextId.current++,
        color: randomColor(),
        position: count === 1 ? 0 : Math.round((i / (count - 1)) * 100),
      })),
    )
    if (type === 'linear') setAngle(Math.floor(Math.random() * 36) * 10)
  }

  function reverse() {
    setStops((prev) => prev.map((s) => ({ ...s, position: 100 - s.position })))
    if (type === 'linear') setAngle((prev) => (prev + 180) % 360)
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[400px_1fr]">
      <div className="flex h-fit flex-col gap-5 rounded-lg border bg-card p-5">
        <div role="tablist" aria-label="Gradient type" className="flex gap-1 rounded-md border p-1">
          {(['linear', 'radial'] as GradientType[]).map((value) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={type === value}
              onClick={() => setType(value)}
              className={cn(
                'h-8 flex-1 rounded px-3 text-sm capitalize transition-[color,background-color,transform] motion-safe:active:scale-[0.97] pointer-coarse:h-9',
                type === value ? 'bg-muted text-foreground' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {value}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">Color stops</h3>
            <span className="font-mono text-xs text-muted-foreground">{stops.length}/4</span>
          </div>
          {stops.map((stop, index) => (
            <div key={stop.id} className="flex flex-col gap-3 rounded-md border p-3">
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  aria-label={`Pick stop ${index + 1} color`}
                  value={stop.color}
                  onChange={(e) => updateStop(stop.id, { color: e.target.value.toUpperCase() })}
                  className="h-9 w-11 shrink-0 cursor-pointer rounded-md border bg-background p-1 pointer-coarse:h-10"
                />
                <HexInput
                  hex={stop.color}
                  label={`Stop ${index + 1} hex value`}
                  onCommit={(color) => updateStop(stop.id, { color })}
                />
                <button
                  type="button"
                  onClick={() => setStops((prev) => prev.filter((s) => s.id !== stop.id))}
                  disabled={stops.length <= 2}
                  aria-label={`Remove stop ${index + 1}`}
                  className="grid size-9 shrink-0 place-items-center rounded-md text-muted-foreground transition-[color,background-color,transform] hover:bg-muted hover:text-foreground motion-safe:active:scale-[0.94] disabled:opacity-40 pointer-coarse:size-10"
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                </button>
              </div>
              <Field label="Position" htmlFor={`gradient-stop-${stop.id}`} hint={`${stop.position}%`}>
                <input
                  id={`gradient-stop-${stop.id}`}
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={stop.position}
                  onChange={(e) => updateStop(stop.id, { position: Number(e.target.value) })}
                  className="w-full text-foreground accent-current"
                />
              </Field>
            </div>
          ))}
          <button
            type="button"
            onClick={addStop}
            disabled={stops.length >= 4}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-dashed text-sm text-muted-foreground transition-[color,background-color,transform] hover:bg-muted hover:text-foreground motion-safe:active:scale-[0.98] disabled:opacity-40"
          >
            <Plus className="size-4" aria-hidden="true" />
            Add stop
          </button>
        </div>

        {type === 'linear' && (
          <div className="flex flex-col gap-3">
            <Field label="Angle" htmlFor="gradient-angle" hint={`${angle}deg`}>
              <input
                id="gradient-angle"
                type="range"
                min={0}
                max={360}
                step={1}
                value={angle}
                onChange={(e) => setAngle(Number(e.target.value))}
                className="w-full text-foreground accent-current"
              />
            </Field>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Angle presets">
              {ANGLE_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setAngle(preset)}
                  aria-pressed={angle === preset}
                  className={cn(
                    'h-8 rounded-md border px-2.5 font-mono text-xs transition-[color,background-color,transform] motion-safe:active:scale-[0.95] pointer-coarse:h-9',
                    angle === preset ? 'bg-muted text-foreground' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                  )}
                >
                  {preset}deg
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="flex gap-2">
          <button
            type="button"
            onClick={randomize}
            className="inline-flex h-9 flex-1 items-center justify-center gap-2 rounded-md bg-foreground px-3 text-sm font-medium text-background transition-transform motion-safe:active:scale-[0.97] pointer-coarse:h-10"
          >
            <Dices className="size-4" aria-hidden="true" />
            Random
          </button>
          <button
            type="button"
            onClick={reverse}
            className="inline-flex h-9 flex-1 items-center justify-center gap-2 rounded-md border bg-background px-3 text-sm font-medium transition-[background-color,transform] hover:bg-muted motion-safe:active:scale-[0.97] pointer-coarse:h-10"
          >
            <ArrowLeftRight className="size-4" aria-hidden="true" />
            Reverse
          </button>
        </div>
      </div>

      <div className="flex min-w-0 flex-col gap-6">
        <Panel title="Preview">
          <div
            role="img"
            aria-label={`Gradient preview: ${gradient}`}
            className="h-64 w-full rounded-lg border sm:h-80"
            style={{ background: gradient }}
          />
          <div className="flex h-10 w-full overflow-hidden rounded-md border" aria-hidden="true">
            {sorted.map((stop) => (
              <span key={stop.id} className="h-full flex-1" style={{ backgroundColor: stop.color }} />
            ))}
          </div>
        </Panel>
        <CodeBlock title="CSS" code={css} />
        <CodeBlock title="Tailwind class" code={tailwind} />
      </div>
    </div>
  )
}
