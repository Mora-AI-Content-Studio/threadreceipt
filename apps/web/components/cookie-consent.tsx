'use client'

import { useEffect, useState } from 'react'
import { Button } from '@/components/arc/button/button'
import { type CookieConsentValue, readCookieConsent, writeCookieConsent } from '@/lib/cookie-consent'
import styles from './cookie-consent.module.css'

/** Asks once whether Google Analytics may set cookies. Hidden after a choice, and when no tag is configured. */
export function CookieConsent() {
  const [state, setState] = useState<'hidden' | 'closed' | 'open'>('hidden')

  useEffect(() => {
    if (readCookieConsent()) return
    setState('closed')
    const frame = requestAnimationFrame(() => setState('open'))
    return () => cancelAnimationFrame(frame)
  }, [])

  if (state === 'hidden') return null

  const choose = (value: CookieConsentValue) => {
    writeCookieConsent(value)
    setState('hidden')
  }

  return (
    <section aria-label="Cookie notice" className={`${styles.banner} ${state === 'open' ? styles.open : ''}`}>
      <p className={styles.text}>
        We use Google Analytics cookies to see how the site is used. Page views are also counted without cookies. Your
        pasted links are never sent to analytics.
      </p>
      <div className={styles.actions}>
        <Button variant="secondary" size="sm" onClick={() => choose('declined')}>
          Decline
        </Button>
        <Button variant="primary" size="sm" onClick={() => choose('accepted')}>
          Accept
        </Button>
      </div>
    </section>
  )
}
