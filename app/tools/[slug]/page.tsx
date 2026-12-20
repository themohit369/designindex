import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeaderData } from '@/components/site-header-data'
import { ToolDetail } from '@/components/tool-detail'
import { getToolDetail, getTools } from '@/lib/cms'
import { SITE_URL } from '@/lib/site'

type PageProps = { params: Promise<{ slug: string }> }

export const dynamicParams = false

// Daily ISR: date-relative bits (New badges in related cards, footer year)
// stay fresh without a redeploy, and pages still serve static from the CDN.
export const revalidate = 86400

export async function generateStaticParams() {
  const tools = await getTools()
  return tools.map((tool) => ({ slug: tool.slug }))
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const detail = await getToolDetail((await params).slug)
  if (!detail) return { title: 'Tool not found — DesignIndex' }

  const { tool, category } = detail
  const description =
    tool.tagline ?? `${tool.name} — a ${tool.pricing.toLowerCase()} ${category?.name ?? 'design'} resource on DesignIndex.`

  return {
    title: `${tool.name} — ${category?.name ?? 'Tools'} | DesignIndex`,
    description,
    alternates: { canonical: `/tools/${tool.slug}` },
    openGraph: {
      title: tool.name,
      description,
      type: 'website',
      url: `/tools/${tool.slug}`,
      siteName: 'DesignIndex',
      // Shared brand card (app/opengraph-image.tsx). Setting openGraph here
      // overrides the file-convention image, so name it explicitly or
      // shared tool links render with no preview image at all.
      images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: 'DesignIndex — The curated toolbox for designers' }],
    },
    twitter: { card: 'summary_large_image', title: tool.name, description, images: ['/opengraph-image'] },
  }
}

export default async function ToolPage({ params }: PageProps) {
  const detail = await getToolDetail((await params).slug)
  if (!detail) notFound()

  const { tool, category } = detail
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: `${tool.name} — DesignIndex`,
    description: tool.tagline ?? `${tool.name} in ${category?.name ?? 'the index'} on DesignIndex.`,
    breadcrumb: {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'All tools', item: SITE_URL },
        { '@type': 'ListItem', position: 2, name: category?.name ?? tool.category, item: `${SITE_URL}/?category=${tool.category}` },
        { '@type': 'ListItem', position: 3, name: tool.name },
      ],
    },
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <SiteHeaderData />
      <main id="main" tabIndex={-1} className="focus:outline-none">
        <ToolDetail {...detail} />
      </main>
      <SiteFooter />
    </>
  )
}
