import type { NextRequest } from 'next/server'
import { updateSession } from '@/lib/supabase/middleware'

// Next 16 proxy (formerly middleware). Scoped to the routes that read the
// Supabase session so public pages stay pure static/CDN with zero overhead.
export async function proxy(request: NextRequest) {
  return updateSession(request)
}

export const config = {
  matcher: ['/dashboard/:path*', '/auth/callback'],
}
