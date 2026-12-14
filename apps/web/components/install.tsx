'use client'

import { SquareTerminal } from 'lucide-react'
import type { ReactNode } from 'react'
import { CodeBlock } from '@/components/arc/code-block/code-block'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/arc/tabs/tabs'
import { ToolCall } from '@/components/arc/tool-call/tool-call'
import { ClaudeMark, McpMark } from '@/components/brand-marks'
import styles from './install.module.css'

type Step = { title: string; text?: string; code?: string; file?: string; lang?: string }
type Way = { id: string; label: string; icon: ReactNode; steps: Step[] }

const COST = 'X bills your own developer account, a few cents per post.'

function ways(mcpUrl: string, exampleUrl: string): Way[] {
  return [
    {
      id: 'claude',
      label: 'Claude Code',
      icon: <ClaudeMark size={16} />,
      steps: [
        {
          title: "Add threadreceipt's plugin source",
          text: 'Published on GitHub by Mora AI Content Studio.',
          code: '/plugin marketplace add Mora-AI-Content-Studio/threadreceipt',
          file: 'Claude Code',
          lang: 'text',
        },
        {
          title: 'Install the plugin',
          code: '/plugin install threadreceipt@threadreceipt',
          file: 'Claude Code',
          lang: 'text',
        },
        { title: 'Save your X API token', text: `Open /plugin, choose threadreceipt, then Configure. ${COST}` },
        {
          title: 'Try it',
          code: `Read ${exampleUrl} and tell me if anything is missing.`,
          file: 'Prompt',
          lang: 'text',
        },
      ],
    },
    {
      id: 'cli',
      label: 'Terminal',
      icon: <SquareTerminal size={16} aria-hidden="true" />,
      steps: [
        {
          title: 'Set your X API token',
          text: `Node 22.12 or later. ${COST}`,
          code: 'export X_BEARER_TOKEN=...',
          file: 'Terminal',
          lang: 'shell',
        },
        {
          title: 'Convert a link',
          code: 'npx threadreceipt https://x.com/user/status/123',
          file: 'Terminal',
          lang: 'shell',
        },
      ],
    },
    {
      id: 'mcp',
      label: 'MCP',
      icon: <McpMark size={16} />,
      steps: [
        {
          title: 'Add the server address',
          text: 'For MCP clients that connect to a server by URL.',
          code: mcpUrl,
          file: 'MCP server',
          lang: 'text',
        },
        {
          title: 'Ask for a post',
          text: "The server has one tool, read_post. It uses this site's free monthly budget.",
        },
      ],
    },
  ]
}

/** The threadreceipt cell mark, the "t" of the logo, at 16px. */
function CellMark() {
  return (
    <svg width={16} height={16} viewBox="2 2 46 62" fill="currentColor" aria-hidden="true">
      <path d="M18,16v-14h14v14z M2,32v-14h14v14z M18,32v-14h14v14z M34,32v-14h14v14z M18,48v-14h14v14z M18,64v-14h14v14z M34,64v-14h14v14z" />
    </svg>
  )
}

export function Install({
  mcpUrl,
  example,
}: {
  mcpUrl: string
  /** The example post's link, handle and the start of its Markdown, rendered on the server from its recording. */
  example: { url: string; handle: string; excerpt: string; summary: string }
}) {
  return (
    <div className={styles.layout}>
      <div className={styles.agent}>
        <h3 className={styles.title}>Example: what Claude sees for a post that quotes an article</h3>
        <p className={styles.muted}>
          Claude asks threadreceipt for the post. The receipt opens with the status ({example.summary.toLowerCase()}),
          so Claude says what is missing before it quotes anything.
        </p>
        <ToolCall
          id="read-post-example"
          tool={{ name: 'threadreceipt', mark: <CellMark /> }}
          title={`Read @${example.handle}'s post from X`}
          titles={{ running: `Reading @${example.handle}'s post from X` }}
          status="success"
          summary="returned its receipt"
          input={{ url: example.url }}
          output={{ type: 'text', text: example.excerpt }}
          defaultOpen
        />
      </div>
      <Tabs defaultValue="claude" className={styles.tabs}>
        <TabsList aria-label="Where to use threadreceipt">
          {ways(mcpUrl, example.url).map((w) => (
            <TabsTrigger key={w.id} value={w.id}>
              <span className={styles.tabLabel}>
                {w.icon}
                {w.label}
              </span>
            </TabsTrigger>
          ))}
        </TabsList>
        {ways(mcpUrl, example.url).map((w) => (
          <TabsContent key={w.id} value={w.id}>
            <ol className={styles.steps}>
              {w.steps.map((step, i) => (
                <li key={step.title}>
                  <span className={styles.stepNo} aria-hidden="true">
                    {i + 1}
                  </span>
                  <div className={styles.stepBody}>
                    <h3 className={styles.title}>{step.title}</h3>
                    {step.text ? <p className={styles.muted}>{step.text}</p> : null}
                    {step.code ? (
                      <CodeBlock code={step.code} filename={step.file} language={step.lang ?? 'text'} />
                    ) : null}
                  </div>
                </li>
              ))}
            </ol>
          </TabsContent>
        ))}
      </Tabs>
    </div>
  )
}
