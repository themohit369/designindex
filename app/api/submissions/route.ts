import { NextResponse } from 'next/server'
import { createClient as createAnonClient } from '@supabase/supabase-js'
import { getCategories, getTools } from '@/lib/cms'
import { isDuplicate, validateSubmission } from '@/lib/submissions'

// Public tool submissions. The form posts here instead of a mailto: the
// row lands in Supabase `tool_submissions` as pending, and the dashboard
// Submissions tab is where Mohit approves or rejects it.
//
// Guarded like the link checker: same-origin only, small per-IP rate
// limit, honeypot field, full server-side validation, duplicate check
// against the live index. The insert uses a plain anon client (no user
// session), so RLS sees the anon role and only allows pending inserts —
// even when the admin himself submits while signed in.

const WINDOW_MS = 10 * 60_000
const MAX_PER_WINDOW = 5
const hits = new Map<string, number[]>()

function rateLimited(ip: string): boolean {
  const now = Date.now()
  if (hits.size > 1000) {
    for (const [key, times] of hits) {
      if (times.every((t) => now - t >= WINDOW_MS)) hits.delete(key)
    }
  }
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS)
  if (recent.length >= MAX_PER_WINDOW) return true
  hits.set(ip, [...recent, now])
  return false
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

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'Invalid submission.' }, { status: 400 })
  }

  // Honeypot: real users never see or fill this field. Bots get a fake
  // success so they do not learn to work around it.
  if (typeof body.company === 'string' && body.company.trim() !== '') {
    return NextResponse.json({ ok: true }, { status: 201 })
  }

  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'local'
  if (rateLimited(ip)) {
    return NextResponse.json(
      { error: 'Too many submissions from here. Wait a few minutes and try again.' },
      { status: 429 },
    )
  }

  const [categories, tools] = await Promise.all([getCategories(), getTools()])
  const result = validateSubmission(body, categories.map((c) => c.slug))
  if (!result.ok) {
    return NextResponse.json(
      { error: 'Check the highlighted fields.', fieldErrors: result.errors },
      { status: 400 },
    )
  }
  const value = result.value

  if (isDuplicate(value, tools)) {
    return NextResponse.json(
      {
        error: 'This tool looks like it is already in the index. Search for it on the home page.',
        code: 'duplicate',
      },
      { status: 409 },
    )
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !anonKey) {
    return NextResponse.json(
      { error: 'Submissions are not open yet. Please try again later.', code: 'setup_required' },
      { status: 503 },
    )
  }

  const supabase = createAnonClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const { error } = await supabase.from('tool_submissions').insert({
    name: value.name,
    url: value.url,
    category: value.category,
    pricing: value.pricing,
    tagline: value.tagline,
    description: value.description || null,
    submitter_email: value.submitterEmail || null,
    tags: value.tags || null,
    status: 'pending',
  })

  if (error) {
    // Table not created yet (42P01 / PostgREST schema cache miss): tell
    // the user plainly instead of a raw database error. The SQL to run
    // is in supabase/tool-submissions.sql.
    if (error.code === '42P01' || error.code === 'PGRST205' || /tool_submissions/.test(error.message)) {
      return NextResponse.json(
        { error: 'Submissions are not open yet. Please try again later.', code: 'setup_required' },
        { status: 503 },
      )
    }
    return NextResponse.json(
      { error: 'Could not save your submission. Please try again.' },
      { status: 502 },
    )
  }

  return NextResponse.json({ ok: true }, { status: 201 })
}
