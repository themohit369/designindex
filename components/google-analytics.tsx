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

let scriptScheduled = false

// Queue events into dataLayer immediately, but fetch the gtag.js payload
// only when the browser is idle, so analytics never competes with first
// paint / hydration. Queued events flush in order once the script arrives.
function ensureGtag() {
  if (!window.gtag) {
    window.dataLayer = window.dataLayer ?? []
    window.gtag = (...args: unknown[]) => {
      window.dataLayer!.push(args)
    }
    window.gtag('js', new Date())
    window.gtag('config', GA_ID, { send_page_view: false })
  }
  if (!scriptScheduled) {
    scriptScheduled = true
    const load = () => {
      const script = document.createElement('script')
      script.async = true
      script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`
      document.head.appendChild(script)
    }
    if (typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(load, { timeout: 3000 })
    } else {
      window.setTimeout(load, 1500)
    }
  }
}

// Google Analytics 4. Loads only when NEXT_PUBLIC_GA_ID is set (Vercel env
// or .env.local) and never on the dashboard itself.
export function GoogleAnalytics() {
  const pathname = usePathname()

  useEffect(() => {
    if (!GA_ID || pathname.startsWith('/dashboard')) return
    ensureGtag()
    window.gtag!('event', 'page_view', { page_path: pathname })
  }, [pathname])

  // Delegated click events: any link carrying data-ga-event reports that
  // event (e.g. the footer's "Submit a tool" mailto -> submit_tool_click).
  // The link itself is untouched; this only measures it.
  useEffect(() => {
    if (!GA_ID) return
    function onClick(event: MouseEvent) {
      if (window.location.pathname.startsWith('/dashboard')) return
      const target = (event.target as HTMLElement).closest<HTMLElement>('[data-ga-event]')
      const name = target?.dataset.gaEvent
      if (!name) return
      ensureGtag()
      window.gtag!('event', name, { page_path: window.location.pathname })
    }
    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [])

  return null
}
