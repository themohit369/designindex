import { NextResponse } from 'next/server'

// Server-side link checker for the dashboard. The browser cannot probe
// arbitrary sites (CORS), so the dashboard sends a batch of URLs here.
// Guarded: same-origin only, public http(s) hosts only (no localhost or
// private ranges — this must never become an SSRF proxy), small batches,
// and a simple per-IP rate limit. Real auth arrives with Supabase.

const WINDOW_MS = 60_000
const MAX_PER_WINDOW = 120
const hits = new Map<string, number[]>()

function isPublicUrl(value: string): boolean {
  let url: URL
  try {
    url = new URL(value)
  } catch {
    return false
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return false
  const host = url.hostname.toLowerCase()
  if (host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) return false
  // IPv4 literal in a private / loopback / link-local range.
  const v4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/)
  if (v4) {
    const [a, b] = [Number(v4[1]), Number(v4[2])]
    if (a === 10 || a === 127 || a === 0) return false
    if (a === 172 && b >= 16 && b <= 31) return false
    if (a === 192 && b === 168) return false
    if (a === 169 && b === 254) return false
  }
  if (host === '::1' || host.startsWith('fe80:') || host.startsWith('fc') || host.startsWith('fd')) return false
  return true
}

export async function POST(request: Request) {
  const origin = request.headers.get('origin')
  const host = request.headers.get('host')
  if (origin && host && new URL(origin).host !== host) {
    return NextResponse.json({ error: 'Cross-origin requests are not allowed.' }, { status: 403 })
  }

  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'local'
  const now = Date.now()
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS)
  if (recent.length >= MAX_PER_WINDOW) {
    return NextResponse.json({ error: 'Too many link checks. Wait a minute.' }, { status: 429 })
  }
  hits.set(ip, [...recent, now])

  const body = await request.json().catch(() => null)
  const urls: string[] = Array.isArray(body?.urls) ? body.urls.slice(0, 60) : []
  if (urls.length === 0) return NextResponse.json({ results: [] })

  const results = await Promise.all(
    urls.map(async (url) => {
      if (!isPublicUrl(url)) return { url, status: 'Broken', note: 'Blocked: not a public URL' }
      try {
        let res = await fetch(url, {
          method: 'HEAD',
          redirect: 'follow',
          signal: AbortSignal.timeout(8000),
          headers: { 'user-agent': 'DesignIndex Link Checker' },
        })
        // Some sites refuse HEAD or bot-check it; a light GET tells the truth.
        if ([401, 403, 405, 406, 501].includes(res.status)) {
          res = await fetch(url, {
            method: 'GET',
            redirect: 'follow',
            signal: AbortSignal.timeout(8000),
            headers: { 'user-agent': 'Mozilla/5.0 (compatible; DesignIndex Link Checker)', range: 'bytes=0-1023' },
          })
        }
        if (!isPublicUrl(res.url)) return { url, status: 'Broken', note: 'Blocked redirect' }
        const redirected = res.url !== url
        // 401/403/405/429 usually mean the site is alive but bot-checking
        // automated requests — that is not a broken link.
        const blocked = [401, 403, 405, 429].includes(res.status)
        return {
          url,
          status: res.ok ? (redirected ? 'Redirect' : 'OK') : blocked ? 'Blocked' : 'Broken',
          note: blocked
            ? `HTTP ${res.status} — site blocks automated checks`
            : `HTTP ${res.status}${redirected ? ` → ${new URL(res.url).hostname}` : ''}`,
          finalUrl: res.url,
        }
      } catch (err) {
        const name = err instanceof Error ? err.name : ''
        return { url, status: name === 'TimeoutError' ? 'Timeout' : 'Broken', note: name || 'Fetch failed' }
      }
    }),
  )
  return NextResponse.json({ results, checkedAt: new Date().toISOString() })
}
