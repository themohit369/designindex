import type { MetadataRoute } from 'next'
import { getTools } from '@/lib/cms'
import { SITE_URL as baseUrl } from '@/lib/site'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const tools = await getTools()
  return [
    { url: baseUrl, changeFrequency: 'weekly', priority: 1 },
    ...tools.map((tool) => ({
      url: `${baseUrl}/tools/${tool.slug}`,
      lastModified: new Date(tool.addedAt),
      changeFrequency: 'monthly' as const,
      priority: tool.featured ? 0.8 : 0.5,
    })),
  ]
}
