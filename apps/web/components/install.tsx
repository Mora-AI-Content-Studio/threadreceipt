'use client'

import { SquareTerminal } from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { Button } from '@/components/arc/button/button'
import SegmentedControl from '@/components/arc/segmented-control/segmented-control'
import { ClaudeMark, McpMark } from '@/components/brand-marks'
import { CLI_COMMANDS, MCP_COMMANDS, PLUGIN_COMMANDS, SETUP_PROMPT } from '@/lib/setup'
import styles from './install.module.css'

type Field = {
  value: string
  /** The copy button's accessible name: distinct on the page, so each button says what it copies. */
  copy: string
  /** A short label above the field, when a step offers more than one. */
  caption?: string
}

type Step = { title: string; fields?: Field[]; hint?: ReactNode }

type Way = { id: string; label: string; icon: ReactNode; steps: Step[] }

function ways(mcpUrl: string): Way[] {
  return [
    {
      id: 'claude',
      label: 'Claude Code',
      icon: <ClaudeMark size={16} />,
      steps: [
        {
          title: 'Add the threadreceipt marketplace',
          fields: [{ value: PLUGIN_COMMANDS.marketplace, copy: 'Copy the marketplace command' }],
          hint: 'Type it in Claude Code. The plugin needs Node 22.12 or later.',
        },
        {
          title: 'Install the plugin',
          fields: [{ value: PLUGIN_COMMANDS.install, copy: 'Copy the install command' }],
        },
        {
          title: 'Share an X link',
          hint: (
            <>
              Ask about any post, thread or article. No X account needed: it reads through FxTwitter, free. To check
              with X itself when FxTwitter can&apos;t, open <code>/plugin</code>, choose threadreceipt, then Configure
              to add your own X API token.
            </>
          ),
        },
      ],
    },
    {
      id: 'cli',
      label: 'Terminal',
      icon: <SquareTerminal size={16} strokeWidth={1.75} aria-hidden="true" />,
      steps: [
        {
          title: 'Run it on a post link',
          fields: [{ value: CLI_COMMANDS.run, copy: 'Copy the terminal command' }],
          hint: 'Markdown on stdout. Node 22.12 or later, nothing to install.',
        },
        {
          title: 'Add options when you need them',
          fields: [{ value: CLI_COMMANDS.options, copy: 'Copy the command with options' }],
          hint: (
            <>
              <code>--thread</code> reads the author&apos;s thread, <code>--json</code> gives JSON and <code>-o</code>{' '}
              writes a file.
            </>
          ),
        },
        {
          title: 'Read the exit code',
          hint: (
            <>
              0 complete, 3 partial or not verified, 4 unavailable. No X account needed; your own token in{' '}
              <code>X_BEARER_TOKEN</code> adds the official X API as the fallback.
            </>
          ),
        },
      ],
    },
    {
      id: 'mcp',
      label: 'MCP',
      icon: <McpMark size={16} />,
      steps: [
        {
          title: 'Copy the server URL',
          fields: [{ value: mcpUrl, copy: 'Copy the MCP server URL' }],
          hint: (
            <>
              Streamable HTTP, with one read-only tool, <code>read_post</code>.
            </>
          ),
        },
        {
          title: 'Add it to your MCP client',
          fields: [
            { caption: 'Claude Code', value: MCP_COMMANDS.claudeRemote, copy: 'Copy the Claude Code MCP command' },
            { caption: 'JSON config', value: MCP_COMMANDS.jsonRemote, copy: 'Copy the MCP JSON config' },
          ],
        },
        {
          title: 'Ask about an X post',
          hint: "No X token needed. It reads through FxTwitter, and uses this site's shared X budget only when FxTwitter can't.",
        },
      ],
    },
  ]
}

/**
 * One value to copy, drawn like the link field at the top of the page: the text in a field, one button at its end.
 * The button reads "Copy" and names what it copies for screen readers; after a copy it says so for two seconds.
 */
function CopyField({ value, copy, caption, primary = false }: Field & { primary?: boolean }) {
  const [done, setDone] = useState(false)
  async function onCopy() {
    try {
      await navigator.clipboard.writeText(value)
      setDone(true)
      setTimeout(() => setDone(false), 2000)
    } catch {
      setDone(false)
    }
  }
  return (
    <div className={styles.fieldGroup}>
      {caption ? <span className={styles.caption}>{caption}</span> : null}
      <div className={styles.field} data-primary={primary || undefined}>
        <code className={styles.value}>{value}</code>
        <Button
          type="button"
          variant={primary ? 'primary' : 'secondary'}
          size="sm"
          className={styles.copy}
          aria-label={done ? 'Copied' : copy}
          onClick={onCopy}
        >
          {done ? 'Copied' : 'Copy'}
        </Button>
      </div>
    </div>
  )
}

/**
 * One card, shaped like the result card: the quickest way in on the left (a prompt for any coding agent, which reads
 * /setup.md and sets itself up), and the same three ways by hand on the right, as numbered steps. Every panel shares
 * one grid cell, so switching crossfades in place instead of moving the page.
 */
export function Install({ mcpUrl }: { mcpUrl: string }) {
  const all = ways(mcpUrl)
  const [active, setActive] = useState(all[0]?.id ?? 'claude')
  return (
    <div className={styles.card}>
      <div className={styles.row}>
        <div className={styles.label}>
          <h3 className={styles.title}>Paste this prompt into your coding agent</h3>
          <p className={styles.hint}>
            Claude Code, Codex, Cursor or another agent that can fetch a page and run commands. It reads the setup guide
            and installs the way that fits.
          </p>
        </div>
        <CopyField value={SETUP_PROMPT} copy="Copy prompt" />
      </div>

      <div className={styles.row}>
        <div className={styles.label}>
          <h3 className={styles.title}>Or set it up yourself</h3>
          <p className={styles.hint}>The same steps by hand, for where you use it.</p>
        </div>
        <div className={styles.ways}>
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
                {/* role="list" keeps list semantics in Safari, which drops them when the markers are hidden. */}
                {/* biome-ignore lint/a11y/noRedundantRoles: see above */}
                <ol className={styles.steps} role="list">
                  {w.steps.map((s, i) => (
                    <li key={s.title} className={styles.step}>
                      <span className={styles.number} aria-hidden="true">
                        {i + 1}
                      </span>
                      <div className={styles.body}>
                        <p className={styles.stepTitle}>{s.title}</p>
                        {s.fields?.map((f) => (
                          <CopyField key={f.copy} {...f} />
                        ))}
                        {s.hint ? <p className={styles.hint}>{s.hint}</p> : null}
                      </div>
                    </li>
                  ))}
                </ol>
              </section>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
