'use client'

import Script from 'next/script'
import { useCookieConsent } from '@/lib/cookie-consent'

/** Loads Google Analytics 4 only after the visitor accepts cookies. Nothing from Google loads before that. */
export function GoogleAnalytics({ measurementId }: { measurementId: string }) {
  if (useCookieConsent() !== 'accepted') return null
  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${measurementId}`} strategy="afterInteractive" />
      <Script id="google-analytics" strategy="afterInteractive">
        {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${measurementId}');`}
      </Script>
    </>
  )
}
