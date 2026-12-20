'use client'

import { RefreshCw } from 'lucide-react'
import { useMemo, useState } from 'react'
import { CopyButton, Field, Panel, inputClass } from '@/components/built-in/fields'
import { cn } from '@/lib/utils'

type Unit = 'paragraphs' | 'sentences' | 'words'
type Format = 'plain' | 'html'

const WORDS = [
  'lorem', 'ipsum', 'dolor', 'sit', 'amet', 'consectetur', 'adipiscing', 'elit', 'sed', 'do',
  'eiusmod', 'tempor', 'incididunt', 'ut', 'labore', 'et', 'dolore', 'magna', 'aliqua', 'enim',
  'ad', 'minim', 'veniam', 'quis', 'nostrud', 'exercitation', 'ullamco', 'laboris', 'nisi', 'aliquip',
  'ex', 'ea', 'commodo', 'consequat', 'duis', 'aute', 'irure', 'in', 'reprehenderit', 'voluptate',
  'velit', 'esse', 'cillum', 'fugiat', 'nulla', 'pariatur', 'excepteur', 'sint', 'occaecat', 'cupidatat',
  'non', 'proident', 'sunt', 'culpa', 'qui', 'officia', 'deserunt', 'mollit', 'anim', 'id',
  'est', 'laborum', 'perspiciatis', 'unde', 'omnis', 'iste', 'natus', 'error', 'voluptatem', 'accusantium',
  'doloremque', 'laudantium', 'totam', 'rem', 'aperiam', 'eaque', 'ipsa', 'quae', 'ab', 'illo',
  'inventore', 'veritatis', 'quasi', 'architecto', 'beatae', 'vitae', 'dicta', 'explicabo', 'nemo', 'ipsam',
  'quia', 'voluptas', 'aspernatur', 'odit', 'aut', 'fugit', 'consequuntur', 'magni', 'dolores', 'eos',
  'ratione', 'sequi', 'nesciunt', 'neque', 'porro', 'quisquam', 'numquam', 'eius', 'modi', 'tempora',
]
const OPENING = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit'

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

function sentence(first: boolean): string {
  if (first) return `${OPENING}.`
  const count = 6 + Math.floor(Math.random() * 10)
  const words = Array.from({ length: count }, () => pick(WORDS))
  // Occasional comma for a natural rhythm
  if (count > 9 && Math.random() > 0.5) words[4] += ','
  words[0] = words[0][0].toUpperCase() + words[0].slice(1)
  return `${words.join(' ')}.`
}

function generate(count: number, unit: Unit, startWithLorem: boolean): string[] {
  if (unit === 'words') {
    const words = startWithLorem
      ? OPENING.replace(',', '').toLowerCase().split(' ')
      : []
    while (words.length < count) words.push(pick(WORDS))
    const text = words.slice(0, count).join(' ')
    return [text[0].toUpperCase() + text.slice(1) + '.']
  }
  if (unit === 'sentences') {
    return [Array.from({ length: count }, (_, i) => sentence(startWithLorem && i === 0)).join(' ')]
  }
  return Array.from({ length: count }, (_, p) => {
    const sentences = 3 + Math.floor(Math.random() * 4)
    return Array.from({ length: sentences }, (_, i) => sentence(startWithLorem && p === 0 && i === 0)).join(' ')
  })
}

export function LoremIpsumGenerator() {
  const [count, setCount] = useState('3')
  const [unit, setUnit] = useState<Unit>('paragraphs')
  const [startWithLorem, setStartWithLorem] = useState(true)
  const [format, setFormat] = useState<Format>('plain')
  const [seed, setSeed] = useState(0)

  const countNum = Math.min(200, Math.max(1, Math.floor(parseFloat(count)) || 1))

  const paragraphs = useMemo(
    () => generate(countNum, unit, startWithLorem),
    // seed forces a fresh random draw on Regenerate
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [countNum, unit, startWithLorem, seed],
  )

  const plain = paragraphs.join('\n\n')
  const output = format === 'html' ? paragraphs.map((p) => `<p>${p}</p>`).join('\n') : plain
  const wordCount = plain.split(/\s+/).filter(Boolean).length

  const units: { value: Unit; label: string }[] = [
    { value: 'paragraphs', label: 'Paragraphs' },
    { value: 'sentences', label: 'Sentences' },
    { value: 'words', label: 'Words' },
  ]

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <Panel title="Options">
        <div className="grid grid-cols-2 gap-4">
          <Field label="Count" htmlFor="lorem-count" hint="max 200">
            <input id="lorem-count" type="number" min="1" max="200" step="1" inputMode="numeric" value={count} onChange={(e) => setCount(e.target.value)} className={inputClass} />
          </Field>
          <Field label="Unit" htmlFor="lorem-unit">
            <select id="lorem-unit" value={unit} onChange={(e) => setUnit(e.target.value as Unit)} className={inputClass}>
              {units.map((u) => <option key={u.value} value={u.value}>{u.label}</option>)}
            </select>
          </Field>
        </div>

        <label htmlFor="lorem-start" className="flex cursor-pointer items-center justify-between gap-3 rounded-md border px-3 py-2.5 text-sm">
          <span>Start with “Lorem ipsum…”</span>
          <input
            id="lorem-start"
            type="checkbox"
            checked={startWithLorem}
            onChange={(e) => setStartWithLorem(e.target.checked)}
            className="size-4 shrink-0 accent-foreground"
          />
        </label>

        <div>
          <span id="lorem-format-label" className="mb-1.5 block text-sm font-medium">Output format</span>
          <div className="flex gap-1 rounded-md border p-1" role="group" aria-labelledby="lorem-format-label">
            {(['plain', 'html'] as Format[]).map((f) => (
              <button
                key={f}
                type="button"
                aria-pressed={format === f}
                onClick={() => setFormat(f)}
                className={cn(
                  'h-8 flex-1 rounded px-3 text-sm transition-[color,background-color,transform] motion-safe:active:scale-[0.97] pointer-coarse:h-9',
                  format === f ? 'bg-muted text-foreground' : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {f === 'plain' ? 'Plain text' : 'HTML'}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setSeed((s) => s + 1)}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-md border bg-background px-3 text-sm font-medium transition-[color,background-color,transform] hover:bg-muted motion-safe:active:scale-[0.98]"
        >
          <RefreshCw className="size-4" aria-hidden="true" />
          Regenerate
        </button>
      </Panel>

      <div className="flex min-w-0 flex-col gap-3">
        <div className="flex flex-col overflow-hidden rounded-lg border">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-muted/50 px-3 py-2">
            <span className="font-mono text-xs text-muted-foreground" aria-live="polite">
              {wordCount} words · {plain.length} characters
            </span>
            <CopyButton text={output} label={format === 'html' ? 'Copy HTML' : 'Copy text'} />
          </div>
          {format === 'html' ? (
            <pre className="max-h-[32rem] overflow-auto p-4 font-mono text-xs leading-relaxed"><code>{output}</code></pre>
          ) : (
            <div className="flex max-h-[32rem] flex-col gap-4 overflow-auto p-5 text-sm leading-relaxed">
              {paragraphs.map((p, i) => <p key={i}>{p}</p>)}
            </div>
          )}
        </div>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Placeholder copy for mockups and layouts. Regenerate for a fresh draw — counts update as you type.
        </p>
      </div>
    </div>
  )
}
