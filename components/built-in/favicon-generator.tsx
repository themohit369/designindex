'use client'

import { Download } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { CodeBlock, Field, Panel, inputClass } from '@/components/built-in/fields'
import { cn } from '@/lib/utils'

type Shape = 'text' | 'circle' | 'square' | 'rounded' | 'diamond'
const SHAPES: { value: Shape; label: string }[] = [
  { value: 'text', label: 'Text' },
  { value: 'circle', label: 'Circle' },
  { value: 'square', label: 'Square' },
  { value: 'rounded', label: 'Rounded' },
  { value: 'diamond', label: 'Diamond' },
]
const SIZES = [16, 32, 48, 180, 512]

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.arcTo(x + w, y, x + w, y + h, radius)
  ctx.arcTo(x + w, y + h, x, y + h, radius)
  ctx.arcTo(x, y + h, x, y, radius)
  ctx.arcTo(x, y, x + w, y, radius)
  ctx.closePath()
}

type Options = { shape: Shape; text: string; bg: string; fg: string; weight: number; radius: number }

function validColor(value: string, fallback: string) {
  return /^#[0-9a-fA-F]{6}$/.test(value) ? value : fallback
}

function draw(ctx: CanvasRenderingContext2D, size: number, raw: Options) {
  const o = { ...raw, bg: validColor(raw.bg, '#171717'), fg: validColor(raw.fg, '#ffffff') }
  ctx.clearRect(0, 0, size, size)
  const r = (o.radius / 100) * size
  // Background tile (transparent corners when radius > 0)
  ctx.fillStyle = o.bg
  if (o.shape === 'circle') {
    ctx.beginPath()
    ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2)
    ctx.fill()
  } else if (o.shape === 'diamond') {
    ctx.beginPath()
    ctx.moveTo(size / 2, 0)
    ctx.lineTo(size, size / 2)
    ctx.lineTo(size / 2, size)
    ctx.lineTo(0, size / 2)
    ctx.closePath()
    ctx.fill()
  } else {
    roundRect(ctx, 0, 0, size, size, o.shape === 'square' ? 0 : r)
    ctx.fill()
  }

  ctx.fillStyle = o.fg
  if (o.shape === 'text') {
    const label = (o.text.trim() || 'D').slice(0, 2)
    const fontSize = size * (label.length > 1 ? 0.46 : 0.62)
    ctx.font = `${o.weight} ${fontSize}px system-ui, -apple-system, "Segoe UI", sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(label, size / 2, size / 2 + size * 0.02)
  } else {
    // Inner mark in the foreground colour, inset so the shape reads at 16px.
    const inset = size * 0.28
    const inner = size - inset * 2
    if (o.shape === 'circle' || o.shape === 'rounded') {
      ctx.beginPath()
      ctx.arc(size / 2, size / 2, inner / 2, 0, Math.PI * 2)
      ctx.fill()
    } else if (o.shape === 'diamond') {
      ctx.beginPath()
      ctx.moveTo(size / 2, inset)
      ctx.lineTo(size - inset, size / 2)
      ctx.lineTo(size / 2, size - inset)
      ctx.lineTo(inset, size / 2)
      ctx.closePath()
      ctx.fill()
    } else {
      ctx.fillRect(inset, inset, inner, inner)
    }
  }
}

function renderPng(size: number, o: Options): Promise<Blob | null> {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) return Promise.resolve(null)
  draw(ctx, size, o)
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
}

export function FaviconGenerator() {
  const [shape, setShape] = useState<Shape>('text')
  const [text, setText] = useState('D')
  const [bg, setBg] = useState('#171717')
  const [fg, setFg] = useState('#ffffff')
  const [weight, setWeight] = useState(700)
  const [radius, setRadius] = useState(22)
  const previewRefs = useRef<Map<number, HTMLCanvasElement>>(new Map())

  const options: Options = { shape, text, bg, fg, weight, radius }

  const paint = useCallback(() => {
    for (const [size, canvas] of previewRefs.current) {
      const ctx = canvas.getContext('2d')
      if (ctx) draw(ctx, size, options)
    }
    // options is rebuilt each render; its fields are the real dependencies
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shape, text, bg, fg, weight, radius])

  useEffect(() => { paint() }, [paint])

  async function download(size: number) {
    const blob = await renderPng(size, options)
    if (!blob) return
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = size === 180 ? 'apple-touch-icon.png' : `favicon-${size}x${size}.png`
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const snippet = [
    '<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">',
    '<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png">',
    '<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">',
  ].join('\n')

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Panel title="Design">
        <div className="flex flex-wrap gap-1 rounded-md border p-1" role="group" aria-label="Favicon style">
          {SHAPES.map((s) => (
            <button
              key={s.value}
              type="button"
              aria-pressed={shape === s.value}
              onClick={() => setShape(s.value)}
              className={cn(
                'h-8 flex-1 rounded px-2 text-sm transition-[color,background-color,transform] motion-safe:active:scale-[0.97] pointer-coarse:h-9',
                shape === s.value ? 'bg-muted text-foreground' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {s.label}
            </button>
          ))}
        </div>

        {shape === 'text' && (
          <Field label="Text (1–2 characters)" htmlFor="fav-text">
            <input id="fav-text" value={text} maxLength={2} onChange={(e) => setText(e.target.value)} className={inputClass} autoComplete="off" />
          </Field>
        )}

        <div className="grid grid-cols-2 gap-4">
          <Field label="Background colour" htmlFor="fav-bg">
            <div className="flex items-center gap-2">
              <input id="fav-bg" type="color" value={validColor(bg, '#171717')} onChange={(e) => setBg(e.target.value)} className="h-10 w-12 shrink-0 cursor-pointer rounded-md border bg-background p-1 sm:h-9" />
              <input aria-label="Background colour hex" value={bg} onChange={(e) => /^#[0-9a-fA-F]{0,6}$/.test(e.target.value) && setBg(e.target.value)} className={cn(inputClass, 'font-mono')} spellCheck={false} />
            </div>
          </Field>
          <Field label={shape === 'text' ? 'Text colour' : 'Mark colour'} htmlFor="fav-fg">
            <div className="flex items-center gap-2">
              <input id="fav-fg" type="color" value={validColor(fg, '#ffffff')} onChange={(e) => setFg(e.target.value)} className="h-10 w-12 shrink-0 cursor-pointer rounded-md border bg-background p-1 sm:h-9" />
              <input aria-label="Foreground colour hex" value={fg} onChange={(e) => /^#[0-9a-fA-F]{0,6}$/.test(e.target.value) && setFg(e.target.value)} className={cn(inputClass, 'font-mono')} spellCheck={false} />
            </div>
          </Field>
        </div>

        {shape === 'text' && (
          <Field label="Font weight" htmlFor="fav-weight" hint={String(weight)}>
            <input id="fav-weight" type="range" min="400" max="900" step="100" value={weight} onChange={(e) => setWeight(Number(e.target.value))} className="w-full accent-foreground" />
          </Field>
        )}
        {(shape === 'text' || shape === 'rounded') && (
          <Field label="Corner radius" htmlFor="fav-radius" hint={`${radius}%`}>
            <input id="fav-radius" type="range" min="0" max="50" step="1" value={radius} onChange={(e) => setRadius(Number(e.target.value))} className="w-full accent-foreground" />
          </Field>
        )}
      </Panel>

      <div className="flex min-w-0 flex-col gap-6">
        <Panel title="Preview at actual size">
          <div className="flex flex-wrap items-end gap-5">
            {SIZES.map((size) => (
              <figure key={size} className="flex flex-col items-center gap-2">
                <canvas
                  width={size}
                  height={size}
                  ref={(el) => { if (el) previewRefs.current.set(size, el); else previewRefs.current.delete(size) }}
                  role="img"
                  aria-label={`Favicon preview at ${size} by ${size} pixels`}
                  className={cn('border bg-[repeating-conic-gradient(var(--muted)_0%_25%,transparent_0%_50%)] bg-[length:12px_12px]', size === 512 && 'size-24')}
                  style={size === 512 ? undefined : { width: size, height: size }}
                />
                <figcaption className="font-mono text-xs text-muted-foreground">{size}×{size}{size === 512 ? ' (scaled)' : ''}</figcaption>
              </figure>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            {SIZES.map((size) => (
              <button
                key={size}
                type="button"
                onClick={() => download(size)}
                aria-label={`Download ${size} by ${size} PNG`}
                className="inline-flex h-9 items-center gap-1.5 rounded-md border bg-background px-3 text-sm font-medium transition-[color,background-color,transform] hover:bg-muted motion-safe:active:scale-[0.97] pointer-coarse:h-10"
              >
                <Download className="size-4" aria-hidden="true" />
                {size}px PNG
              </button>
            ))}
          </div>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Need a favicon.ico? Convert the 32px PNG with any ICO converter — modern browsers accept the PNG link tags below, so an ICO is only needed for very old browsers.
          </p>
        </Panel>
        <CodeBlock title="Paste into your <head>" code={snippet} />
      </div>
    </div>
  )
}
