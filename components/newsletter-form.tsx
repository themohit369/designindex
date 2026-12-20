'use client'

import { useEffect, useRef } from 'react'

const BEEHIIV_FORM_ID = '87c01ff3-b2d4-47f5-8787-3210e1528f90'

export function NewsletterForm() {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container || container.dataset.beehiivLoaded === 'true') return
    container.dataset.beehiivLoaded = 'true'

    const script = document.createElement('script')
    script.async = true
    script.src = 'https://subscribe-forms.beehiiv.com/v3/loader.js'
    script.dataset.beehiivForm = BEEHIIV_FORM_ID
    container.appendChild(script)
  }, [])

  return (
    <div
      ref={containerRef}
      className="w-full max-w-sm shrink-0 [&_iframe]:block [&_iframe]:w-full"
    />
  )
}
