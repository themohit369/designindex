'use client'

import { useMemo, useState } from 'react'
import { CodeBlock, Field, Panel, inputClass } from '@/components/built-in/fields'
import { cn } from '@/lib/utils'

const SAMPLE = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide">
  <!-- arrow icon -->
  <metadata>Created with an editor</metadata>
  <path d="M5 12h14" />
  <path d="m12 5 7 7-7 7" style="stroke-dasharray: 2 2; opacity: 0.9" />
</svg>`

const EDITOR_PREFIXES = ['sodipodi', 'inkscape', 'sketch', 'figma']

function isEditorAttr(name: string) {
  const lower = name.toLowerCase()
  return EDITOR_PREFIXES.some((p) => lower.startsWith(`${p}:`) || lower === `xmlns:${p}`)
}

/** Parse, strip comments / metadata / editor data, return the cleaned root. Throws on invalid SVG. */
function parseAndClean(input: string): Element {
  const doc = new DOMParser().parseFromString(input.trim(), 'image/svg+xml')
  if (doc.querySelector('parsererror')) throw new Error('That is not valid SVG markup. Check for unclosed tags or stray characters.')
  const root = doc.documentElement
  if (!root || root.tagName.toLowerCase() !== 'svg') throw new Error('No <svg> element found. Paste a complete SVG, starting with <svg …>.')

  const walk = (node: Node) => {
    for (const child of Array.from(node.childNodes)) {
      if (child.nodeType === Node.COMMENT_NODE) {
        node.removeChild(child)
      } else if (child.nodeType === Node.ELEMENT_NODE) {
        const el = child as Element
        const tag = el.tagName.toLowerCase()
        if (tag === 'metadata' || EDITOR_PREFIXES.some((p) => tag.startsWith(`${p}:`))) {
          node.removeChild(child)
        } else {
          walk(el)
        }
      }
    }
  }
  walk(root)

  for (const el of [root, ...Array.from(root.querySelectorAll('*'))]) {
    for (const attr of Array.from(el.attributes)) {
      if (isEditorAttr(attr.name)) el.removeAttribute(attr.name)
    }
    // Drop empty groups left behind by editor exports
    if (el !== root && el.tagName.toLowerCase() === 'g' && el.childNodes.length === 0 && el.attributes.length === 0) {
      el.remove()
    }
  }
  return root
}

function optimize(root: Element): string {
  return new XMLSerializer()
    .serializeToString(root)
    .replace(/>\s+</g, '><')
    .replace(/\s{2,}/g, ' ')
    .trim()
}

function camel(name: string): string {
  if (name === 'class') return 'className'
  if (name === 'for') return 'htmlFor'
  if (name.startsWith('data-') || name.startsWith('aria-')) return name
  return name
    .replace(/:([a-z])/g, (_, c: string) => c.toUpperCase())
    .replace(/-([a-z])/g, (_, c: string) => c.toUpperCase())
}

function styleObject(style: string): string | null {
  const entries = style.split(';').map((s) => s.trim()).filter(Boolean)
  const parts: string[] = []
  for (const entry of entries) {
    const idx = entry.indexOf(':')
    if (idx === -1) return null
    const prop = entry.slice(0, idx).trim()
    const value = entry.slice(idx + 1).trim()
    if (!prop || !value) return null
    const key = prop.startsWith('--') ? `'${prop}'` : camel(prop)
    parts.push(`${key}: '${value.replace(/'/g, "\\'")}'`)
  }
  return parts.length ? `{{ ${parts.join(', ')} }}` : null
}

function jsxAttrs(el: Element, isRoot: boolean): string {
  const parts: string[] = []
  for (const attr of Array.from(el.attributes)) {
    if (attr.name === 'style') {
      const obj = styleObject(attr.value)
      parts.push(obj ? `style=${obj}` : `style="${attr.value.replace(/"/g, '&quot;')}"`)
    } else {
      parts.push(`${camel(attr.name)}="${attr.value.replace(/"/g, '&quot;')}"`)
    }
  }
  if (isRoot) parts.push('{...props}')
  return parts.length ? ` ${parts.join(' ')}` : ''
}

function escapeText(text: string): string {
  return text.replace(/[{}]/g, (c) => `{'${c}'}`)
}

function toJsx(el: Element, depth: number, isRoot = false): string {
  const pad = '  '.repeat(depth)
  const tag = el.tagName
  const attrs = jsxAttrs(el, isRoot)
  const children = Array.from(el.childNodes).filter(
    (n) => n.nodeType === Node.ELEMENT_NODE || (n.nodeType === Node.TEXT_NODE && (n.textContent ?? '').trim() !== ''),
  )
  if (children.length === 0) return `${pad}<${tag}${attrs} />`
  if (children.length === 1 && children[0].nodeType === Node.TEXT_NODE) {
    return `${pad}<${tag}${attrs}>${escapeText((children[0].textContent ?? '').trim())}</${tag}>`
  }
  const inner = children
    .map((n) => (n.nodeType === Node.TEXT_NODE ? `${pad}  ${escapeText((n.textContent ?? '').trim())}` : toJsx(n as Element, depth + 1)))
    .join('\n')
  return `${pad}<${tag}${attrs}>\n${inner}\n${pad}</${tag}>`
}

function componentName(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9]+(.)/g, (_, c: string) => c.toUpperCase()).replace(/[^a-zA-Z0-9]/g, '')
  const name = cleaned ? cleaned[0].toUpperCase() + cleaned.slice(1) : 'Icon'
  return /^[0-9]/.test(name) ? `Icon${name}` : name
}

function bytes(text: string) {
  return new TextEncoder().encode(text).length
}

export function SvgToJsx() {
  const [input, setInput] = useState(SAMPLE)
  const [name, setName] = useState('ArrowRightIcon')

  const result = useMemo(() => {
    if (!input.trim()) return { error: 'Paste an SVG to convert it.' as string | null, optimized: '', jsx: '' }
    try {
      const root = parseAndClean(input)
      const optimized = optimize(root)
      const comp = componentName(name)
      const jsx = [
        `import type { SVGProps } from 'react'`,
        '',
        `export function ${comp}(props: SVGProps<SVGSVGElement>) {`,
        '  return (',
        toJsx(root, 2, true),
        '  )',
        '}',
      ].join('\n')
      return { error: null as string | null, optimized, jsx }
    } catch (e) {
      return { error: e instanceof Error ? e.message : 'Could not parse that SVG.', optimized: '', jsx: '' }
    }
  }, [input, name])

  const before = bytes(input.trim())
  const after = result.optimized ? bytes(result.optimized) : 0
  const saved = before > 0 && after > 0 ? Math.max(0, Math.round(((before - after) / before) * 100)) : 0

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Panel title="Paste SVG">
        <Field label="Component name" htmlFor="svg-name">
          <input id="svg-name" value={name} onChange={(e) => setName(e.target.value)} className={cn(inputClass, 'font-mono')} spellCheck={false} autoComplete="off" />
        </Field>
        <Field label="SVG markup" htmlFor="svg-input" hint={`${before} bytes`}>
          <textarea
            id="svg-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={14}
            spellCheck={false}
            aria-invalid={Boolean(result.error)}
            aria-describedby={result.error ? 'svg-error' : undefined}
            className={cn(inputClass, 'h-auto resize-y py-2 font-mono text-xs leading-relaxed')}
            placeholder='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">…</svg>'
          />
        </Field>
        {result.error ? (
          <p id="svg-error" role="alert" className="rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">
            {result.error}
          </p>
        ) : (
          <p className="text-sm text-muted-foreground" aria-live="polite">
            Optimized: <span className="font-mono text-foreground">{after} bytes</span>
            {saved > 0 ? <> — {saved}% smaller than the {before}-byte input.</> : <> (input was {before} bytes).</>}
          </p>
        )}
      </Panel>

      <div className="flex min-w-0 flex-col gap-6">
        {result.error ? (
          <Panel title="Output">
            <p className="text-sm text-muted-foreground">Fix the SVG on the left and the optimized SVG and React component will appear here.</p>
          </Panel>
        ) : (
          <>
            <CodeBlock title={`Optimized SVG · ${after} bytes`} code={result.optimized} />
            <CodeBlock title={`${componentName(name)}.tsx`} code={result.jsx} />
          </>
        )}
        <p className="text-sm leading-relaxed text-muted-foreground">
          Comments, metadata and editor attributes (Inkscape, Sketch, Figma) are stripped. Attributes are camelCased, <span className="font-mono">class</span> becomes{' '}
          <span className="font-mono">className</span>, inline styles become objects, and props spread onto the root so you can pass <span className="font-mono">className</span> or{' '}
          <span className="font-mono">aria-label</span> at the call site.
        </p>
      </div>
    </div>
  )
}
