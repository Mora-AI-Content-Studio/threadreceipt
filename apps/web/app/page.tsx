import { SquareTerminal } from 'lucide-react'
import Image from 'next/image'
import { REASONS } from 'threadreceipt'
import { SiteFooter } from '@/components/arc/blocks/site-footer/site-footer'
import { CodeBlock } from '@/components/arc/code-block/code-block'
import { ClaudeMark, McpMark } from '@/components/brand-marks'
import { Converter } from '@/components/converter'
import { Logo } from '@/components/logo'
import { ThemeToggle } from '@/components/theme-toggle'
import { convertUrl, SAMPLES } from '@/lib/convert'
import { liveConfigured } from '@/lib/live'
import { SITE_URL } from '@/lib/site'
import { STATUS_VIEW } from '@/lib/status'

// Structured data for search engines: what the tool is and where its source lives. Facts only, no ratings.
const STRUCTURED_DATA = JSON.stringify({
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'threadreceipt',
  url: SITE_URL,
  description:
    'Turn an X post or thread into Markdown or JSON for an agent, and see whether it is the whole source or what is missing.',
  applicationCategory: 'DeveloperApplication',
  operatingSystem: 'Any',
  isAccessibleForFree: true,
  license: 'https://opensource.org/licenses/MIT',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  sameAs: ['https://github.com/Mora-AI-Content-Studio/threadreceipt', 'https://www.npmjs.com/package/threadreceipt'],
}).replace(/</g, '\\u003c')

import styles from './page.module.css'

// Reads the live switch at request time, so turning LIVE_CONVERSION off and redeploying takes effect at once.
export const dynamic = 'force-dynamic'

const REPO = 'https://github.com/Mora-AI-Content-Studio/threadreceipt'

// A key, not a result: one cell per post, a dashed cell for a post that is missing, and the cells spelled out in words
// beside them so the row can't be read as something the visitor ran. Wording follows the README's status list.
const LABELS = [
  {
    status: 'complete',
    cells: ['on'],
    key: '1 of 1 post',
    text: 'The post came back whole. Only single posts can be complete.',
  },
  {
    status: 'partial',
    cells: ['on', 'on', 'gap'],
    key: '2 of 3 posts, 1 missing',
    text: 'Some posts are missing. The result lists which, and why.',
  },
  {
    status: 'unknown',
    cells: ['on', 'on', 'on', 'maybe'],
    key: '3 posts, maybe more',
    text: 'X search can miss replies, so a thread may be whole but cannot be proven whole.',
  },
  {
    status: 'unavailable',
    cells: ['gap'],
    key: 'No posts',
    text: 'Nothing came back. The result says why: deleted, protected or rate limited.',
  },
] as const

const CLI = `export X_BEARER_TOKEN=...
npx threadreceipt https://x.com/user/status/123`

const SKILL = `/plugin marketplace add Mora-AI-Content-Studio/threadreceipt
/plugin install threadreceipt@threadreceipt`

const MCP = `${SITE_URL}/api/mcp`

const CREDITS =
  'Prints from the Art Institute of Chicago, public domain (CC0), in two inks: The Shower (1894), Box Office (1893) and Print Fanciers (1892), by Félix Vallotton.'

export default async function Page() {
  const live = liveConfigured()
  const samples = SAMPLES.map(({ id, label, url, thread }) => ({ id, label, url, thread }))
  const reasonText = Object.fromEntries(REASONS.map((r) => [r.code, r.text]))
  // Open on the first sample's result. Samples replay a fixture recording, so this never calls X.
  const first = samples[0]
  const initial = first ? { sample: first, state: await convertUrl(first.url, first.thread) } : undefined
  return (
    <div className={styles.page}>
      {/* The bar is a page-colour sheet over the print, so the logo never sits on the picture. */}
      <header className={styles.top}>
        <div className={styles.bar}>
          <a href="/" className={styles.home} aria-label="threadreceipt, home">
            <Logo className={styles.logo} />
          </a>
          <nav className={styles.nav} aria-label="Sections">
            <a href="#statuses">Statuses</a>
            <a href="#use">Command line</a>
          </nav>
          <div className={styles.icons}>
            <a className={styles.iconButton} href={REPO} aria-label="threadreceipt on GitHub">
              <GithubMark />
            </a>
            <ThemeToggle className={styles.iconButton} />
          </div>
        </div>
      </header>

      <script
        type="application/ld+json"
        // biome-ignore lint/security/noDangerouslySetInnerHtml: static JSON-LD built from constants, '<' escaped
        dangerouslySetInnerHTML={{ __html: STRUCTURED_DATA }}
      />
      <main className={styles.main}>
        <Converter
          samples={samples}
          reasonText={reasonText}
          live={live}
          initial={initial}
          layout={{
            hero: styles.hero,
            panel: styles.panel,
            result: styles.result,
            heroArt: (
              <>
                <Image
                  className={styles.heroArt}
                  src="/prints/shower-black-yellow.webp"
                  alt=""
                  fill
                  priority
                  sizes="100vw"
                />
                <span className={styles.heroCredit}>The Shower, Félix Vallotton, 1894</span>
              </>
            ),
          }}
          intro={
            <>
              <h1 className={styles.title}>Turn an X post into Markdown</h1>
              <p className={styles.lede}>
                Paste a link to a post or thread. You get Markdown or JSON for your agent, with a status that says
                whether any posts are missing.
              </p>
            </>
          }
        />

        <div className={styles.column}>
          <p className={styles.note}>
            {live
              ? 'Posts are read through the official X API and nothing is stored. Post text is quoted word for word. Not affiliated with X.'
              : 'Live conversion is off right now, so only the samples convert. Nothing is stored. Post text is quoted word for word. Not affiliated with X.'}
          </p>

          <section id="statuses" className={styles.section} aria-labelledby="statuses-title">
            <h2 id="statuses-title">What the status means</h2>
            <p className={styles.sub}>
              Every result ends with one of these four statuses. When a thread search misses posts, most converters
              return what they found without saying so. threadreceipt lists what is missing.
            </p>
            <ul className={styles.labels}>
              {LABELS.map((l) => (
                <li key={l.status}>
                  <div className={styles.keyRow}>
                    <span className={styles.cells} data-status={l.status} aria-hidden="true">
                      {l.cells.map((c, i) => (
                        // biome-ignore lint/suspicious/noArrayIndexKey: fixed decorative row
                        <i key={i} data-cell={c} />
                      ))}
                    </span>
                    <span className={styles.keyText}>{l.key}</span>
                  </div>
                  <h3>{STATUS_VIEW[l.status].label}</h3>
                  <p>{l.text}</p>
                </li>
              ))}
            </ul>
            <figure className={styles.band}>
              <Image
                src="/prints/boxoffice-green-yellow.webp"
                alt="A crowd pressed against a barrier at a theatre box office, a woodcut printed in green on yellow"
                fill
                sizes="(max-width: 1180px) 100vw, 1140px"
              />
              <figcaption className={styles.credit}>Box Office, Félix Vallotton, 1893</figcaption>
            </figure>
          </section>

          <section id="use" className={styles.section} aria-labelledby="use-title">
            <h2 id="use-title">Run it from your terminal or your agent</h2>
            <p className={styles.sub}>
              The command line, the agent plugin and this site return the same result for the same link.
            </p>
            <div className={styles.ways}>
              <div className={styles.way}>
                <div>
                  <h3>
                    <SquareTerminal size={20} strokeWidth={1.75} aria-hidden="true" />
                    Command line
                  </h3>
                  <p>Node 22.12 or later and an X API token. X bills your account per request.</p>
                </div>
                <CodeBlock code={CLI} filename="Terminal" language="bash" />
              </div>
              <div className={styles.way}>
                <div>
                  <h3>
                    <ClaudeMark size={20} />
                    Claude Code plugin
                  </h3>
                  <p>Claude reads X links through threadreceipt and acts on each status.</p>
                </div>
                <CodeBlock code={SKILL} filename="Claude Code" language="text" />
              </div>
              <div className={styles.way}>
                <div>
                  <h3>
                    <McpMark size={20} />
                    Remote MCP
                  </h3>
                  <p>
                    Add this address to any MCP client, such as Claude Desktop, Cursor or VS Code. It has one tool,
                    read_post.
                  </p>
                </div>
                <CodeBlock code={MCP} filename="MCP server" language="text" />
              </div>
            </div>
          </section>

          <section className={styles.section} aria-labelledby="never-title">
            <h2 id="never-title">What it won&apos;t do</h2>
            <div className={styles.never}>
              <figure className={styles.neverArt}>
                <Image
                  src="/prints/fanciers-black-yellow.webp"
                  alt="Men in hats crowding a print dealer's window, a woodcut in black on yellow"
                  fill
                  sizes="(max-width: 860px) 100vw, 560px"
                />
                <figcaption className={styles.credit}>Print Fanciers, Félix Vallotton, 1892</figcaption>
              </figure>
              <ul>
                <li>Fill a missing post with generated text.</li>
                <li>Use session cookies or unofficial endpoints. It reads X only through the official API.</li>
                <li>Call a result complete when it can&apos;t check.</li>
              </ul>
            </div>
          </section>

          <p className={styles.credits}>{CREDITS}</p>
        </div>
      </main>

      <SiteFooter
        variant="minimal"
        className={styles.footer}
        brand={{ name: 'threadreceipt', href: '/', mark: <CellMark /> }}
        tagline="MIT licence. X content stays under X's terms."
        links={[
          { label: 'Statuses', href: '#statuses' },
          { label: 'Command line', href: '#use' },
          { label: 'GitHub', href: REPO, external: true },
        ]}
        legal={[]}
        socials={[]}
        newsletter={null}
        status={null}
      />
    </div>
  )
}

/** The cell t in ink, for the footer's brand row. */
function CellMark() {
  return (
    <svg className={styles.footMark} viewBox="0 0 64 64" aria-hidden="true" fill="currentColor">
      <path d="M18,16v-14h14v14zM2,32v-14h14v14zM18,32v-14h14v14zM34,32v-14h14v14zM18,48v-14h14v14zM18,64v-14h14v14zM34,64v-14h14v14z" />
    </svg>
  )
}

/** GitHub's mark, drawn inline because the icon set has no brand icons. */
function GithubMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 .5a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2c-3.3.7-4-1.6-4-1.6-.6-1.4-1.4-1.8-1.4-1.8-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.7-1.6-2.7-.3-5.5-1.3-5.5-6 0-1.2.5-2.3 1.2-3.1-.1-.4-.5-1.6.1-3.2 0 0 1-.3 3.3 1.2a11.5 11.5 0 0 1 6 0C17.3 4.7 18.3 5 18.3 5c.7 1.6.2 2.8.1 3.2.8.8 1.2 1.9 1.2 3.1 0 4.7-2.8 5.7-5.5 6 .4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A12 12 0 0 0 12 .5z" />
    </svg>
  )
}
