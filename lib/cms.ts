import { createCms } from 'v0-cms'
import config from '@/v0-cms.config'
import type { Category, Tool } from '@/lib/types'

export const cms = createCms({ config })

type ToolEntry = Awaited<ReturnType<typeof cms.getEntries<'tools'>>>[number]

function hostOf(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return ''
  }
}

function toTool(entry: ToolEntry): Tool {
  return {
    slug: entry.slug,
    name: entry.data.name,
    tagline: entry.data.tagline,
    url: entry.data.url,
    host: hostOf(entry.data.url),
    builtIn: entry.data.category === 'built-in-tools' || !/^https?:\/\//.test(entry.data.url),
    category: entry.data.category,
    pricing: entry.data.pricing,
    featured: entry.data.featured,
    addedAt: new Date(entry.data.addedAt as unknown as string).toISOString(),
  }
}

// Memoized CMS reads: without this, every page re-reads all 1,300+ markdown
// files (slow navigation in dev, and the production build dies with EMFILE).
// Production caches for the life of the server; dev caches for 30 seconds so
// CMS file edits still show up on a refresh shortly after.
const DEV_CACHE_MS = 30_000
let categoriesCache: { at: number; promise: Promise<Category[]> } | null = null
let toolsCache: { at: number; promise: Promise<Tool[]> } | null = null

function fresh(cache: { at: number } | null): boolean {
  if (!cache) return false
  if (process.env.NODE_ENV === 'production') return true
  return Date.now() - cache.at < DEV_CACHE_MS
}

export function getCategories(): Promise<Category[]> {
  if (fresh(categoriesCache)) return categoriesCache!.promise
  const promise = loadCategories()
  categoriesCache = { at: Date.now(), promise }
  return promise
}

async function loadCategories(): Promise<Category[]> {
  const entries = await cms.getEntries('categories')
  return entries
    .map((entry) => ({
      slug: entry.slug,
      name: entry.data.name,
      description: entry.data.description,
      order: entry.data.order,
      group: entry.data.group,
    }))
    .sort((a, b) => a.order - b.order)
}

export function getTools(): Promise<Tool[]> {
  if (fresh(toolsCache)) return toolsCache!.promise
  const promise = loadTools()
  toolsCache = { at: Date.now(), promise }
  return promise
}

async function loadTools(): Promise<Tool[]> {
  const entries = await cms.getEntries('tools')
  return entries.filter((entry) => entry.data.status === 'published').map(toTool)
}

export async function getDirectory(): Promise<{ tools: Tool[]; categories: Category[] }> {
  const [tools, categories] = await Promise.all([getTools(), getCategories()])
  return { tools, categories }
}

export async function getToolDetail(slug: string) {
  const entry = await cms.getEntry('tools', slug)
  if (!entry || entry.data.status !== 'published') return null

  const tool = toTool(entry)
  const [tools, categories] = await Promise.all([getTools(), getCategories()])
  const category = categories.find((c) => c.slug === tool.category)

  const sameCategory = tools
    .filter((t) => t.category === tool.category && t.slug !== tool.slug)
    .sort((a, b) => Number(b.featured) - Number(a.featured) || a.name.localeCompare(b.name))

  return {
    tool,
    body: entry.body?.trim() ?? '',
    category,
    related: sameCategory.slice(0, 6),
    categoryCount: sameCategory.length + 1,
  }
}
