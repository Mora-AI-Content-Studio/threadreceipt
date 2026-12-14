'use client'

import { CircleAlert, CircleCheck, Clock, Gauge, Info, Link2Off } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import dynamic from 'next/dynamic'
import { type ReactNode, startTransition, useActionState, useEffect, useRef, useState } from 'react'
import { type Block, type IngestResult, type Item, parseXUrl } from 'threadreceipt'
import { convert } from '@/app/actions'
import { Alert } from '@/components/arc/alert/alert'
import { Avatar } from '@/components/arc/avatar/avatar'
import { Badge } from '@/components/arc/badge/badge'
import { Button } from '@/components/arc/button/button'
import { CodeBlock } from '@/components/arc/code-block/code-block'
import { EmptyState } from '@/components/arc/empty-state/empty-state'
import { ExpandableText } from '@/components/arc/expandable-text/expandable-text'
import { Input } from '@/components/arc/input/input'
import { motionTokens } from '@/components/arc/lib/motion-tokens'
import { Skeleton } from '@/components/arc/skeleton/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/arc/tabs/tabs'
import { TextShimmer } from '@/components/arc/text-shimmer/text-shimmer'
import { XMark } from '@/components/brand-marks'
import type { ConvertState } from '@/lib/convert'
import { pill, type Row, receipt } from '@/lib/receipt'
import { fileBase, summary } from '@/lib/status'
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

// The JSON view only renders after someone picks the JSON tab, so its code loads then, not with the page.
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
  intro,
  layout,
}: {
  /** The synthetic post behind "Try an example". It replays a recording and never calls X. */
  example: Example
  reasonText: ReasonText
  live: boolean
  intro: ReactNode
  layout: Layout
}) {
  const [state, dispatch, pending] = useActionState<ConvertState, FormData>(convert, { kind: 'idle' })
  const [url, setUrl] = useState('')
  const [thread, setThread] = useState(false)
  const resultRef = useRef<HTMLElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const reduced = useReducedMotion() ?? false

  function submit(shown: string, nextThread: boolean) {
    // The field shows the link without its scheme (the https:// prefix is drawn beside it), so add it back to send.
    const nextUrl = withScheme(shown)
    const form = new FormData()
    form.set('url', nextUrl)
    if (nextThread) form.set('thread', 'on')
    startTransition(() => dispatch(form))
    // A link that parses lands a result below the hero, so bring that into view at once: the loading state shows where
    // it will appear. A link that doesn't parse stays put, so its error under the field stays in view.
    let parses = true
    try {
      parseXUrl(nextUrl)
    } catch {
      parses = false
    }
    if (parses) resultRef.current?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' })
  }

  // When the result arrives, move focus to it so keyboard and screen-reader users land on it too.
  const settled = !pending && state.kind !== 'idle'
  const inputError = state.kind === 'input-error'
  useEffect(() => {
    if (!settled) return
    if (inputError) inputRef.current?.focus()
    else headingRef.current?.focus({ preventScroll: true })
  }, [settled, inputError])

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
        aria-labelledby="result-heading"
        aria-busy={pending}
      >
        {/* Keeps the heading outline h1 > h2 > h3 for screen-reader navigation; the region is visually obvious. */}
        <h2 id="result-heading" ref={headingRef} tabIndex={-1} className={styles.srOnly}>
          Result
        </h2>
        {pending ? (
          <div className={styles.sheet}>
            <TextShimmer as="p" className={styles.working}>
              {thread ? "Reading the author's thread from X…" : 'Reading the post from X…'}
            </TextShimmer>
            <Skeleton avatar lines={5} label="Loading the result" />
          </div>
        ) : (
          <ResultView
            state={state}
            reasonText={reasonText}
            live={live}
            thread={thread}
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

function ResultView({
  state,
  reasonText,
  live,
  thread,
  onRetry,
  onThread,
}: {
  state: ConvertState
  reasonText: ReasonText
  live: boolean
  thread: boolean
  onRetry: () => void
  onThread: (link: string) => void
}) {
  const reduced = useReducedMotion() ?? false
  const cliLink = (
    <a className={styles.link} href="#use">
      Use it with your own X API token
    </a>
  )
  if (state.kind === 'idle') return null
  if (state.kind === 'input-error') return null
  if (state.kind === 'live-off') {
    return (
      <EmptyState
        icon={<Link2Off size={24} strokeWidth={1.75} />}
        title="Live conversion is off right now"
        description={`Post ${state.id} is a valid link, but this site isn't converting real posts right now. The example still works, and the plugin and command line convert with your own X API token.`}
        action={cliLink}
      />
    )
  }
  if (state.kind === 'budget-used') {
    return (
      <EmptyState
        icon={<Gauge size={24} strokeWidth={1.75} />}
        title="This site's free conversions are used up"
        description="This site has a small, fixed monthly budget for X API calls, and it has been spent. The example still works, and the plugin and command line convert with your own X API token."
        action={cliLink}
      />
    )
  }
  if (state.kind === 'rate-limited') {
    return (
      <EmptyState
        icon={<Clock size={24} strokeWidth={1.75} />}
        title="Too many conversions from your connection"
        description="Wait a minute, then try again. The limit keeps the free budget available for everyone."
      />
    )
  }
  if (state.kind === 'error') {
    return (
      <Alert tone="danger" title="Something went wrong on our side">
        The conversion failed before it reached X. Try again, or try the example.
      </Alert>
    )
  }

  const { result, markdown, json, sample } = state
  // X failed or limited the request: nothing was retrieved this time, but trying again may work.
  const transient =
    result.status === 'unavailable' && result.reasons.some((r) => r === 'upstream_error' || r === 'rate_limited')
  const origin = sample ? 'Example post' : live ? 'Live from X' : 'From a recording'
  if (!result.items.length) {
    return (
      <div className={styles.sheet}>
        <div className={styles.emptyHead} role="status">
          <Badge tone="danger" dot pill>
            Unavailable
          </Badge>
          <span className={styles.muted}>{origin}</span>
        </div>
        <Alert tone="danger" title={transient ? 'Nothing came back this time' : 'Nothing could be retrieved'}>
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
    )
  }

  const rows = receipt(result, reasonText)
  const status = pill(result, rows)
  const first = result.items[0] as Item
  const base = fileBase(result)
  // A single post can be the start of a thread; offering the thread costs one search, so it is asked, never assumed.
  const canThread = !thread && result.scope === 'post' && result.kind !== 'text'
  return (
    <motion.div
      className={styles.sheet}
      initial={reduced ? false : { y: 6 }}
      animate={{ y: 0 }}
      transition={motionTokens.spring.smooth}
    >
      <header className={styles.head}>
        <Avatar name={first.author.name ?? first.author.handle ?? 'X'} size="lg" />
        <div className={styles.who} role="status">
          <p className={styles.name}>
            {first.author.name ?? 'Unknown author'}{' '}
            {first.author.handle ? <span className={styles.muted}>@{first.author.handle}</span> : null}
          </p>
          <p className={styles.muted}>
            {[summary(result).split(' · ')[0], first.createdAt ? formatDate(first.createdAt) : null]
              .filter(Boolean)
              .join(' · ')}{' '}
            <span className={styles.origin}>
              · <span>{origin}</span>
            </span>
          </p>
          <div className={styles.pill}>
            <Badge tone={status.tone} pill icon={statusIcon(rows)}>
              {status.text}
            </Badge>
          </div>
        </div>
      </header>

      <div className={styles.body}>
        <div>
          <h3 className={styles.h3}>What your agent gets</h3>
          {rows.some((r) => r.level !== 'ok') ? (
            <p className={styles.key}>
              {rows.some((r) => r.level === 'limit') ? (
                <span className={styles.keyItem}>
                  <span className={styles.limit}>
                    <Info size={14} aria-hidden="true" />
                  </span>
                  a limit of what X shares or what can be checked
                </span>
              ) : null}
              {rows.some((r) => r.level === 'lost') ? (
                <span className={styles.keyItem}>
                  <span className={styles.warn}>
                    <CircleAlert size={14} aria-hidden="true" />
                  </span>
                  something X didn't send
                </span>
              ) : null}
            </p>
          ) : null}
          <ul className={styles.receipt}>
            {rows.map((r) => (
              <ReceiptRow key={r.key} row={r} />
            ))}
          </ul>
          <div className={styles.actions}>
            <CopyMain value={markdown} />
            <Button variant="secondary" onClick={() => download(`${base}.md`, markdown, 'text/markdown')}>
              Download .md
            </Button>
            <Button variant="secondary" onClick={() => download(`${base}.json`, json, 'application/json')}>
              Download .json
            </Button>
          </div>
          {canThread ? (
            <div className={styles.followUp}>
              <p>Part of a thread? Fetch the author's replies to this post. It uses one more X request.</p>
              <Button variant="secondary" size="sm" onClick={() => onThread(state.url)}>
                Fetch replies
              </Button>
            </div>
          ) : null}
        </div>

        <Tabs defaultValue="read" className={styles.tabs}>
          <TabsList aria-label="Result view">
            <TabsTrigger value="read">Reading view</TabsTrigger>
            <TabsTrigger value="md">Markdown</TabsTrigger>
            <TabsTrigger value="json">JSON</TabsTrigger>
          </TabsList>
          <TabsContent value="read">
            <Reader result={result} />
          </TabsContent>
          <TabsContent value="md">
            <CodeBlock code={markdown} filename={`${base}.md`} language="markdown" maxLines={18} />
          </TabsContent>
          <TabsContent value="json">
            <JsonViewer data={JSON.parse(json)} rootName="result" defaultExpandDepth={2} label="Result JSON" />
          </TabsContent>
        </Tabs>
      </div>
    </motion.div>
  )
}

/** The pill's mark matches the most serious row, so the pill and its row read as one. */
function statusIcon(rows: Row[]) {
  if (rows.some((r) => r.level === 'lost')) return <CircleAlert size={14} aria-hidden="true" />
  if (rows.some((r) => r.level === 'limit')) return <Info size={14} aria-hidden="true" />
  return <CircleCheck size={14} aria-hidden="true" />
}

function ReceiptRow({ row }: { row: Row }) {
  const icon =
    row.level === 'ok' ? (
      <CircleCheck size={18} aria-hidden="true" />
    ) : row.level === 'lost' ? (
      <CircleAlert size={18} aria-hidden="true" />
    ) : (
      <Info size={18} aria-hidden="true" />
    )
  const label = row.level === 'ok' ? 'Included' : row.level === 'lost' ? 'Missing' : 'Limit'
  return (
    <li className={styles.row}>
      <span className={row.level === 'ok' ? styles.ok : row.level === 'lost' ? styles.warn : styles.limit}>
        {icon}
        <span className={styles.srOnly}>{label}: </span>
      </span>
      <span>
        <span className={styles.rowTitle}>{row.title}</span>
        <span className={styles.rowDetail}>{row.detail}</span>
      </span>
    </li>
  )
}

/** The main action: copies the whole Markdown file, the thing an agent reads. */
function CopyMain({ value }: { value: string }) {
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    if (!copied) return
    const t = window.setTimeout(() => setCopied(false), 1600)
    return () => window.clearTimeout(t)
  }, [copied])
  return (
    <Button
      variant="primary"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value)
          setCopied(true)
        } catch {}
      }}
    >
      <span aria-live="polite">{copied ? 'Copied' : 'Copy for your agent'}</span>
    </Button>
  )
}

function formatDate(iso: string): string {
  const d = new Date(iso)
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' })
}

/** Source text as text: React escapes it, so post text is never rendered as Markdown or HTML. */
function Blocks({ blocks }: { blocks: Block[] }) {
  return (
    <>
      {blocks.map((b, i) =>
        b.type === 'markdown' ? (
          // biome-ignore lint/suspicious/noArrayIndexKey: blocks are a fixed, ordered list
          <pre key={i} className={styles.authorCode}>
            {b.text}
          </pre>
        ) : (
          // biome-ignore lint/suspicious/noArrayIndexKey: blocks are a fixed, ordered list
          <p key={i}>{b.text}</p>
        ),
      )}
    </>
  )
}

function Reader({ result }: { result: IngestResult }) {
  return (
    <div className={styles.reader}>
      {result.items.map((item) => (
        <article key={item.id} className={styles.readItem}>
          {item.missingParentId ? <p className={styles.gapNote}>A post is missing here.</p> : null}
          {result.items.length > 1 || item.quoted ? (
            <p className={styles.muted}>
              {item.author.handle ? `@${item.author.handle}` : 'Unknown author'}
              {item.createdAt ? ` · ${formatDate(item.createdAt)}` : ''}
            </p>
          ) : null}
          {item.article?.title ? <p className={styles.articleTitle}>{item.article.title}</p> : null}
          {item.blocks.length ? (
            <ExpandableText lines={8}>
              <Blocks blocks={item.blocks} />
            </ExpandableText>
          ) : (
            <p className={styles.muted}>No text was returned for this post.</p>
          )}
          {item.quoted ? (
            <div className={styles.quote}>
              <p className={styles.name}>
                {item.quoted.author.name ?? 'Unknown author'}{' '}
                {item.quoted.author.handle ? <span className={styles.muted}>@{item.quoted.author.handle}</span> : null}
              </p>
              {item.quoted.article ? (
                <div className={styles.article}>
                  {item.quoted.article.title ? (
                    <p className={styles.articleTitle}>{item.quoted.article.title}</p>
                  ) : null}
                  {item.quoted.blocks.length ? (
                    <ExpandableText lines={4}>
                      <Blocks blocks={item.quoted.blocks} />
                    </ExpandableText>
                  ) : (
                    <p className={styles.muted}>X sent only a link to this article. Nothing is filled in for it.</p>
                  )}
                </div>
              ) : item.quoted.blocks.length ? (
                <Blocks blocks={item.quoted.blocks} />
              ) : (
                <p className={styles.muted}>No text was returned for the quoted post.</p>
              )}
            </div>
          ) : null}
        </article>
      ))}
    </div>
  )
}
