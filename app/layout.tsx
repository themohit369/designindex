import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import { GoogleAnalytics } from '@/components/google-analytics'
import './globals.css'

const _geist = Geist({ subsets: ['latin'] })
const _geistMono = Geist_Mono({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'DesignIndex — The curated toolbox for designers',
  description:
    'Over 1,355 hand-picked tools and resources for designers across 28 categories: design apps, AI, inspiration, UX, typography, color, icons, mockups, motion, web builders, SEO, learning and more.',
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'https://designindex.studio'),
  alternates: { canonical: '/' },
  openGraph: {
    title: 'DesignIndex — The curated toolbox for designers',
    description:
      'Over 1,355 hand-picked tools and resources for designers across 28 categories.',
    siteName: 'DesignIndex',
    type: 'website',
  },
  twitter: { card: 'summary_large_image' },
  icons: {
    icon: [
      { url: '/icon-light-32x32.png', media: '(prefers-color-scheme: light)' },
      { url: '/icon-dark-32x32.png', media: '(prefers-color-scheme: dark)' },
      { url: '/icon.svg', type: 'image/svg+xml' },
    ],
    apple: '/apple-icon.png',
  },
}

export const viewport: Viewport = {
  colorScheme: 'light dark',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#0a0a0a' },
  ],
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className="bg-background" suppressHydrationWarning>
      <head>
        {/*
          Set the theme before first paint: saved choice, else system.
          The choice is stored in localStorage AND a cookie, and either one
          restores it — so clearing site data in one store, or a browser
          that drops localStorage, no longer resets the theme on refresh.
          The inline background/color-scheme stop a white flash before the
          stylesheet arrives (visible in dev, where CSS loads late).
        */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem('designindex-theme');if(t!=='dark'&&t!=='light'){var m=document.cookie.match(/(?:^|; )designindex-theme=(dark|light)/);t=m?m[1]:null;if(t)localStorage.setItem('designindex-theme',t)}var d=t?t==='dark':matchMedia('(prefers-color-scheme: dark)').matches;var r=document.documentElement;r.classList.toggle('dark',d);r.style.colorScheme=d?'dark':'light';r.style.backgroundColor=d?'#0a0a0a':'#ffffff';if(t){var c=d?'#0a0a0a':'#ffffff';document.querySelectorAll('meta[name="theme-color"]').forEach(function(el){el.setAttribute('content',c)})}}catch(e){}`,
          }}
        />
      </head>
      <body className="font-sans antialiased">
        {children}
        {process.env.VERCEL === '1' && <Analytics />}
        <GoogleAnalytics />
      </body>
    </html>
  )
}
