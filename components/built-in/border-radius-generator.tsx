'use client'

import { Dices, Link, RotateCcw, Unlink } from 'lucide-react'
import { useState } from 'react'
import { CodeBlock, Field, Panel } from '@/components/built-in/fields'
import { cn } from '@/lib/utils'

type Mode = 'corners' | 'blob'

const CORNER_LABELS = ['Top left', 'Top right', 'Bottom right', 'Bottom left']
const BLOB_LABELS = [
  'Top left horizontal',
  'Top right horizontal',
  'Bottom right horizontal',
  'Bottom left horizontal',
  'Top left vertical',
  'Top right vertical',
  'Bottom right vertical',
  'Bottom left vertical',
]

function shorthand(values: number[], unit: string) {
  const [tl, tr, br, bl] = values
  if (tl === tr && tr === br && br === bl) return `${tl}${unit}`
  if (tl === br && tr === bl) return `${tl}${unit} ${tr}${unit}`
  if (tr === bl) return `${tl}${unit} ${tr}${unit} ${br}${unit}`
  return values.map((v) => `${v}${unit}`).join(' ')
}

function Slider({
  id,
  label,
  value,
  max,
  unit,
  onChange,
}: {
  id: string
  label: string
  value: number
  max: number
  unit: string
  onChange: (value: number) => void
}) {
  return (
    <Field label={label} htmlFor={id} hint={`${value}${unit}`}>
      <input
        id={id}
        type="range"
        min={0}
        max={max}
        step={1}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full text-foreground accent-current"
      />
    </Field>
  )
}

export function BorderRadiusGenerator() {
  const [mode, setMode] = useState<Mode>('corners')
  const [corners, setCorners] = useState([24, 24, 24, 24])
  const [linked, setLinked] = useState(true)
  const [blob, setBlob] = useState([30, 70, 70, 30, 30, 30, 70, 70])

  const radius =
    mode === 'corners'
      ? shorthand(corners, 'px')
      : `${blob.slice(0, 4).map((v) => `${v}%`).join(' ')} / ${blob.slice(4).map((v) => `${v}%`).join(' ')}`
  const css = `border-radius: ${radius};`
  const tailwind = mode === 'corners' ? `rounded-[${radius.replace(/ /g, '_')}]` : null

  function updateCorner(index: number, value: number) {
    setCorners((prev) => (linked ? prev.map(() => value) : prev.map((v, i) => (i === index ? value : v))))
  }

  function randomBlob() {
    const pair = () => {
      const first = 20 + Math.floor(Math.random() * 61)
      return [first, 100 - first]
    }
    const [tlH, trH] = pair()
    const [blH, brH] = pair()
    const [tlV, blV] = pair()
    const [trV, brV] = pair()
    setBlob([tlH, trH, brH, blH, tlV, trV, brV, blV])
  }

  function reset() {
    if (mode === 'corners') {
      setCorners([24, 24, 24, 24])
      setLinked(true)
    } else {
      setBlob([30, 70, 70, 30, 30, 30, 70, 70])
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[400px_1fr]">
      <div className="flex h-fit flex-col gap-5 rounded-lg border bg-card p-5">
        <div role="tablist" aria-label="Radius mode" className="flex gap-1 rounded-md border p-1">
          {(
            [
              { value: 'corners', label: 'Corners' },
              { value: 'blob', label: 'Blob' },
            ] as { value: Mode; label: string }[]
          ).map((option) => (
            <button
              key={option.value}
              type="button"
              role="tab"
              aria-selected={mode === option.value}
              onClick={() => setMode(option.value)}
              className={cn(
                'h-8 flex-1 rounded px-3 text-sm transition-[color,background-color,transform] motion-safe:active:scale-[0.97] pointer-coarse:h-9',
                mode === option.value ? 'bg-muted text-foreground' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {option.label}
            </button>
          ))}
        </div>

        {mode === 'corners' ? (
          <>
            <button
              type="button"
              onClick={() => setLinked((prev) => !prev)}
              aria-pressed={linked}
              className={cn(
                'inline-flex h-9 items-center justify-center gap-2 rounded-md border px-3 text-sm font-medium transition-[background-color,transform] hover:bg-muted motion-safe:active:scale-[0.97] pointer-coarse:h-10',
                linked && 'bg-muted',
              )}
            >
              {linked ? <Link className="size-4" aria-hidden="true" /> : <Unlink className="size-4" aria-hidden="true" />}
              {linked ? 'All corners linked' : 'Corners independent'}
            </button>
            <div className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2">
              {CORNER_LABELS.map((label, index) => (
                <Slider
                  key={label}
                  id={`radius-corner-${index}`}
                  label={label}
                  value={corners[index]}
                  max={160}
                  unit="px"
                  onChange={(value) => updateCorner(index, value)}
                />
              ))}
            </div>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Radius presets">
              {[0, 4, 8, 12, 16, 24, 40, 999].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setLinked(true)
                    setCorners([preset, preset, preset, preset])
                  }}
                  aria-pressed={corners.every((v) => v === preset)}
                  className={cn(
                    'h-8 rounded-md border px-2.5 font-mono text-xs transition-[color,background-color,transform] motion-safe:active:scale-[0.95] pointer-coarse:h-9',
                    corners.every((v) => v === preset)
                      ? 'bg-muted text-foreground'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                  )}
                >
                  {preset === 999 ? 'Full' : `${preset}px`}
                </button>
              ))}
            </div>
          </>
        ) : (
          <>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Eight percentage radii, four horizontal and four vertical, make an organic blob shape.
            </p>
            <div className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2">
              {BLOB_LABELS.map((label, index) => (
                <Slider
                  key={label}
                  id={`radius-blob-${index}`}
                  label={label}
                  value={blob[index]}
                  max={100}
                  unit="%"
                  onChange={(value) => setBlob((prev) => prev.map((v, i) => (i === index ? value : v)))}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={randomBlob}
              className="inline-flex h-9 items-center justify-center gap-2 rounded-md bg-foreground px-3 text-sm font-medium text-background transition-transform motion-safe:active:scale-[0.97] pointer-coarse:h-10"
            >
              <Dices className="size-4" aria-hidden="true" />
              Random blob
            </button>
          </>
        )}

        <button
          type="button"
          onClick={reset}
          className="inline-flex h-9 items-center justify-center gap-2 rounded-md border bg-background px-3 text-sm font-medium transition-[background-color,transform] hover:bg-muted motion-safe:active:scale-[0.97] pointer-coarse:h-10"
        >
          <RotateCcw className="size-4" aria-hidden="true" />
          Reset
        </button>
      </div>

      <div className="flex min-w-0 flex-col gap-6">
        <Panel title="Preview">
          <div className="grid min-h-72 place-items-center rounded-lg border bg-muted/50 p-8 sm:min-h-80">
            <div
              role="img"
              aria-label={`Shape preview with border-radius ${radius}`}
              className="grid h-52 w-full max-w-sm place-items-center bg-foreground p-6 text-center text-background transition-[border-radius] duration-150"
              style={{ borderRadius: radius }}
            >
              <span className="font-mono text-sm">{radius}</span>
            </div>
          </div>
        </Panel>
        <CodeBlock title="CSS" code={css} />
        {tailwind && <CodeBlock title="Tailwind class" code={tailwind} />}
      </div>
    </div>
  )
}
