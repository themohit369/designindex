'use client'

import { Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { CodeBlock, Field, inputClass } from '@/components/built-in/fields'
import { cn } from '@/lib/utils'

type SchemaType = 'Organization' | 'Article' | 'Product' | 'FAQPage'
type FieldDef = { key: string; label: string; placeholder: string; type?: 'url' | 'date' | 'number' | 'textarea' }

const SCHEMA_FIELDS: Record<Exclude<SchemaType, 'FAQPage'>, FieldDef[]> = {
  Organization: [
    { key: 'name', label: 'Name', placeholder: 'Acme Studio' },
    { key: 'url', label: 'Website', placeholder: 'https://acme.studio', type: 'url' },
    { key: 'logo', label: 'Logo URL', placeholder: 'https://acme.studio/logo.png', type: 'url' },
    { key: 'description', label: 'Description', placeholder: 'An independent brand and product design studio.', type: 'textarea' },
    { key: 'sameAs', label: 'Social profiles (comma separated)', placeholder: 'https://x.com/acme, https://dribbble.com/acme' },
  ],
  Article: [
    { key: 'headline', label: 'Headline', placeholder: '10 rules for better UI spacing' },
    { key: 'author', label: 'Author', placeholder: 'Jane Doe' },
    { key: 'datePublished', label: 'Published', placeholder: '', type: 'date' },
    { key: 'image', label: 'Image URL', placeholder: 'https://acme.studio/cover.jpg', type: 'url' },
    { key: 'publisher', label: 'Publisher', placeholder: 'Acme Studio' },
  ],
  Product: [
    { key: 'name', label: 'Name', placeholder: 'Pro Icon Pack' },
    { key: 'description', label: 'Description', placeholder: '2,400 hand-crafted icons in 3 styles.', type: 'textarea' },
    { key: 'image', label: 'Image URL', placeholder: 'https://acme.studio/icons.png', type: 'url' },
    { key: 'brand', label: 'Brand', placeholder: 'Acme Studio' },
    { key: 'price', label: 'Price', placeholder: '49', type: 'number' },
    { key: 'priceCurrency', label: 'Currency', placeholder: 'USD' },
  ],
}

type Faq = { question: string; answer: string }

function compact(value: Record<string, unknown>) {
  return Object.fromEntries(Object.entries(value).filter(([, v]) => v !== '' && v !== undefined && !(Array.isArray(v) && v.length === 0)))
}

function buildSchema(type: SchemaType, values: Record<string, string>, faqs: Faq[]) {
  const base = { '@context': 'https://schema.org', '@type': type }
  const v = (key: string) => values[key]?.trim() ?? ''

  switch (type) {
    case 'Organization':
      return compact({
        ...base,
        name: v('name'),
        url: v('url'),
        logo: v('logo'),
        description: v('description'),
        sameAs: v('sameAs')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      })
    case 'Article':
      return compact({
        ...base,
        headline: v('headline'),
        image: v('image'),
        datePublished: v('datePublished'),
        author: v('author') ? { '@type': 'Person', name: v('author') } : undefined,
        publisher: v('publisher') ? { '@type': 'Organization', name: v('publisher') } : undefined,
      })
    case 'Product':
      return compact({
        ...base,
        name: v('name'),
        description: v('description'),
        image: v('image'),
        brand: v('brand') ? { '@type': 'Brand', name: v('brand') } : undefined,
        offers: v('price')
          ? { '@type': 'Offer', price: v('price'), priceCurrency: v('priceCurrency') || 'USD', availability: 'https://schema.org/InStock' }
          : undefined,
      })
    case 'FAQPage':
      return {
        ...base,
        mainEntity: faqs
          .filter((f) => f.question.trim())
          .map((f) => ({
            '@type': 'Question',
            name: f.question.trim(),
            acceptedAnswer: { '@type': 'Answer', text: f.answer.trim() },
          })),
      }
  }
}

const TYPES: SchemaType[] = ['Organization', 'Article', 'Product', 'FAQPage']

export function JsonLdGenerator() {
  const [type, setType] = useState<SchemaType>('Organization')
  const [values, setValues] = useState<Record<string, string>>({})
  const [faqs, setFaqs] = useState<Faq[]>([
    { question: 'Is DesignIndex free?', answer: 'Yes. Browsing and every built-in tool are free.' },
  ])

  const json = JSON.stringify(buildSchema(type, values, faqs), null, 2)
  const snippet = `<script type="application/ld+json">\n${json}\n</script>`

  function updateFaq(index: number, patch: Partial<Faq>) {
    setFaqs((prev) => prev.map((f, i) => (i === index ? { ...f, ...patch } : f)))
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="flex flex-col gap-5 rounded-lg border bg-card p-5">
        <div role="tablist" aria-label="Schema type" className="flex flex-wrap gap-1 rounded-md border p-1">
          {TYPES.map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={type === t}
              onClick={() => setType(t)}
              className={cn(
                'h-8 rounded px-3 text-sm transition-[color,background-color,transform] motion-safe:active:scale-[0.97] pointer-coarse:h-9',
                type === t ? 'bg-muted text-foreground' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {t}
            </button>
          ))}
        </div>

        {type === 'FAQPage' ? (
          <div className="flex flex-col gap-4">
            {faqs.map((faq, index) => (
              <div key={index} className="flex flex-col gap-3 rounded-md border p-4">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs text-muted-foreground">Question {index + 1}</span>
                  <button
                    type="button"
                    onClick={() => setFaqs((prev) => prev.filter((_, i) => i !== index))}
                    disabled={faqs.length === 1}
                    className="grid size-7 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-40"
                    aria-label={`Remove question ${index + 1}`}
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                  </button>
                </div>
                <Field label="Question" htmlFor={`faq-q-${index}`}>
                  <input
                    id={`faq-q-${index}`}
                    value={faq.question}
                    onChange={(e) => updateFaq(index, { question: e.target.value })}
                    className={inputClass}
                  />
                </Field>
                <Field label="Answer" htmlFor={`faq-a-${index}`}>
                  <textarea
                    id={`faq-a-${index}`}
                    value={faq.answer}
                    rows={3}
                    onChange={(e) => updateFaq(index, { answer: e.target.value })}
                    className={cn(inputClass, 'h-auto resize-y py-2 leading-relaxed')}
                  />
                </Field>
              </div>
            ))}
            <button
              type="button"
              onClick={() => setFaqs((prev) => [...prev, { question: '', answer: '' }])}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-dashed text-sm text-muted-foreground transition-[color,background-color,transform] hover:bg-muted hover:text-foreground motion-safe:active:scale-[0.98]"
            >
              <Plus className="size-4" aria-hidden="true" />
              Add question
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {SCHEMA_FIELDS[type].map((field) => {
              const id = `ld-${type}-${field.key}`
              const common = {
                id,
                value: values[field.key] ?? '',
                placeholder: field.placeholder,
                onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
                  setValues((prev) => ({ ...prev, [field.key]: e.target.value })),
              }
              return (
                <Field key={id} label={field.label} htmlFor={id}>
                  {field.type === 'textarea' ? (
                    <textarea {...common} rows={3} className={cn(inputClass, 'h-auto resize-y py-2 leading-relaxed')} />
                  ) : (
                    <input {...common} type={field.type ?? 'text'} className={inputClass} />
                  )}
                </Field>
              )
            })}
          </div>
        )}
      </div>

      <div className="flex min-w-0 flex-col gap-3">
        <CodeBlock title="Paste into your <head>" code={snippet} />
        <p className="text-sm leading-relaxed text-muted-foreground">
          Validate the result with{' '}
          <a
            href="https://search.google.com/test/rich-results"
            target="_blank"
            rel="noopener noreferrer"
            className="text-brand-text underline-offset-4 hover:underline"
          >
            Google&apos;s Rich Results Test
            <span className="sr-only">(opens in a new tab)</span>
          </a>
          .
        </p>
      </div>
    </div>
  )
}
