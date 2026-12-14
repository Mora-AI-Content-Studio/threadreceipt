import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import localFont from 'next/font/local'
import type { ReactNode } from 'react'
import '@/components/arc/foundation.css'
import './theme.css'
import './globals.css'
import { GoogleAnalytics } from '@/components/analytics/google-analytics'
import { CookieConsent } from '@/components/cookie-consent'
import { GA_MEASUREMENT_ID } from '@/lib/analytics'
import { AUTHOR, SITE_DESCRIPTION, SITE_NAME, SITE_URL } from '@/lib/site'

// Valley Sans (SIL Open Font Licence), the brand face for headlines and text. See threadreceipt-brand/brand.json.
const valley = localFont({
  src: [
    { path: './fonts/valley-sans-400.woff2', weight: '400', style: 'normal' },
    { path: './fonts/valley-sans-700.woff2', weight: '700', style: 'normal' },
  ],
  variable: '--font-valley',
  display: 'swap',
})

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'threadreceipt: X (Twitter) posts and threads to Markdown, with an honest status',
    template: '%s · threadreceipt',
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  authors: [{ name: AUTHOR.name, url: AUTHOR.url }],
  creator: AUTHOR.name,
  // The same page as Markdown, for agents (also served for `/` with Accept: text/markdown).
  alternates: { canonical: '/', types: { 'text/markdown': '/index.md' } },
  openGraph: {
    type: 'website',
    url: '/',
    siteName: 'threadreceipt',
    title: 'threadreceipt: a receipt for every thread',
    description: SITE_DESCRIPTION,
  },
  twitter: {
    card: 'summary_large_image',
    title: 'threadreceipt: a receipt for every thread',
    description: SITE_DESCRIPTION,
  },
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#fffaea' },
    { media: '(prefers-color-scheme: dark)', color: '#000000' },
  ],
}

// Applies the saved or system theme before first paint. Static string, no user input.
const THEME_SCRIPT = `try{var t=localStorage.getItem('theme');if(t!=='light'&&t!=='dark'){t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}document.documentElement.dataset.theme=t}catch(e){}`

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-accent="brand" className={valley.variable} suppressHydrationWarning>
      <head>
        {/* biome-ignore lint/security/noDangerouslySetInnerHtml: constant theme script, no user input */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        {children}
        {/* Vercel Web Analytics: cookieless page views. The site keeps no pasted links in its URLs, so nothing to redact. */}
        <Analytics />
        {GA_MEASUREMENT_ID ? (
          <>
            <GoogleAnalytics measurementId={GA_MEASUREMENT_ID} />
            <CookieConsent />
          </>
        ) : null}
      </body>
    </html>
  )
}
