import type { Metadata } from 'next'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeaderData } from '@/components/site-header-data'

export const metadata: Metadata = {
  title: 'Privacy — DesignIndex',
  description: 'How DesignIndex handles your data: no accounts, no ads, minimal analytics.',
  alternates: { canonical: '/privacy' },
}

const sections: Array<[string, string]> = [
  [
    'No accounts',
    'You can browse the whole index without signing up. We do not ask for your name, email or payment details to use the site.',
  ],
  [
    'Analytics',
    'We use privacy-friendly, aggregate analytics to understand which categories and tools people find useful. It does not build advertising profiles and we do not sell data.',
  ],
  [
    'Tool icons',
    'Card icons are loaded from Google’s favicon service using the tool’s domain name. That request goes to Google, not to the tool itself.',
  ],
  [
    'External links',
    'Most cards link to third-party websites. Their privacy policies apply once you leave DesignIndex, so check them before signing up anywhere.',
  ],
  [
    'Submissions',
    'If you email us a tool submission, we keep that email only to review the listing and reply to you.',
  ],
  [
    'Contact',
    'Questions about privacy: hello@designindex.studio.',
  ],
]

export default function PrivacyPage() {
  return (
    <>
      <SiteHeaderData />
      <main id="main" tabIndex={-1} className="mx-auto flex max-w-3xl flex-col gap-8 px-4 py-12 focus:outline-none md:px-6 md:py-16">
        <h1 className="text-balance text-3xl font-semibold leading-tight tracking-tight md:text-4xl">Privacy</h1>
        <div className="flex flex-col gap-6">
          {sections.map(([title, body]) => (
            <section key={title} className="flex flex-col gap-1.5">
              <h2 className="text-lg font-semibold leading-tight tracking-tight">{title}</h2>
              <p className="leading-relaxed text-muted-foreground">{body}</p>
            </section>
          ))}
        </div>
      </main>
      <SiteFooter />
    </>
  )
}
