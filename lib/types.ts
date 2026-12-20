export type Pricing = 'Free' | 'Freemium' | 'Paid' | 'Free + Paid' | 'Free Trial' | 'Open Source'

export type Tool = {
  slug: string
  name: string
  tagline?: string
  url: string
  host: string
  builtIn: boolean
  category: string
  pricing: Pricing
  featured: boolean
  addedAt: string
}

export const CATEGORY_GROUPS = ['Design', 'Assets', 'Build', 'Grow', 'Learn'] as const
export type CategoryGroup = (typeof CATEGORY_GROUPS)[number]

export type Category = {
  slug: string
  name: string
  description: string
  order: number
  group: CategoryGroup
}

export const PRICING_FILTERS = ['Free', 'Freemium', 'Paid', 'Open Source'] as const
export type PricingFilter = (typeof PRICING_FILTERS)[number]

export function matchesPricing(pricing: Pricing, filter: PricingFilter) {
  if (filter === 'Free') return pricing === 'Free' || pricing === 'Open Source' || pricing === 'Free + Paid'
  if (filter === 'Paid') return pricing === 'Paid' || pricing === 'Free + Paid' || pricing === 'Free Trial'
  return pricing === filter
}

export function isNew(addedAt: string, now = Date.now()) {
  return now - new Date(addedAt).getTime() < 1000 * 60 * 60 * 24 * 14
}

// Slim home-page search index. The full Tool objects repeat ten keys, an ISO
// date and a derivable host for every one of 1,300+ tools in the flight
// payload; tuples with dictionary indexes cut that weight roughly in half.
// [slug, name, tagline, url, categoryIndex, pricingIndex, flags, addedDay]
// flags: 1 = featured, 2 = built-in. addedDay: days since the epoch (UTC).
export const PRICING_VALUES = ['Free', 'Freemium', 'Paid', 'Free + Paid', 'Free Trial', 'Open Source'] as const
export type SlimTool = [string, string, string | null, string, number, number, number, number]
