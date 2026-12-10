'use client'

import { Clock, FileText, Gauge, Link2Off } from 'lucide-react'
import { startTransition, useActionState, useState } from 'react'
import { convert } from '@/app/actions'
import { Alert } from '@/components/arc/alert/alert'
import { Badge } from '@/components/arc/badge/badge'
import { Button } from '@/components/arc/button/button'
import { Checkbox } from '@/components/arc/checkbox/checkbox'
import { ChipGroup } from '@/components/arc/chip-group/chip-group'
import { CodeBlock } from '@/components/arc/code-block/code-block'
import { CopyButton } from '@/components/arc/copy-button/copy-button'
import { EmptyState } from '@/components/arc/empty-state/empty-state'
import { Input } from '@/components/arc/input/input'
import { JsonViewer } from '@/components/arc/json-viewer/json-viewer'
import SegmentedControl from '@/components/arc/segmented-control/segmented-control'
import { Skeleton } from '@/components/arc/skeleton/skeleton'
import type { ConvertState } from '@/lib/convert'
import { fileBase, STATUS_VIEW, summary } from '@/lib/status'
import styles from './converter.module.css'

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

export function Converter({
  samples,
  reasonText,
  live,
}: {
  samples: SampleOption[]
  reasonText: ReasonText
  live: boolean
}) {
  const [state, dispatch, pending] = useActionState<ConvertState, FormData>(convert, { kind: 'idle' })
  const [url, setUrl] = useState('')
  const [thread, setThread] = useState(false)
  const [sample, setSample] = useState<string[]>([])
  const [view, setView] = useState<'markdown' | 'json'>('markdown')

  function submit(nextUrl: string, nextThread: boolean) {
    const form = new FormData()
    form.set('url', nextUrl)
    if (nextThread) form.set('thread', 'on')
    startTransition(() => dispatch(form))
  }

  function pickSample(value: string[]) {
    setSample(value)
    const picked = samples.find((s) => s.id === value[0])
    if (!picked) return
    setUrl(picked.url)
    setThread(picked.thread)
    submit(picked.url, picked.thread)
  }

  return (
    <div className={styles.root}>
      <form
        className={styles.form}
        onSubmit={(event) => {
          event.preventDefault()
          setSample([])
          submit(url, thread)
        }}
      >
        <div className={styles.field}>
          <Input
            label="X post link"
            name="url"
            type="text"
            inputMode="url"
            autoComplete="off"
            spellCheck={false}
            placeholder="https://x.com/user/status/123"
            value={url}
            maxLength={2048}
            onChange={(event) => setUrl(event.target.value)}
            error={state.kind === 'input-error' ? state.message : undefined}
          />
        </div>
        <div className={styles.formRow}>
          <Checkbox
            label="Include the author's thread"
            description="Adds the author's replies to their own post, up to 100."
            checked={thread}
            onCheckedChange={(next) => setThread(next === true)}
          />
          <Button type="submit" loading={pending}>
            Convert
          </Button>
        </div>
      </form>

      <div className={styles.samples}>
        <ChipGroup
          label="Try a synthetic sample"
          multiple={false}
          value={sample}
          onValueChange={pickSample}
          options={samples.map((s) => ({ value: s.id, label: s.label }))}
        />
        <p className={styles.hint}>Samples are made-up posts that show each status the tool can report.</p>
      </div>

      <section className={styles.result} aria-labelledby="result-heading" aria-busy={pending}>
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
            onRetry={() => submit(url, thread)}
          />
        )}
      </section>
    </div>
  )
}

function ResultView({
  state,
  view,
  setView,
  reasonText,
  live,
  onRetry,
}: {
  state: ConvertState
  view: 'markdown' | 'json'
  setView: (v: 'markdown' | 'json') => void
  reasonText: ReasonText
  live: boolean
  onRetry: () => void
}) {
  const cliLink = (
    <a className={styles.link} href="https://github.com/Mora-AI-Content-Studio/threadreceipt#command-line">
      How to use the command-line tool
    </a>
  )
  if (state.kind === 'idle' || state.kind === 'input-error') {
    return (
      <EmptyState
        icon={<FileText size={24} strokeWidth={1.75} />}
        title="Paste a link to see its Markdown"
        description={
          live
            ? 'The result says whether it is the whole source, and if not, what is missing. Or pick a sample above.'
            : 'Or pick a sample above. The result says whether it is the whole source, and if not, what is missing.'
        }
      />
    )
  }
  if (state.kind === 'live-off') {
    return (
      <EmptyState
        icon={<Link2Off size={24} strokeWidth={1.75} />}
        title="Live conversion is off in this preview"
        description={`Post ${state.id} is a valid link, but this preview converts synthetic samples only. The command-line tool converts real posts with your own X API key.`}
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
  return (
    <div className={styles.output}>
      <div className={styles.head}>
        <div role="status" className={styles.badges}>
          <Badge tone={look.badge} dot={look.badge === 'neutral'}>
            {look.label}
          </Badge>
          {sample ? <Badge tone="neutral">Synthetic sample</Badge> : null}
          {state.live ? <Badge tone="neutral">Live from X</Badge> : null}
        </div>
        <p className={styles.summary}>{summary(result)}</p>
      </div>

      {look.alert ? (
        <Alert tone={look.alert} title={transient ? "X didn't answer, so nothing was retrieved" : look.title}>
          <ul className={styles.reasons}>
            {result.reasons.map((code) => (
              <li key={code}>{reasonText[code] ?? code}</li>
            ))}
          </ul>
          {transient ? (
            <div className={styles.retry}>
              <Button variant="secondary" size="sm" onClick={onRetry}>
                Try again
              </Button>
            </div>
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
          {/* The Markdown view's code block has its own copy button; the JSON tree copies single values only. */}
          {view === 'json' ? <CopyButton value={json} label="Copy JSON" /> : null}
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
        <CodeBlock code={markdown} filename={`${base}.md`} language="md" maxLines={40} />
      )}
    </div>
  )
}
