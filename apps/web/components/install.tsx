'use client'

import { SquareTerminal } from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { CodeBlock } from '@/components/arc/code-block/code-block'
import SegmentedControl from '@/components/arc/segmented-control/segmented-control'
import { ClaudeMark, McpMark } from '@/components/brand-marks'
import styles from './install.module.css'

type Way = {
  id: string
  label: string
  icon: ReactNode
  /** One line: what this way is for. */
  lead: string
  /** Everything to copy, in order, as one block with one copy button. */
  code: string
  file: string
  /** What happens after the block: setup left to do, and who pays. */
  note: string
}

function ways(mcpUrl: string): Way[] {
  return [
    {
      id: 'claude',
      label: 'Claude Code',
      icon: <ClaudeMark size={16} />,
      lead: 'Claude reads X links through threadreceipt and tells you what is missing before it quotes.',
      code: '/plugin marketplace add Mora-AI-Content-Studio/threadreceipt\n/plugin install threadreceipt@threadreceipt',
      file: 'Claude Code',
      note: "No X account needed: posts and threads are read through FxTwitter, free. To check with X itself when FxTwitter can't, open /plugin, choose threadreceipt and Configure to add your own X API token.",
    },
    {
      id: 'cli',
      label: 'Terminal',
      icon: <SquareTerminal size={16} strokeWidth={1.75} aria-hidden="true" />,
      lead: 'Markdown or JSON on stdout, with an exit code for each status.',
      code: 'npx threadreceipt https://x.com/user/status/123',
      file: 'Terminal',
      note: 'Node 22.12 or later. No X account needed, threads included; X_BEARER_TOKEN adds the official X API as the fallback.',
    },
    {
      id: 'mcp',
      label: 'MCP',
      icon: <McpMark size={16} />,
      lead: 'For MCP clients that connect to a server by URL. One tool, read_post.',
      code: mcpUrl,
      file: 'MCP server',
      note: "No X token needed: it runs on this site's free monthly budget, like the converter above.",
    },
  ]
}

/**
 * Pick where you work, then one block to copy and one line on what's left to do. Every panel is rendered in
 * the same grid cell, so the card keeps the tallest panel's height and switching crossfades in place instead of
 * moving the page.
 */
export function Install({ mcpUrl }: { mcpUrl: string }) {
  const all = ways(mcpUrl)
  const [active, setActive] = useState(all[0]?.id ?? 'claude')
  return (
    <div className={styles.card}>
      <SegmentedControl
        label="Where you use threadreceipt"
        className={styles.switch}
        value={active}
        onValueChange={setActive}
        options={all.map((w) => ({
          value: w.id,
          label: w.label,
          accessory: <span className={styles.mark}>{w.icon}</span>,
        }))}
      />
      <div className={styles.panels}>
        {all.map((w) => (
          <section
            key={w.id}
            className={styles.panel}
            data-active={w.id === active || undefined}
            aria-hidden={w.id !== active}
            inert={w.id !== active}
            aria-label={w.label}
          >
            <p className={styles.lead}>{w.lead}</p>
            <CodeBlock code={w.code} filename={w.file} language="text" />
            <p className={styles.note}>{w.note}</p>
          </section>
        ))}
      </div>
    </div>
  )
}
