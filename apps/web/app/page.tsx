import { REASONS } from 'social-ingest'
import { Converter } from '@/components/converter'
import { ThemeToggle } from '@/components/theme-toggle'
import { SAMPLES } from '@/lib/convert'
import styles from './page.module.css'

export default function Page() {
  const samples = SAMPLES.map(({ id, label, url, thread }) => ({ id, label, url, thread }))
  const reasonText = Object.fromEntries(REASONS.map((r) => [r.code, r.text]))
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <span className={styles.name}>social-ingest</span>
        <ThemeToggle />
      </header>
      <main className={styles.main}>
        <div className={styles.intro}>
          <h1 className={styles.title}>Turn an X post into Markdown your agent can trust</h1>
          <p className={styles.lede}>
            Every result says whether it is the whole source. When something is missing, it says what and why.
          </p>
        </div>
        <Converter samples={samples} reasonText={reasonText} />
      </main>
      <footer className={styles.footer}>
        <p>
          This preview converts synthetic samples only and stores nothing. Post text is shown as quoted data. Not
          affiliated with X.
        </p>
      </footer>
    </div>
  )
}
