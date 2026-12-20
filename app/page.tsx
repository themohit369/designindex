import { Directory } from '@/components/directory'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeaderData } from '@/components/site-header-data'
import { getDirectory } from '@/lib/cms'
import { SITE_URL } from '@/lib/site'
import { PRICING_VALUES, type SlimTool } from '@/lib/types'

// Static with daily ISR: the directory reads ?category= and friends on the
// client, so this page prerenders and serves from the CDN; revalidating
// daily keeps date-relative content (featured rotation, New badges, "New
// this month") from going stale or hydration-swapping after deploy day.
export const revalidate = 86400

export default async function HomePage() {
  const { tools, categories } = await getDirectory()

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'DesignIndex',
    description: 'The curated toolbox for designers.',
    potentialAction: {
      '@type': 'SearchAction',
      target: `${SITE_URL}/?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  }

  // Ship the catalogue as slim tuples (see SlimTool), not full objects.
  const categoryIndex = new Map(categories.map((c, i) => [c.slug, i]))
  const index: SlimTool[] = tools.map((tool) => [
    tool.slug,
    tool.name,
    tool.tagline ?? null,
    tool.url,
    categoryIndex.get(tool.category) ?? -1,
    PRICING_VALUES.indexOf(tool.pricing),
    (tool.featured ? 1 : 0) | (tool.builtIn ? 2 : 0),
    Math.floor(new Date(tool.addedAt).getTime() / 86_400_000),
  ])

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <SiteHeaderData />
      <main id="main" tabIndex={-1} className="focus:outline-none">
        <Directory index={index} categories={categories} />
      </main>
      <SiteFooter />
    </>
  )
}
