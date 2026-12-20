const isProd = process.env.NODE_ENV === 'production'

// Content-Security-Policy, tuned to what the site actually loads:
// - 'unsafe-inline' scripts: Next.js hydration payloads + the pre-paint
//   theme script in app/layout.tsx (no nonce pipeline on static pages).
// - googletagmanager / google-analytics: GA4 (components/google-analytics).
// - va.vercel-scripts / vitals: Vercel Analytics.
// - *.supabase.co (+ wss): dashboard Google login / session refresh.
// - fonts.googleapis/gstatic: the Font Pairings Studio built-in tool.
// - img-src https: Google favicon service on cards, and the SERP
//   previewer's user-entered OG image URL.
// Dev adds 'unsafe-eval' + ws: for HMR; production gets neither, and only
// production upgrades insecure requests (it would break http localhost).
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isProd ? '' : " 'unsafe-eval'"} https://www.googletagmanager.com https://va.vercel-scripts.com`,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "img-src 'self' data: blob: https:",
  `connect-src 'self'${isProd ? '' : ' ws:'} https://*.supabase.co wss://*.supabase.co https://www.google-analytics.com https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com https://va.vercel-scripts.com https://vitals.vercel-insights.com`,
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "object-src 'none'",
  "frame-src 'none'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  ...(isProd ? ['upgrade-insecure-requests'] : []),
].join('; ')

/** @type {import('next').NextConfig} */
const nextConfig = {
  devIndicators: false,
  outputFileTracingIncludes: { '/**': ['./.v0-cms/**/*.md'] },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'Content-Security-Policy', value: csp },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          { key: 'Cross-Origin-Opener-Policy', value: 'same-origin-allow-popups' },
        ],
      },
    ]
  },
}

export default nextConfig
