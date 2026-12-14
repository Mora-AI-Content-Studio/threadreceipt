'use client'

import { Button } from '@/components/arc/button/button'
import { setCookieConsent, useCookieConsent } from '@/lib/cookie-consent'
import styles from './cookie-consent.module.css'

/** Asks once whether Google Analytics may set cookies. Gone after a choice. */
export function CookieConsent() {
  if (useCookieConsent() !== 'unset') return null
  return (
    <section aria-label="Cookie notice" className={styles.banner}>
      <p className={styles.text}>
        We use Google Analytics cookies to see how the site is used. Page views are also counted without cookies. Your
        pasted links are never sent to analytics.
      </p>
      <div className={styles.actions}>
        <Button variant="secondary" size="sm" onClick={() => setCookieConsent('declined')}>
          Decline
        </Button>
        <Button variant="primary" size="sm" onClick={() => setCookieConsent('accepted')}>
          Accept
        </Button>
      </div>
    </section>
  )
}
