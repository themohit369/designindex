import type { Metadata } from 'next'
import { Dashboard } from '@/components/dashboard'
import { getCategories, getTools } from '@/lib/cms'
import { allowedEmails, createClient, supabaseConfigured } from '@/lib/supabase/server'

export const metadata: Metadata = {
  title: 'Dashboard — DesignIndex',
  robots: { index: false, follow: false },
}

export default async function DashboardPage() {
  const [tools, categories] = await Promise.all([getTools(), getCategories()])
  // Demo mode is a local-dev convenience only. In production, missing
  // Supabase env locks the dashboard instead of falling back to the demo
  // login — Mohit's Google sign-in path (env present) is untouched.
  let auth: { mode: 'supabase' | 'demo' | 'locked'; email: string | null; allowed: boolean } = {
    mode: process.env.NODE_ENV === 'production' ? 'locked' : 'demo',
    email: null,
    allowed: false,
  }
  if (supabaseConfigured()) {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    const email = user?.email?.toLowerCase() ?? null
    auth = { mode: 'supabase', email, allowed: Boolean(email && allowedEmails().includes(email)) }
  }
  return (
    <Dashboard
      initialTools={tools}
      initialCategories={categories}
      gaId={process.env.NEXT_PUBLIC_GA_ID ?? null}
      auth={auth}
    />
  )
}
