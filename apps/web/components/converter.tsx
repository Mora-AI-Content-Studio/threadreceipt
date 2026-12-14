'use client'

import { Clock, FileText, Gauge, Link2Off } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import dynamic from 'next/dynamic'
import { type ReactNode, startTransition, useActionState, useEffect, useRef, useState } from 'react'
import { convert } from '@/app/actions'
import { Alert } from '@/components/arc/alert/alert'
import { Badge } from '@/components/arc/badge/badge'
import { Button } from '@/components/arc/button/button'
import { Checkbox } from '@/components/arc/checkbox/checkbox'
import { ChipGroup } from '@/components/arc/chip-group/chip-group'
import { CopyButton } from '@/components/arc/copy-button/copy-button'
import { EmptyState } from '@/components/arc/empty-state/empty-state'
import { Input } from '@/components/arc/input/input'
import { motionTokens } from '@/components/arc/lib/motion-tokens'
import SegmentedControl from '@/components/arc/segmented-control/segmented-control'
import { Skeleton } from '@/components/arc/skeleton/skeleton'
import { XMark } from '@/components/brand-marks'
import type { ConvertState } from '@/lib/convert'
import { fileBase, STATUS_VIEW, summary } from '@/lib/status'
import styles from './converter.module.css'

// The JSON view only renders after someone picks the JSON tab, so its code loads then, not with the page.
const JsonViewer = dynamic(() => import('@/components/arc/json-viewer/json-viewer').then((m) => m.JsonViewer), {
  loading: () => <Skeleton label="Loading JSON" lines={6} />,
})

type SampleOption = { id: string; label: string; url: string; thread: boolean }
type ReasonText = Record<string, string>

function download(name: string, text: string, type: string) {
  const href = URL.createObjectURL(new Blob([text], { type }))
  const a = document.createElement('a')
  a.href = href
  a.download = name
  a.click()
  URL.revokeObjectURL(href)
}

/** Splits the YAML frontmatter from the body so the long header can fold; the whole file is still what gets copied. */
function splitFrontmatter(markdown: string): { yaml: string; fields: number; body: string } | null {
  const match = /^---\n([\s\S]*?)\n---\n/.exec(markdown)
  if (!match) return null
  const yaml = match[1] ?? ''
  const fields = yaml.split('\n').filter((line) => /^[A-Za-z_][\w-]*:/.test(line)).length
  return { yaml, fields, body: markdown.slice(match[0].length).replace(/^\n+/, '') }
}

/** Classes the page supplies for the hero it places the form in, so the form sits on the print and the result below it. */
type Layout = { hero?: string; heroArt: ReactNode; panel?: string; result?: string }

export function Converter({
  samples,
  reasonText,
  live,
  intro,
  layout,
  initial,
}: {
  samples: SampleOption[]
  reasonText: ReasonText
  live: boolean
  intro: ReactNode
  layout: Layout
  /** A sample result rendered on the server, so the page opens on a real result instead of an empty state. */
  initial?: { state: ConvertState; sample: SampleOption }
}) {
  const [state, dispatch, pending] = useActionState<ConvertState, FormData>(convert, initial?.state ?? { kind: 'idle' })
  const [url, setUrl] = useState('')
  const [thread, setThread] = useState(initial?.sample.thread ?? false)
  const [sample, setSample] = useState<string[]>(initial ? [initial.sample.id] : [])
  const [view, setView] = useState<'markdown' | 'json'>('markdown')
  // The first result is server-rendered and must be fully visible, so motion only runs for results that arrive later.
  const mounted = useRef(false)
  useEffect(() => {
    mounted.current = true
  }, [])

  function submit(nextUrl: string, nextThread: boolean) {
    const form = new FormData()
    form.set('url', nextUrl)
    if (nextThread) form.set('thread', 'on')
    startTransition(() => dispatch(form))
  }

  function pickSample(value: string[]) {
    // Pressing the selected sample again keeps it selected; the result already shows it.
    if (!value.length) return
    setSample(value)
    const picked = samples.find((s) => s.id === value[0])
    if (!picked) return
    setUrl(picked.url)
    setThread(picked.thread)
    submit(picked.url, picked.thread)
  }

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
              setSample([])
              submit(url, thread)
            }}
          >
            <div className={styles.group}>
              <XMark className={styles.groupIcon} size={16} />
              <Input
                className={styles.groupInput}
                label="X post link"
                name="url"
                type="text"
                inputMode="url"
                autoComplete="off"
                spellCheck={false}
                placeholder={'https://x.com/user/status/123'}
                value={url}
                maxLength={2048}
                onChange={(event) => setUrl(event.target.value)}
                error={state.kind === 'input-error' ? state.message : undefined}
              />
              <Button className={styles.groupButton} type="submit" loading={pending}>
                Convert
              </Button>
            </div>
            <Checkbox
              label="Include the author's thread"
              description="Their replies to their own post, up to 100."
              checked={thread}
              onCheckedChange={(next) => setThread(next === true)}
            />
          </form>

          <div className={styles.samples}>
            <ChipGroup
              label="Try a sample"
              multiple={false}
              value={sample}
              onValueChange={pickSample}
              options={samples.map((s) => ({ value: s.id, label: s.label }))}
            />
            <p className={styles.hint}>Samples are made-up posts, one for each status the tool can report.</p>
          </div>
        </div>
      </div>

      <section
        id="result"
        className={[styles.result, layout.result].filter(Boolean).join(' ')}
        aria-labelledby="result-heading"
        aria-busy={pending}
      >
        {/* Keeps the heading outline h1 > h2 > h3 for screen-reader navigation; the region is visually obvious. */}
        <h2 id="result-heading" className={styles.srOnly}>
          Result
        </h2>
        {pending ? (
          <Skeleton label="Converting" lines={6} />
        ) : (
          <ResultView
            state={state}
            view={view}
            setView={setView}
            reasonText={reasonText}
            live={live}
            enter={mounted.current}
            onRetry={() => submit(url, thread)}
          />
        )}
      </section>
    </>
  )
}

/** One cell per post in the status colour, and a dashed cell for what is missing. */
function Cells({ status, count, enter }: { status: string; count: number; enter: boolean }) {
  const reduced = useReducedMotion() ?? false
  const missing = status === 'partial' || status === 'unavailable'
  const shown = Math.min(count, 12)
  // Cells appear one after another, a small step each; reduced motion drops the scale and the stagger.
  const cell = (i: number) =>
    enter
      ? {
          initial: reduced ? { opacity: 0 } : { opacity: 0, scale: 0.6 },
          animate: { opacity: 1, scale: 1 },
          transition: reduced
            ? { duration: motionTokens.duration.fast }
            : { ...motionTokens.spring.snappy, delay: i * motionTokens.stagger.item },
        }
      : { initial: false as const }
  return (
    <span className={styles.cells} data-status={status} aria-hidden="true">
      {Array.from({ length: shown }, (_, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: a fixed row of identical cells
        <motion.i key={i} {...cell(i)} />
      ))}
      {missing ? <motion.i data-missing="" {...cell(shown)} /> : null}
    </span>
  )
}

function ResultView({
  state,
  view,
  setView,
  reasonText,
  live,
  enter,
  onRetry,
}: {
  state: ConvertState
  view: 'markdown' | 'json'
  setView: (v: 'markdown' | 'json') => void
  reasonText: ReasonText
  live: boolean
  enter: boolean
  onRetry: () => void
}) {
  const reduced = useReducedMotion() ?? false
  const cliLink = (
    <a className={styles.link} href="https://github.com/Mora-AI-Content-Studio/threadreceipt#command-line">
      How to use the command-line tool
    </a>
  )
  if (state.kind === 'idle' || state.kind === 'input-error') {
    return (
      <EmptyState
        icon={<FileText size={24} strokeWidth={1.75} />}
        title={live ? 'Paste a link to see its Markdown' : 'Pick a sample to see its Markdown'}
        description={
          live
            ? 'Or pick a sample above.'
            : 'Only the samples convert right now. Real links need the command-line tool.'
        }
      />
    )
  }
  if (state.kind === 'live-off') {
    return (
      <EmptyState
        icon={<Link2Off size={24} strokeWidth={1.75} />}
        title="Live conversion is off right now"
        description={`Post ${state.id} is a valid link, but only the synthetic samples convert on this site right now. The command-line tool converts real posts with your own X API key.`}
        action={cliLink}
      />
    )
  }
  if (state.kind === 'budget-used') {
    return (
      <EmptyState
        icon={<Gauge size={24} strokeWidth={1.75} />}
        title="This site's free conversions are used up"
        description="This site has a small, fixed budget for X API calls, and it has been spent. The samples still work, and the command-line tool converts with your own X API key."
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
        The conversion failed before it reached X. Try again, or try a sample.
      </Alert>
    )
  }

  const { result, markdown, json, sample } = state
  const look = STATUS_VIEW[result.status]
  // X failed or limited the request: nothing was retrieved this time, but trying again may work.
  const transient =
    result.status === 'unavailable' && result.reasons.some((r) => r === 'upstream_error' || r === 'rate_limited')
  const base = fileBase(result)
  const parts = splitFrontmatter(markdown)
  const swap = enter
    ? {
        // Movement only: text never passes through partial opacity, so contrast holds at every frame.
        initial: reduced ? false : { y: 6 },
        animate: { y: 0 },
        transition: reduced ? { duration: motionTokens.duration.fast } : motionTokens.spring.smooth,
      }
    : { initial: false as const }
  return (
    <motion.div className={styles.output} {...swap}>
      <div className={styles.head} role="status">
        <Cells status={result.status} count={result.items.length} enter={enter} />
        <div className={styles.headText}>
          <p className={styles.statusTitle}>{look.label}</p>
          <p className={styles.summary}>{summary(result)}</p>
        </div>
        <div className={styles.badges}>
          {sample ? <Badge tone="neutral">Synthetic sample</Badge> : null}
          {state.live ? <Badge tone="neutral">Live from X</Badge> : null}
        </div>
      </div>

      {look.alert ? (
        <Alert tone={look.alert} title={transient ? 'Nothing came back this time' : look.title}>
          {/* Arc's Alert sets its body in a <p>, which cannot hold a <ul> or <div>, so the list is spans with list roles. */}
          {/* biome-ignore lint/a11y/useSemanticElements: a <ul> is invalid inside the Alert's <p> */}
          <span className={styles.reasons} role="list">
            {result.reasons.map((code) => (
              // biome-ignore lint/a11y/useSemanticElements: see above
              <span key={code} role="listitem">
                {reasonText[code] ?? code}
              </span>
            ))}
          </span>
          {transient ? (
            <span className={styles.retry}>
              <Button variant="secondary" size="sm" onClick={onRetry}>
                Try again
              </Button>
            </span>
          ) : null}
        </Alert>
      ) : null}

      <div className={styles.toolbar}>
        <SegmentedControl
          label="Output format"
          value={view}
          onValueChange={(v) => setView(v === 'json' ? 'json' : 'markdown')}
          options={[
            { value: 'markdown', label: 'Markdown' },
            { value: 'json', label: 'JSON' },
          ]}
        />
        <div className={styles.actions}>
          {/* One copy control per view, and each copies the whole file (the Markdown view folds the frontmatter). */}
          {view === 'json' ? (
            <CopyButton value={json} label="Copy JSON" />
          ) : (
            <CopyButton value={markdown} label="Copy Markdown" />
          )}
          <Button
            variant="secondary"
            onClick={() =>
              view === 'json'
                ? download(`${base}.json`, json, 'application/json')
                : download(`${base}.md`, markdown, 'text/markdown')
            }
          >
            {view === 'json' ? 'Download .json' : 'Download .md'}
          </Button>
        </div>
      </div>

      {view === 'json' ? (
        <JsonViewer
          data={JSON.parse(json)}
          rootName="result"
          defaultExpandDepth={2}
          maxHeight={520}
          label="Result JSON"
        />
      ) : (
        <div className={styles.markdown}>
          {parts ? (
            <details className={styles.frontmatter}>
              <summary>Frontmatter · {parts.fields} fields</summary>
              {/* A scrollable region must be reachable by keyboard, so the pane is a focusable, named region. */}
              {/* biome-ignore lint/a11y/noNoninteractiveTabindex: scrollable regions need keyboard focus (axe scrollable-region-focusable) */}
              <section className={styles.code} tabIndex={0} aria-label="Frontmatter">
                <pre>{parts.yaml}</pre>
              </section>
            </details>
          ) : null}
          {/* biome-ignore lint/a11y/noNoninteractiveTabindex: scrollable regions need keyboard focus (axe scrollable-region-focusable) */}
          <section className={styles.code} tabIndex={0} aria-label={`${base}.md`}>
            <pre>{parts ? parts.body : markdown}</pre>
          </section>
        </div>
      )}
    </motion.div>
  )
}
