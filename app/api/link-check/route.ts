import { NextResponse } from 'next/server'
import { allowedEmails, createClient, supabaseConfigured } from '@/lib/supabase/server'

// Server-side link checker for the dashboard. The browser cannot probe
// arbitrary sites (CORS), so the dashboard sends a batch of URLs here.
// Guarded: in production only the signed-in admin may use it (this must
// never be a public fetch proxy), same-origin only, public http(s) hosts
// only (no localhost or private ranges, IPv4 or IPv6 — SSRF), every
// redirect hop re-validated before it is fetched, small batches, and a
// simple per-IP rate limit. Local dev stays open so the demo dashboard's
// checker keeps working without Supabase env.

const WINDOW_MS = 60_000
const MAX_PER_WINDOW = 120
const MAX_REDIRECTS = 5
const hits = new Map<string, number[]>()

function isPrivateV4(a: number, b: number, c: number): boolean {
  return (
    a === 0 || // "this host" / unspecified block
    a === 10 || // private
    a === 127 || // loopback
    (a === 100 && b >= 64 && b <= 127) || // CGNAT shared address space
    (a === 169 && b === 254) || // link-local (cloud metadata lives here)
    (a === 172 && b >= 16 && b <= 31) || // private
    (a === 192 && b === 0 && (c === 0 || c === 2)) || // IETF special / TEST-NET-1
    (a === 192 && b === 168) || // private
    (a === 198 && (b === 18 || b === 19)) || // benchmarking
    (a === 198 && b === 51 && c === 100) || // TEST-NET-2
    (a === 203 && b === 0 && c === 113) || // TEST-NET-3
    a >= 224 // multicast + reserved + broadcast
  )
}

function isPublicUrl(value: string): boolean {
  let url: URL
  try {
    url = new URL(value)
  } catch {
    return false
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return false
  if (url.username || url.password) return false
  // URL keeps the brackets on IPv6 hostnames: "[::1]".
  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, '')
  if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local') || host.endsWith('.internal')) {
    return false
  }

  const v4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/)
  if (v4) return !isPrivateV4(Number(v4[1]), Number(v4[2]), Number(v4[3]))

  if (host.includes(':')) {
    // IPv6 literal. Expand the first hextet for prefix checks; the URL
    // parser has already normalized the address (e.g. ::ffff:127.0.0.1
    // arrives as ::ffff:7f00:1).
    if (host === '::' || host === '::1') return false // unspecified / loopback
    const mapped = host.match(/^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/)
    if (mapped) {
      const hi = parseInt(mapped[1], 16)
      const lo = parseInt(mapped[2], 16)
      return !isPrivateV4(hi >> 8, hi & 0xff, lo >> 8)
    }
    const first = parseInt(host.split(':')[0] || '0', 16)
    if ((first & 0xfe00) === 0xfc00) return false // fc00::/7 unique-local
    if ((first & 0xffc0) === 0xfe80) return false // fe80::/10 link-local
    if ((first & 0xff00) === 0xff00) return false // ff00::/8 multicast
    if (host.startsWith('2001:db8:') || host === '2001:db8::') return false // documentation
    if ((first & 0xe000) !== 0x2000) return false // only global unicast 2000::/3
    return true
  }

  // Hostname: must look like a public DNS name (a dot, no bare intranet name).
  return host.includes('.')
}

type Probe = { status: number; finalUrl: string } | { blockedRedirect: true }

/**
 * Fetch following redirects manually so each hop is validated BEFORE the
 * request is made — with redirect:'follow' an internal target would already
 * have been hit by the time the final URL could be checked.
 */
async function probe(startUrl: string, method: 'HEAD' | 'GET'): Promise<Probe> {
  let current = startUrl
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const res = await fetch(current, {
      method,
      redirect: 'manual',
      signal: AbortSignal.timeout(8000),
      headers:
        method === 'GET'
          ? { 'user-agent': 'Mozilla/5.0 (compatible; DesignIndex Link Checker)', range: 'bytes=0-1023' }
          : { 'user-agent': 'DesignIndex Link Checker' },
    })
    const location = res.headers.get('location')
    // Drain/cancel so the socket is released promptly.
    await res.body?.cancel().catch(() => {})
    if (res.status >= 300 && res.status < 400 && location) {
      const next = new URL(location, current).toString()
      if (!isPublicUrl(next)) return { blockedRedirect: true }
      current = next
      continue
    }
    return { status: res.status, finalUrl: current }
  }
  return { status: 310, finalUrl: current } // too many redirects
}

async function requireAdmin(): Promise<NextResponse | null> {
  if (process.env.NODE_ENV !== 'production') return null
  if (!supabaseConfigured()) {
    return NextResponse.json(
      { error: 'Link checker is unavailable: admin auth is not configured.' },
      { status: 403 },
    )
  }
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  const email = user?.email?.toLowerCase()
  if (!email || !allowedEmails().includes(email)) {
    return NextResponse.json({ error: 'Sign in as the admin to run link checks.' }, { status: 401 })
  }
  return null
}

export async function POST(request: Request) {
  const origin = request.headers.get('origin')
  const host = request.headers.get('host')
  if (origin && host) {
    let originHost = ''
    try {
      originHost = new URL(origin).host
    } catch {
      return NextResponse.json({ error: 'Bad origin.' }, { status: 403 })
    }
    if (originHost !== host) {
      return NextResponse.json({ error: 'Cross-origin requests are not allowed.' }, { status: 403 })
    }
  }

  const denied = await requireAdmin()
  if (denied) return denied

  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'local'
  const now = Date.now()
  if (hits.size > 1000) {
    for (const [key, times] of hits) {
      if (times.every((t) => now - t >= WINDOW_MS)) hits.delete(key)
    }
  }
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS)
  if (recent.length >= MAX_PER_WINDOW) {
    return NextResponse.json({ error: 'Too many link checks. Wait a minute.' }, { status: 429 })
  }
  hits.set(ip, [...recent, now])

  const body = await request.json().catch(() => null)
  const urls: string[] = Array.isArray(body?.urls)
    ? body.urls.filter((u: unknown): u is string => typeof u === 'string').slice(0, 60)
    : []
  if (urls.length === 0) return NextResponse.json({ results: [] })

  const results = await Promise.all(
    urls.map(async (url) => {
      if (!isPublicUrl(url)) return { url, status: 'Broken', note: 'Blocked: not a public URL' }
      try {
        let result = await probe(url, 'HEAD')
        // Some sites refuse or bot-check HEAD — Figma even answers 404 to
        // HEAD while GET is 200 — so any of these gets a light GET retry
        // before the link is called broken.
        if (!('blockedRedirect' in result) && [401, 403, 404, 405, 406, 501].includes(result.status)) {
          result = await probe(url, 'GET')
        }
        if ('blockedRedirect' in result) return { url, status: 'Broken', note: 'Blocked redirect' }
        const redirected = result.finalUrl !== url
        const ok = result.status >= 200 && result.status < 300
        // 401/403/405/429 usually mean the site is alive but bot-checking
        // automated requests — that is not a broken link.
        const blocked = [401, 403, 405, 429].includes(result.status)
        return {
          url,
          status: ok ? (redirected ? 'Redirect' : 'OK') : blocked ? 'Blocked' : 'Broken',
          note: blocked
            ? `HTTP ${result.status} — site blocks automated checks`
            : `HTTP ${result.status}${redirected ? ` → ${new URL(result.finalUrl).hostname}` : ''}`,
          finalUrl: result.finalUrl,
        }
      } catch (err) {
        const name = err instanceof Error ? err.name : ''
        return { url, status: name === 'TimeoutError' ? 'Timeout' : 'Broken', note: name || 'Fetch failed' }
      }
    }),
  )
  return NextResponse.json({ results, checkedAt: new Date().toISOString() })
}
