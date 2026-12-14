import { z } from 'zod'
import { defineCollection, defineConfig, fields } from 'v0-cms/config'

export default defineConfig({
  collections: {
    categories: defineCollection({
      label: 'Categories',
      body: false,
      titleField: 'name',
      schema: z.object({
        name: z.string().min(1),
        description: fields.textarea(),
        order: z.number().int().default(100),
        group: z.enum(['Design', 'Assets', 'Build', 'Grow', 'Learn']).default('Design'),
      }),
    }),
    tools: defineCollection({
      label: 'Tools',
      body: true,
      titleField: 'name',
      schema: z.object({
        name: z.string().min(1),
        tagline: z.string().max(140).optional(),
        // Full URL for external tools, or an in-page anchor (e.g. "#font-pairings") for built-in tools.
        url: z.string().min(1),
        category: fields.reference('categories'),
        pricing: z.enum(['Free', 'Freemium', 'Paid', 'Free + Paid', 'Free Trial', 'Open Source']),
        featured: z.boolean().default(false),
        addedAt: fields.date(),
        status: z.enum(['draft', 'published']).default('published'),
      }),
    }),
  },
})
