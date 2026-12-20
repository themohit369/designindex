import { SiteHeader, type HeaderCategory, type HeaderLatestTool } from '@/components/site-header'
import { getDirectory } from '@/lib/cms'

/**
 * Server wrapper: feeds the client header just what the mega menus need
 * (28 categories with counts + the 8 latest tools), so the full tool
 * list never ships to the browser for the header's sake.
 */
export async function SiteHeaderData() {
  const { tools, categories } = await getDirectory()

  const counts: Record<string, number> = {}
  for (const tool of tools) counts[tool.category] = (counts[tool.category] ?? 0) + 1

  const headerCategories: HeaderCategory[] = categories.map((category) => ({
    slug: category.slug,
    name: category.name,
    group: category.group,
    count: counts[category.slug] ?? 0,
  }))

  const categoryNames = Object.fromEntries(categories.map((c) => [c.slug, c.name]))
  const latest: HeaderLatestTool[] = [...tools]
    .sort((a, b) => b.addedAt.localeCompare(a.addedAt) || a.name.localeCompare(b.name))
    .slice(0, 8)
    .map((tool) => ({
      slug: tool.slug,
      name: tool.name,
      tagline: tool.tagline,
      host: tool.host,
      categoryName: categoryNames[tool.category] ?? tool.category,
      addedAt: tool.addedAt,
    }))

  return <SiteHeader categories={headerCategories} latest={latest} total={tools.length} />
}
