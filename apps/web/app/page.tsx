import { REASONS } from 'threadreceipt'
import { Converter } from '@/components/converter'
import { ThemeToggle } from '@/components/theme-toggle'
import { SAMPLES } from '@/lib/convert'
import styles from './page.module.css'

// Reads the live switch at request time, so turning LIVE_CONVERSION off and redeploying takes effect at once.
export const dynamic = 'force-dynamic'

export default function Page() {
  const live = process.env.LIVE_CONVERSION === 'on' && Boolean(process.env.X_BEARER_TOKEN?.trim())
  const samples = SAMPLES.map(({ id, label, url, thread }) => ({ id, label, url, thread }))
  const reasonText = Object.fromEntries(REASONS.map((r) => [r.code, r.text]))
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <span className={styles.name}>threadreceipt</span>
        <ThemeToggle />
      </header>
      <main className={styles.main}>
        <div className={styles.intro}>
          <h1 className={styles.title}>Turn an X post into Markdown your agent can trust</h1>
          <p className={styles.lede}>
            Every result says whether it is the whole source. When something is missing, it says what and why.
          </p>
        </div>
        <Converter samples={samples} reasonText={reasonText} live={live} />
      </main>
      <footer className={styles.footer}>
        <p>
          {live
            ? 'Posts are read through the official X API and nothing is stored. Post text is quoted word for word. Not affiliated with X.'
            : 'This preview converts synthetic samples only and stores nothing. Post text is quoted word for word. Not affiliated with X.'}
        </p>
      </footer>
    </div>
  )
}
