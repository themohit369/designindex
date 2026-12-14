import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { ToolDetail } from '@/components/tool-detail'
import { getToolDetail, getTools } from '@/lib/cms'

type PageProps = { params: Promise<{ slug: string }> }

export const dynamicParams = false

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
    openGraph: { title: tool.name, description, type: 'website' },
    twitter: { card: 'summary_large_image' },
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
        { '@type': 'ListItem', position: 1, name: 'All tools', item: '/' },
        { '@type': 'ListItem', position: 2, name: category?.name ?? tool.category, item: `/?category=${tool.category}` },
        { '@type': 'ListItem', position: 3, name: tool.name },
      ],
    },
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <SiteHeader />
      <main>
        <ToolDetail {...detail} />
      </main>
      <SiteFooter />
    </>
  )
}
