'use client'

import { CircleAlert, CircleCheck, Clock, Download, Gauge, Info, Link2, Link2Off } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import dynamic from 'next/dynamic'
import { type ReactNode, type RefObject, startTransition, useActionState, useEffect, useRef, useState } from 'react'
import type { Block, IngestResult, Item, Media } from 'threadreceipt'
import { convert } from '@/app/actions'
import { Alert } from '@/components/arc/alert/alert'
import { Button } from '@/components/arc/button/button'
import { CodeBlock } from '@/components/arc/code-block/code-block'
import { EmptyState } from '@/components/arc/empty-state/empty-state'
import { Input } from '@/components/arc/input/input'
import { motionTokens } from '@/components/arc/lib/motion-tokens'
import SegmentedControl from '@/components/arc/segmented-control/segmented-control'
import { Skeleton } from '@/components/arc/skeleton/skeleton'
import { TextShimmer } from '@/components/arc/text-shimmer/text-shimmer'
import { TocProgress, type TocProgressItem } from '@/components/arc/toc-progress/toc-progress'
import { XMark } from '@/components/brand-marks'
import { PrintMark } from '@/components/print-mark'
import { resultCells, StatusCells } from '@/components/status-cells'
import type { ConvertState } from '@/lib/convert'
import { pill, type Row, receipt } from '@/lib/receipt'
import { fileBase } from '@/lib/status'
import styles from './converter.module.css'

/** The field shows links without their scheme, the way the https:// prefix beside it implies. */
function stripScheme(value: string): string {
  return value.replace(/^\s*https?:\/\//i, '')
}

function withScheme(shown: string): string {
  const trimmed = shown.trim()
  return !trimmed || /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
}

// An x.com or twitter.com link inside pasted text, with or without its scheme. Whether it is a post is core's call.
const X_LINK = /(?:https?:\/\/)?(?:(?:www|mobile)\.)?(?:x|twitter)\.com\/[^\s<>"'`)\]]+/i

/** The X link in pasted text, without scheme, tracking query (?s=20&t=…) or fragment; null if there is none. */
function findXLink(text: string): string | null {
  const match = X_LINK.exec(text)
  if (!match) return null
  return stripScheme(match[0])
    .replace(/[?#].*$/, '')
    .replace(/[.,;:!]+$/, '')
}

// The JSON view only renders after someone picks it, so its code loads then, not with the page.
const JsonViewer = dynamic(() => import('@/components/arc/json-viewer/json-viewer').then((m) => m.JsonViewer), {
  loading: () => <Skeleton label="Loading JSON" lines={6} />,
})

type Example = { url: string; thread: boolean }
type ReasonText = Record<string, string>

function download(name: string, text: string, type: string) {
  const href = URL.createObjectURL(new Blob([text], { type }))
  const a = document.createElement('a')
  a.href = href
  a.download = name
  a.click()
  URL.revokeObjectURL(href)
}

/** Classes the page supplies for the hero it places the form in, so the form sits on the print and the result below it. */
type Layout = { hero?: string; heroArt: ReactNode; panel?: string; result?: string }

export function Converter({
  example,
  reasonText,
  live,
  agentLinks,
  intro,
  layout,
}: {
  /** The synthetic post behind "Try an example". It replays a recording and never calls X. */
  example: Example
  reasonText: ReasonText
  live: boolean
  /** The site's address and whether its link swap converts live posts (samples always convert), for "Copy agent link". */
  agentLinks: { site: string; live: boolean }
  intro: ReactNode
  layout: Layout
}) {
  const [state, dispatch, pending] = useActionState<ConvertState, FormData>(convert, { kind: 'idle' })
  const [url, setUrl] = useState('')
  const [thread, setThread] = useState(false)
  // While a new result loads, the region keeps the old one's height, so the page below it doesn't jump up and back.
  const [hold, setHold] = useState<number | undefined>(undefined)
  const resultRef = useRef<HTMLElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  // "Read the thread" asked for a new, usually longer result: it lands with its header at the top of the window.
  const landTop = useRef(false)
  const reduced = useReducedMotion() ?? false

  function submit(shown: string, nextThread: boolean) {
    // The field shows the link without its scheme (the https:// prefix is drawn beside it), so add it back to send.
    const form = new FormData()
    form.set('url', withScheme(shown))
    if (nextThread) form.set('thread', 'on')
    landTop.current = nextThread
    const region = resultRef.current
    if (region && region.getBoundingClientRect().top < 0) {
      // Pressed from inside a result the reader has scrolled into ("Read the thread" under a long post): go to the
      // top of the region now, where the loading state shows, rather than leave the reader in the old text's place.
      // 'instant': the page's smooth scrolling would be cut short as the old result gives way to the loading state.
      region.scrollIntoView({ block: 'start', behavior: 'instant' })
      setHold(undefined)
    } else {
      // Otherwise the page stays where it is: Convert shows it is working, and the region keeps its height so the page
      // below doesn't jump. The result is brought into view when it arrives.
      setHold(region?.offsetHeight || undefined)
    }
    startTransition(() => dispatch(form))
  }

  // When the result arrives, bring its header into view (unless it already is) and move focus to it, so keyboard and
  // screen-reader users land on it too. A link that doesn't parse stays put, with its error under the field.
  const settled = !pending && state.kind !== 'idle'
  const inputError = state.kind === 'input-error'
  useEffect(() => {
    if (!settled) return
    setHold(undefined)
    if (inputError) {
      inputRef.current?.focus()
      return
    }
    const region = resultRef.current
    if (region) {
      const rect = region.getBoundingClientRect()
      const behavior = reduced ? 'auto' : 'smooth'
      // A result taller than most of the window, or one that starts above it, lands with its header at the top. A
      // short one scrolls only until it is all in view ('nearest'), which often leaves the field visible too.
      const top = landTop.current
      landTop.current = false
      if (top || rect.top < 0 || (rect.height > window.innerHeight * 0.75 && rect.top > 24))
        region.scrollIntoView({ behavior, block: 'start' })
      else if (rect.bottom > window.innerHeight) region.scrollIntoView({ behavior, block: 'nearest' })
    }
    headingRef.current?.focus({ preventScroll: true })
  }, [settled, inputError, reduced])

  return (
    <>
      <div className={layout.hero}>
        {layout.heroArt}
        <div className={layout.panel}>
          {intro}
          <form
            className={styles.form}
            onSubmit={(event) => {
              event.preventDefault()
              setThread(false)
              submit(url, false)
            }}
          >
            <div className={styles.group}>
              <span className={styles.groupLead} aria-hidden="true">
                <XMark size={16} />
                <span className={styles.groupPrefix}>https://</span>
              </span>
              <Input
                ref={inputRef}
                className={styles.groupInput}
                label="X post link"
                name="url"
                type="text"
                inputMode="url"
                autoComplete="off"
                spellCheck={false}
                placeholder="x.com/user/status/123"
                value={url}
                maxLength={2048}
                onChange={(event) => setUrl(stripScheme(event.target.value))}
                onPaste={(event) => {
                  // A paste often carries more than the link ("Look at this https://x.com/…?s=20"), so keep just the
                  // X link when there is one. Anything else pastes as usual and core parsing reports what's wrong.
                  const link = findXLink(event.clipboardData?.getData('text') ?? '')
                  if (!link) return
                  event.preventDefault()
                  setUrl(link)
                }}
                error={state.kind === 'input-error' ? state.message : undefined}
              />
              <Button className={styles.groupButton} type="submit" loading={pending}>
                Convert
              </Button>
            </div>
          </form>
          <p className={styles.example}>
            No link handy?{' '}
            <button
              type="button"
              className={styles.textLink}
              onClick={() => {
                setUrl(stripScheme(example.url))
                setThread(example.thread)
                submit(example.url, example.thread)
              }}
            >
              Try an example
            </button>
          </p>
        </div>
      </div>

      <section
        ref={resultRef}
        id="result"
        className={[styles.result, layout.result].filter(Boolean).join(' ')}
        aria-label="Result"
        aria-busy={pending}
        style={pending && hold ? { minHeight: hold } : undefined}
      >
        {pending ? (
          <div className={styles.column}>
            <div className={styles.sheet}>
              <h2 id="result-heading" ref={headingRef} tabIndex={-1} className={styles.srOnly}>
                Result
              </h2>
              <TextShimmer as="p" className={styles.working}>
                {thread ? 'Reading the thread…' : 'Reading the post…'}
              </TextShimmer>
              <Skeleton avatar lines={5} label="Loading the result" />
            </div>
          </div>
        ) : (
          <ResultView
            state={state}
            reasonText={reasonText}
            live={live}
            thread={thread}
            agentLinks={agentLinks}
            headingRef={headingRef}
            onRetry={() => submit(url, thread)}
            onThread={(link) => {
              setThread(true)
              submit(link, true)
            }}
          />
        )}
      </section>
    </>
  )
}

/** The region's heading: hidden for the states that carry their own title, the article title for an article. */
function ResultHeading({
  headingRef,
  children,
}: {
  headingRef: RefObject<HTMLHeadingElement | null>
  children: string
}) {
  return (
    <h2 id="result-heading" ref={headingRef} tabIndex={-1} className={styles.srOnly}>
      {children}
    </h2>
  )
}

function ResultView({
  state,
  reasonText,
  live,
  thread,
  agentLinks,
  headingRef,
  onRetry,
  onThread,
}: {
  state: ConvertState
  reasonText: ReasonText
  live: boolean
  thread: boolean
  agentLinks: { site: string; live: boolean }
  headingRef: RefObject<HTMLHeadingElement | null>
  onRetry: () => void
  onThread: (link: string) => void
}) {
  const cliLink = (
    <a className={styles.link} href="#use">
      Use the plugin or the command line
    </a>
  )
  if (state.kind === 'idle' || state.kind === 'input-error') return null
  if (state.kind !== 'result') {
    return (
      <div className={styles.column}>
        <div className={styles.sheet}>
          <ResultHeading headingRef={headingRef}>Result</ResultHeading>
          {state.kind === 'live-off' ? (
            <EmptyState
              icon={<Link2Off size={24} strokeWidth={1.75} />}
              title="Live conversion is off right now"
              description={`Post ${state.id} is a valid link, but this site isn't converting real posts right now. The example still works, and the plugin and command line convert any public post for free, with no X account.`}
              action={cliLink}
            />
          ) : state.kind === 'budget-used' ? (
            <EmptyState
              icon={<Gauge size={24} strokeWidth={1.75} />}
              title="This site's free conversions are used up"
              description="This site has a small, fixed monthly budget for X API calls, and it has been spent. The example still works, and the plugin and command line convert any public post for free, with no X account."
              action={cliLink}
            />
          ) : state.kind === 'rate-limited' ? (
            <EmptyState
              icon={<Clock size={24} strokeWidth={1.75} />}
              title="Too many conversions from your connection"
              description="Wait a minute, then try again. The limit keeps the free budget available for everyone."
            />
          ) : (
            <Alert tone="danger" title="Something went wrong on our side">
              The conversion failed before it reached X. Try again, or try the example.
            </Alert>
          )}
        </div>
      </div>
    )
  }

  const { result, markdown, json, sample } = state
  // X failed or limited the request: nothing was retrieved this time, but trying again may work.
  const transient =
    result.status === 'unavailable' &&
    result.reasons.some((r) => r === 'upstream_error' || r === 'rate_limited' || r === 'third_party_failed')
  const viaFx = result.provenance.retrievedFrom === 'fxtwitter'
  const origin = sample
    ? 'Example post'
    : live
      ? viaFx
        ? 'Live, through FxTwitter'
        : 'Live from X'
      : 'From a recording'
  if (!result.items.length) {
    return (
      <div className={styles.column}>
        <div className={styles.sheet}>
          <ResultHeading headingRef={headingRef}>Result</ResultHeading>
          {/* Unavailable in the brand's ink: a dashed cell for the post that didn't come back, never red. */}
          <div className={styles.emptyHead}>
            <div className={styles.status} role="status" data-status="unavailable">
              <StatusCells status="unavailable" cells={['gap']} size={14} />
              <span className={styles.statusWord}>Unavailable</span>
              <span className={styles.statusCount}>No posts</span>
            </div>
            <span className={styles.muted}>{origin}</span>
          </div>
          <Alert tone="info" title={transient ? 'Nothing came back this time' : 'Nothing could be retrieved'}>
            {result.reasons.map((code) => reasonText[code] ?? code).join(' ')}
            {transient ? (
              <span className={styles.retry}>
                <Button variant="secondary" size="sm" onClick={onRetry}>
                  Try again
                </Button>
              </span>
            ) : null}
          </Alert>
        </div>
      </div>
    )
  }

  return (
    <Document
      result={result}
      markdown={markdown}
      json={json}
      origin={origin}
      reasonText={reasonText}
      agentLink={agentLinkFor(result, agentLinks, sample !== null)}
      headingRef={headingRef}
      canThread={state.threadable && !thread && result.scope === 'post' && result.kind === 'post'}
      onThread={() => onThread(state.url)}
    />
  )
}

/** The link-swap address an agent can fetch for this result, or null when the swap wouldn't answer for it here. */
function agentLinkFor(result: IngestResult, agentLinks: { site: string; live: boolean }, sample: boolean) {
  if (!sample && !agentLinks.live) return null
  const canonical = result.source.canonicalUrl
  if (!canonical || !result.source.id) return null
  try {
    const path = new URL(canonical).pathname
    if (!/^\/[^/]+\/status\/\d+$/.test(path)) return null
    return `${agentLinks.site}${path}${result.scope === 'thread' ? '?thread=1' : ''}`
  } catch {
    return null
  }
}

type View = 'read' | 'md' | 'json'

/** Ids for the article's headings and the thread's posts, so the contents list, links and screen readers can reach them. */
function outline(result: IngestResult): { items: TocProgressItem[]; headingIds: Map<number, string> } {
  const headingIds = new Map<number, string>()
  const first = result.items[0]
  if (result.items.length > 1) {
    const items = result.items.map((item, i) => ({ id: `post-${i + 1}`, label: postLabel(item, i) }))
    return { items: result.items.length > 3 ? items : [], headingIds }
  }
  const items: TocProgressItem[] = []
  if (first?.article) {
    first.blocks.forEach((b, i) => {
      if (b.type !== 'heading') return
      const id = `section-${items.length + 1}`
      headingIds.set(i, id)
      items.push({ id, label: b.text })
    })
  }
  return { items: items.length >= 4 ? items : [], headingIds }
}

/** A thread post's entry in the contents: its first words, cut at a word (authors often number their posts). */
function postLabel(item: Item, i: number): string {
  const first = item.blocks.find((b) => b.type !== 'media')
  const text = first && 'text' in first ? first.text.replace(/\s+/g, ' ').trim() : ''
  if (!text) return `Post ${i + 1}`
  const cut = text.length > 56 ? `${text.slice(0, 56).replace(/\s+\S*$/, '')}…` : text
  return cut
}

function Document({
  result,
  markdown,
  json,
  origin,
  reasonText,
  agentLink,
  headingRef,
  canThread,
  onThread,
}: {
  result: IngestResult
  markdown: string
  json: string
  origin: string
  reasonText: ReasonText
  agentLink: string | null
  headingRef: RefObject<HTMLHeadingElement | null>
  canThread: boolean
  onThread: () => void
}) {
  const reduced = useReducedMotion() ?? false
  const [view, setView] = useState<View>('read')
  const rows = receipt(result, reasonText)
  const status = pill(result, rows)
  const first = result.items[0] as Item
  const base = fileBase(result)
  const multi = result.items.length > 1
  const kind = result.kind === 'article' ? 'Article' : multi ? 'Thread' : 'Post'
  const who = first.author.name ?? (first.author.handle ? `@${first.author.handle}` : 'an unknown author')
  const title = result.kind === 'article' ? first.article?.title : null
  const { items: contents, headingIds } = outline(result)
  const toc = view === 'read' && contents.length > 0
  const date = first.createdAt ? formatDate(first.createdAt) : null
  const cells = resultCells(result)
  return (
    <div className={styles.layout}>
      <motion.article
        className={`${styles.column} ${styles.sheet}`}
        aria-labelledby="result-heading"
        initial={reduced ? false : { y: 6 }}
        animate={{ y: 0 }}
        transition={motionTokens.spring.smooth}
      >
        <header className={styles.head}>
          {title ? (
            <h2 id="result-heading" ref={headingRef} tabIndex={-1} className={styles.title}>
              {title}
            </h2>
          ) : (
            <ResultHeading headingRef={headingRef}>
              {multi ? `Thread by ${who}, ${result.items.length} posts` : `${kind} by ${who}`}
            </ResultHeading>
          )}
          <div className={styles.byline} role="status">
            <PrintMark className={styles.mark} seed={first.author.handle ?? first.author.name ?? first.id} />
            <div className={styles.who}>
              <p className={styles.name}>{first.author.name ?? first.author.handle ?? 'Unknown author'}</p>
              <p className={styles.handle}>
                {first.author.handle ? `@${first.author.handle} · ` : null}
                {/* The date links to the post on X, as X's display rules ask. */}
                <a className={styles.permalink} href={first.url} target="_blank" rel="noopener noreferrer">
                  {date ?? 'View on X'}
                </a>
              </p>
              <p className={styles.meta}>
                {multi ? `Thread of ${result.items.length} posts` : kind} · <span>{origin}</span>
              </p>
            </div>
          </div>
        </header>

        {/* The receipt rail: what the agent gets, then the article's contents. On wide screens it sits beside the text
            (the receipt beside the document); on narrow ones it stacks above the actions. */}
        <div className={styles.rail}>
          {/* The status as the brand draws it: one cell per post in the status colour, the word, and the cells in
              words. The same cells as the key under "What the status means". */}
          <div className={styles.status} role="status" data-status={result.status}>
            <StatusCells status={result.status} cells={cells.cells} size={14} />
            <span className={styles.statusWord}>{status.text}</span>
            <span className={styles.statusCount}>{cells.words}</span>
          </div>
          <Receipt rows={rows} />
          {toc ? (
            <aside className={styles.railToc} aria-label="Contents">
              <TocProgress items={contents} title="Contents" offset={88} />
            </aside>
          ) : null}
        </div>

        <ActionBar markdown={markdown} json={json} base={base} agentLink={agentLink} />

        <div className={styles.views}>
          <SegmentedControl
            label="Show the result as"
            options={[
              { value: 'read', label: kind },
              { value: 'md', label: 'Markdown' },
              { value: 'json', label: 'JSON' },
            ]}
            value={view}
            onValueChange={(v) => setView(v as View)}
          />
        </div>

        {toc ? (
          <details className={styles.tocInline}>
            <summary>Contents</summary>
            <TocProgress items={contents} title="" label="Contents" showTimeLeft={false} offset={88} />
          </details>
        ) : null}

        <div className={styles.body}>
          {view === 'read' ? (
            <Reader result={result} headingIds={headingIds} />
          ) : view === 'md' ? (
            <div className={`${styles.output} ${styles.wrap}`}>
              <CodeBlock code={markdown} filename={`${base}.md`} language="markdown" maxLines={24} />
            </div>
          ) : (
            <div className={styles.output}>
              <JsonViewer data={JSON.parse(json)} rootName="result" defaultExpandDepth={2} label="Result JSON" />
            </div>
          )}
        </div>

        {canThread ? (
          <div className={styles.followUp}>
            <p>
              {result.hints.includes('in_thread') ? 'This post is part of a thread.' : 'Part of a thread?'} Read the
              author&apos;s whole thread.
            </p>
            <Button variant="secondary" size="sm" onClick={onThread}>
              Read the thread
            </Button>
          </div>
        ) : null}
      </motion.article>
    </div>
  )
}

/**
 * The receipt, in two short groups: what the agent got, then what to check before quoting (missing first, then
 * limits). Titles only, so it reads at a glance; one control shows every row's explanation. The explanations stay
 * in the page either way, so the page text an agent reads is unchanged.
 */
function Receipt({ rows }: { rows: Row[] }) {
  const [open, setOpen] = useState(false)
  const included = rows.filter((r) => r.level === 'ok')
  const check = [...rows.filter((r) => r.level === 'lost'), ...rows.filter((r) => r.level === 'limit')]
  const serious = check.some((r) => r.level === 'lost')
  const hasDetail = rows.some((r) => r.detail)
  return (
    <section className={styles.receipt} aria-labelledby="receipt-heading" data-open={open || undefined}>
      <h3 id="receipt-heading" className={styles.receiptHeading}>
        What your agent gets
      </h3>
      {included.length ? (
        <ReceiptGroup
          title="Included"
          icon={<CircleCheck size={16} strokeWidth={1.75} aria-hidden="true" />}
          tone={styles.ok}
          rows={included}
        />
      ) : null}
      {check.length ? (
        <ReceiptGroup
          title="Check before quoting"
          icon={
            serious ? (
              <CircleAlert size={16} strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <Info size={16} strokeWidth={1.75} aria-hidden="true" />
            )
          }
          tone={serious ? styles.warn : styles.limit}
          rows={check}
        />
      ) : null}
      {hasDetail ? (
        <button type="button" className={styles.detailToggle} aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? 'Hide details' : 'Show details'}
        </button>
      ) : null}
    </section>
  )
}

function ReceiptGroup({ title, icon, tone, rows }: { title: string; icon: ReactNode; tone?: string; rows: Row[] }) {
  return (
    <div className={styles.group}>
      <p className={styles.groupTitle}>
        <span className={tone}>{icon}</span>
        {title}
      </p>
      <ul className={styles.rows}>
        {rows.map((r) => (
          <ReceiptRow key={r.key} row={r} />
        ))}
      </ul>
    </div>
  )
}

function ReceiptRow({ row }: { row: Row }) {
  return (
    <li className={styles.row}>
      <span className={styles.rowTitle}>{row.title}</span>
      {row.detail ? (
        <>
          {' '}
          <span className={styles.rowDetail}>{row.detail}</span>
        </>
      ) : null}
    </li>
  )
}

function useFlash(ms: number): [string | null, (value: string) => void] {
  const [value, setValue] = useState<string | null>(null)
  useEffect(() => {
    if (value === null) return
    const t = window.setTimeout(() => setValue(null), ms)
    return () => window.clearTimeout(t)
  }, [value, ms])
  return [value, setValue]
}

/**
 * What to do with the result, in one row that stays at the top of the window while the result scrolls: copy the
 * Markdown (the main action), copy the address an agent can fetch, or save either file. Each confirms in place.
 */
function ActionBar({
  markdown,
  json,
  base,
  agentLink,
}: {
  markdown: string
  json: string
  base: string
  agentLink: string | null
}) {
  const [done, flash] = useFlash(1800)
  const [note, setNote] = useFlash(5000)
  const copy = async (text: string, key: string, message: string) => {
    try {
      await navigator.clipboard.writeText(text)
      flash(key)
      setNote(message)
    } catch {
      setNote('Could not copy. Select the text in the Markdown view instead.')
    }
  }
  return (
    <div className={styles.bar}>
      <div className={styles.barButtons}>
        <Button variant="primary" size="md" onClick={() => copy(markdown, 'md', 'Copied. Paste it into your agent.')}>
          {done === 'md' ? 'Copied' : 'Copy for your agent'}
        </Button>
        {agentLink ? (
          <Button
            variant="secondary"
            size="md"
            aria-label="Copy agent link"
            onClick={() =>
              copy(
                agentLink,
                'link',
                'Link copied. Fetching it returns this result as Markdown, so an agent can read it.',
              )
            }
          >
            <Link2 size={16} strokeWidth={1.75} aria-hidden="true" />
            <span className={styles.narrowHide}>{done === 'link' ? 'Link copied' : 'Copy agent link'}</span>
          </Button>
        ) : null}
        <Button
          variant="secondary"
          size="md"
          aria-label="Download the Markdown file"
          onClick={() => {
            download(`${base}.md`, markdown, 'text/markdown')
            flash('dl-md')
          }}
        >
          <Download className={styles.downloadIcon} size={16} strokeWidth={1.75} aria-hidden="true" />
          {done === 'dl-md' ? 'Saved' : '.md'}
        </Button>
        <Button
          variant="secondary"
          size="md"
          aria-label="Download the JSON file"
          onClick={() => {
            download(`${base}.json`, json, 'application/json')
            flash('dl-json')
          }}
        >
          <Download className={styles.downloadIcon} size={16} strokeWidth={1.75} aria-hidden="true" />
          {done === 'dl-json' ? 'Saved' : '.json'}
        </Button>
      </div>
      <p className={styles.barNote} role="status">
        {note}
      </p>
    </div>
  )
}

function formatDate(iso: string): string {
  const d = new Date(iso)
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' })
}

// The core already allows only X's media hosts; this is the same check again at the last step before the browser.
const MEDIA_HOST = /^https:\/\/(?:pbs|video)\.twimg\.com\//

/**
 * One image, video or GIF from X's own media hosts, shown as the author posted it. An image opens full size; the
 * author's alt text, when there is any, is its caption. No referrer is sent, and nothing loads until it is near.
 */
function MediaView({ m }: { m: Media }) {
  if (!MEDIA_HOST.test(m.url)) return null
  const poster = m.previewUrl && MEDIA_HOST.test(m.previewUrl) ? m.previewUrl : undefined
  const ratio = m.width && m.height ? `${m.width} / ${m.height}` : undefined
  return (
    <figure className={styles.media}>
      {m.kind === 'photo' ? (
        <a
          className={styles.mediaLink}
          href={m.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={m.alt ? undefined : 'Open the image full size'}
        >
          {/* biome-ignore lint/performance/noImgElement: a remote X image shown as is; next/image would proxy it */}
          <img
            src={m.url}
            alt={m.alt ?? ''}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            style={ratio ? { aspectRatio: ratio } : undefined}
          />
        </a>
      ) : (
        <video
          src={m.url}
          poster={poster}
          controls
          preload="none"
          playsInline
          loop={m.kind === 'gif'}
          muted={m.kind === 'gif'}
          aria-label={m.alt ?? (m.kind === 'gif' ? 'GIF' : 'Video')}
          style={ratio ? { aspectRatio: ratio } : undefined}
        />
      )}
      {m.alt ? <figcaption>{m.alt}</figcaption> : null}
    </figure>
  )
}

/**
 * An author's Markdown block from an article: a fenced code block shows as code, with the fence lines hidden here
 * only (the Markdown and JSON keep them); a table or anything else shows as its own Markdown text.
 */
function AuthorCode({ text }: { text: string }) {
  const lines = text.split('\n')
  const open = /^```([\w+#.-]*)\s*$/.exec(lines[0] ?? '')
  const fenced = open !== null && lines.length >= 2 && /^```\s*$/.test(lines[lines.length - 1] ?? '')
  const code = fenced ? lines.slice(1, -1).join('\n') : text
  const language = fenced ? open[1] || 'text' : 'markdown'
  return (
    <div className={styles.code}>
      <CodeBlock code={code} filename={fenced ? 'Code' : 'Markdown'} language={language} maxLines={24} />
    </div>
  )
}

type Run =
  | { kind: 'list'; ordered: boolean; items: { i: number; text: string }[] }
  | { kind: 'one'; i: number; b: Block }

/** Consecutive list items become one real list, so they read as a list to people and to agents. */
function runs(blocks: Block[]): Run[] {
  const out: Run[] = []
  blocks.forEach((b, i) => {
    const last = out[out.length - 1]
    if (b.type === 'listItem') {
      if (last?.kind === 'list' && last.ordered === b.ordered) last.items.push({ i, text: b.text })
      else out.push({ kind: 'list', ordered: b.ordered, items: [{ i, text: b.text }] })
    } else out.push({ kind: 'one', i, b })
  })
  return out
}

/** Source text as text: React escapes it, so post text is never rendered as Markdown or HTML. */
function Blocks({ blocks, headingIds }: { blocks: Block[]; headingIds?: Map<number, string> }) {
  return (
    <>
      {runs(blocks).map((r) => {
        if (r.kind === 'list') {
          const List = r.ordered ? 'ol' : 'ul'
          return (
            <List key={r.items[0]?.i} className={styles.list}>
              {r.items.map((x) => (
                <li key={x.i}>{x.text}</li>
              ))}
            </List>
          )
        }
        const { b, i } = r
        if (b.type === 'media') return <MediaView key={i} m={b.media} />
        if (b.type === 'markdown') return <AuthorCode key={i} text={b.text} />
        if (b.type === 'heading')
          return (
            <h3 key={i} id={headingIds?.get(i)} className={styles.articleHeading}>
              {b.text}
            </h3>
          )
        return <p key={i}>{b.text}</p>
      })}
    </>
  )
}

function MediaList({ media }: { media: Media[] }) {
  return media.length ? (
    <div className={styles.mediaList}>
      {media.map((m) => (
        <MediaView key={m.url} m={m} />
      ))}
    </div>
  ) : null
}

function Reader({ result, headingIds }: { result: IngestResult; headingIds: Map<number, string> }) {
  const multi = result.items.length > 1
  return (
    <div className={styles.reader}>
      {result.items.map((item, i) => (
        <section key={item.id} className={styles.readItem} aria-labelledby={multi ? `post-${i + 1}` : undefined}>
          {item.missingParentId ? <p className={styles.gapNote}>A post is missing here.</p> : null}
          {multi ? (
            <h3 id={`post-${i + 1}`} className={styles.postLabel}>
              Post {i + 1} of {result.items.length}
              {item.createdAt ? <span className={styles.muted}> · {formatDate(item.createdAt)}</span> : null}
            </h3>
          ) : null}
          {item.blocks.length ? (
            <Blocks blocks={item.blocks} headingIds={i === 0 && !multi ? headingIds : undefined} />
          ) : (
            <p className={styles.muted}>No text was returned for this post.</p>
          )}
          <MediaList media={item.media} />
          {item.quoted ? <Quote quoted={item.quoted} /> : null}
        </section>
      ))}
    </div>
  )
}

function Quote({ quoted }: { quoted: NonNullable<Item['quoted']> }) {
  return (
    <figure className={styles.quote}>
      <figcaption className={`${styles.name} ${styles.quoteBy}`}>
        <PrintMark
          className={styles.quoteMark}
          size={24}
          seed={quoted.author.handle ?? quoted.author.name ?? quoted.id}
        />
        {quoted.author.name ?? 'Unknown author'}{' '}
        {quoted.author.handle ? <span className={styles.muted}>@{quoted.author.handle}</span> : null}
      </figcaption>
      {quoted.article?.title ? <p className={styles.quoteTitle}>{quoted.article.title}</p> : null}
      {quoted.article ? (
        quoted.blocks.length ? (
          <QuotedArticle blocks={quoted.blocks} />
        ) : (
          <p className={styles.muted}>X sent only a link to this article. Nothing is filled in for it.</p>
        )
      ) : quoted.blocks.length ? (
        <Blocks blocks={quoted.blocks} />
      ) : (
        <p className={styles.muted}>No text was returned for the quoted post.</p>
      )}
      <MediaList media={quoted.media} />
    </figure>
  )
}

/**
 * A quoted article inside a post: its opening images, its first two blocks of text, then the rest behind "Show the
 * whole article". Cutting at whole blocks never splits an image, and the hidden part stays in the page for agents.
 */
function QuotedArticle({ blocks }: { blocks: Block[] }) {
  const lead = blocks.findIndex((b) => b.type !== 'media')
  const head = lead === -1 ? blocks : blocks.slice(0, lead)
  const rest = lead === -1 ? [] : blocks.slice(lead)
  let cut = 0
  while (cut < rest.length && cut < 2 && rest[cut]?.type !== 'media') cut++
  const more = rest.slice(cut)
  return (
    <>
      <Blocks blocks={head} />
      <Blocks blocks={rest.slice(0, cut)} />
      {more.length ? (
        <details className={styles.more}>
          <summary>Show the whole article</summary>
          <Blocks blocks={more} />
        </details>
      ) : null}
    </>
  )
}
