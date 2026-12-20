// Single source for the public site URL (canonical, OG, sitemap, robots).
// The fallback is the live Vercel domain: if NEXT_PUBLIC_SITE_URL is ever
// missing in an environment, SEO tags must still point at a domain that
// resolves, never at the not-yet-live designindex.studio.
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://designindex-tools.vercel.app').replace(
  /\/+$/,
  '',
)
