'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'

declare global {
  interface Window {
    dataLayer?: unknown[]
    gtag?: (...args: unknown[]) => void
  }
}

const GA_ID = process.env.NEXT_PUBLIC_GA_ID

// Google Analytics 4. Loads only when NEXT_PUBLIC_GA_ID is set (Vercel env
// or .env.local) and never on the dashboard itself.
export function GoogleAnalytics() {
  const pathname = usePathname()

  useEffect(() => {
    if (!GA_ID || pathname.startsWith('/dashboard')) return
    if (!window.gtag) {
      const script = document.createElement('script')
      script.async = true
      script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`
      document.head.appendChild(script)
      window.dataLayer = window.dataLayer ?? []
      window.gtag = (...args: unknown[]) => {
        window.dataLayer!.push(args)
      }
      window.gtag('js', new Date())
      window.gtag('config', GA_ID, { send_page_view: false })
    }
    window.gtag('event', 'page_view', { page_path: pathname })
  }, [pathname])

  return null
}
