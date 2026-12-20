import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

// Refresh the Supabase auth session on dashboard requests. Without this the
// access token expires silently and the dashboard suddenly treats Mohit as
// signed out; Server Components cannot write the refreshed cookies back, so
// the refresh has to happen here (Supabase SSR pattern). No redirect logic:
// the dashboard page itself renders the sign-in card when unauthenticated.
export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return supabaseResponse
  }

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          )
        },
      },
    },
  )

  // getUser() validates the token with Supabase and refreshes it if needed;
  // the refreshed cookies ride back on supabaseResponse. Do not add logic
  // between createServerClient and this call (Supabase SSR guidance).
  await supabase.auth.getUser()

  return supabaseResponse
}
