import { Directory } from '@/components/directory'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { getDirectory } from '@/lib/cms'

// Fully static: the directory reads ?category= and friends on the client,
// so this page prerenders and serves from the CDN.
export default async function HomePage() {
  const { tools, categories } = await getDirectory()

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'DesignIndex',
    description: 'The curated toolbox for designers.',
    potentialAction: {
      '@type': 'SearchAction',
      target: '/?q={search_term_string}',
      'query-input': 'required name=search_term_string',
    },
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <SiteHeader />
      <main>
        <Directory tools={tools} categories={categories} />
      </main>
      <SiteFooter />
    </>
  )
}
