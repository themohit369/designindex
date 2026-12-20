'use client'

import { useState } from 'react'
import { CodeBlock, Field, inputClass } from '@/components/built-in/fields'
import { cn } from '@/lib/utils'

type Pairing = {
  heading: string
  headingWeight: number
  body: string
  mood: string
  headingFallback: 'serif' | 'sans-serif'
  bodyFallback: 'serif' | 'sans-serif'
}

const PAIRINGS: Pairing[] = [
  { heading: 'Playfair Display', headingWeight: 700, body: 'Source Sans 3', mood: 'Editorial', headingFallback: 'serif', bodyFallback: 'sans-serif' },
  { heading: 'Space Grotesk', headingWeight: 600, body: 'Inter', mood: 'Tech product', headingFallback: 'sans-serif', bodyFallback: 'sans-serif' },
  { heading: 'Fraunces', headingWeight: 600, body: 'Work Sans', mood: 'Warm brand', headingFallback: 'serif', bodyFallback: 'sans-serif' },
  { heading: 'DM Serif Display', headingWeight: 400, body: 'DM Sans', mood: 'Luxury', headingFallback: 'serif', bodyFallback: 'sans-serif' },
  { heading: 'Syne', headingWeight: 700, body: 'Manrope', mood: 'Creative studio', headingFallback: 'sans-serif', bodyFallback: 'sans-serif' },
  { heading: 'Archivo Black', headingWeight: 400, body: 'Archivo', mood: 'Bold & loud', headingFallback: 'sans-serif', bodyFallback: 'sans-serif' },
  { heading: 'Libre Baskerville', headingWeight: 700, body: 'Lato', mood: 'Classic', headingFallback: 'serif', bodyFallback: 'sans-serif' },
  { heading: 'Sora', headingWeight: 600, body: 'Nunito Sans', mood: 'Friendly SaaS', headingFallback: 'sans-serif', bodyFallback: 'sans-serif' },
  { heading: 'Cormorant Garamond', headingWeight: 600, body: 'Montserrat', mood: 'Fashion', headingFallback: 'serif', bodyFallback: 'sans-serif' },
  { heading: 'Bricolage Grotesque', headingWeight: 700, body: 'Figtree', mood: 'Playful', headingFallback: 'sans-serif', bodyFallback: 'sans-serif' },
  { heading: 'Instrument Serif', headingWeight: 400, body: 'IBM Plex Sans', mood: 'Portfolio', headingFallback: 'serif', bodyFallback: 'sans-serif' },
  { heading: 'Outfit', headingWeight: 600, body: 'Merriweather', mood: 'Long-form reading', headingFallback: 'sans-serif', bodyFallback: 'serif' },
]

function familyParam(name: string) {
  return `family=${name.replace(/ /g, '+')}:wght@400;600;700`
}

const FONTS_HREF = `https://fonts.googleapis.com/css2?${[...new Set(PAIRINGS.flatMap((p) => [p.heading, p.body]))]
  .map(familyParam)
  .join('&')}&display=swap`

function cssFor(pairing: Pairing, headingSize: number, bodySize: number) {
  const families = [pairing.heading, pairing.body].map(familyParam).join('&')
  return `@import url('https://fonts.googleapis.com/css2?${families}&display=swap');

h1, h2, h3 {
  font-family: '${pairing.heading}', ${pairing.headingFallback};
  font-weight: ${pairing.headingWeight};
  font-size: ${headingSize}px;
  line-height: 1.1;
}

body {
  font-family: '${pairing.body}', ${pairing.bodyFallback};
  font-size: ${bodySize}px;
  line-height: 1.6;
}`
}

export function FontPairingsStudio() {
  const [selected, setSelected] = useState(0)
  const [headline, setHeadline] = useState('Good type makes ideas easier to read')
  const [paragraph, setParagraph] = useState(
    'Pair a characterful display face with a calm, readable text face. Contrast in shape and weight gives your page a clear hierarchy, so readers always know where to look first.',
  )
  const [headingSize, setHeadingSize] = useState(48)
  const [bodySize, setBodySize] = useState(17)
  const pairing = PAIRINGS[selected]

  return (
    <div className="flex flex-col gap-6">
      <link rel="stylesheet" href={FONTS_HREF} precedence="default" />

      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <div className="flex flex-col gap-4 rounded-lg border bg-card p-5">
          <Field label="Headline" htmlFor="fp-headline">
            <input id="fp-headline" value={headline} onChange={(e) => setHeadline(e.target.value)} className={inputClass} />
          </Field>
          <Field label="Paragraph" htmlFor="fp-paragraph">
            <textarea
              id="fp-paragraph"
              value={paragraph}
              onChange={(e) => setParagraph(e.target.value)}
              rows={5}
              className={cn(inputClass, 'h-auto resize-y py-2 leading-relaxed')}
            />
          </Field>
          <Field label="Heading size" htmlFor="fp-heading-size" hint={`${headingSize}px`}>
            <input
              id="fp-heading-size"
              type="range"
              min={24}
              max={88}
              value={headingSize}
              onChange={(e) => setHeadingSize(Number(e.target.value))}
              className="accent-brand"
            />
          </Field>
          <Field label="Body size" htmlFor="fp-body-size" hint={`${bodySize}px`}>
            <input
              id="fp-body-size"
              type="range"
              min={14}
              max={22}
              value={bodySize}
              onChange={(e) => setBodySize(Number(e.target.value))}
              className="accent-brand"
            />
          </Field>
        </div>

        <div className="flex min-w-0 flex-col justify-center gap-4 rounded-lg border bg-card p-6 md:p-10">
          <span className="font-mono text-xs text-muted-foreground">
            {pairing.heading} + {pairing.body}
          </span>
          <p
            className="text-balance break-words"
            style={{
              fontFamily: `'${pairing.heading}', ${pairing.headingFallback}`,
              fontWeight: pairing.headingWeight,
              fontSize: headingSize,
              lineHeight: 1.1,
            }}
          >
            {headline}
          </p>
          <p
            className="max-w-prose text-pretty text-muted-foreground"
            style={{ fontFamily: `'${pairing.body}', ${pairing.bodyFallback}`, fontSize: bodySize, lineHeight: 1.6 }}
          >
            {paragraph}
          </p>
        </div>
      </div>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-3 text-sm font-semibold">Pick a pairing</legend>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {PAIRINGS.map((p, index) => (
            <label
              key={p.heading}
              className={cn(
                'flex cursor-pointer flex-col gap-2 rounded-lg border bg-card p-4 transition-[color,background-color,border-color,transform] hover:border-foreground/25 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand motion-safe:active:scale-[0.99]',
                selected === index && 'border-brand',
              )}
            >
              <input
                type="radio"
                name="pairing"
                value={index}
                checked={selected === index}
                onChange={() => setSelected(index)}
                className="sr-only"
              />
              <span
                className="truncate text-2xl"
                style={{ fontFamily: `'${p.heading}', ${p.headingFallback}`, fontWeight: p.headingWeight }}
              >
                Aa {p.heading}
              </span>
              <span className="truncate text-sm text-muted-foreground" style={{ fontFamily: `'${p.body}', ${p.bodyFallback}` }}>
                with {p.body}
              </span>
              <span className="font-mono text-xs text-muted-foreground">{p.mood}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <CodeBlock title="styles.css" code={cssFor(pairing, headingSize, bodySize)} />
    </div>
  )
}
