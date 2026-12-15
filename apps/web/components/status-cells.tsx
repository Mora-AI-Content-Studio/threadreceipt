import type { IngestResult, Status } from 'threadreceipt'
import styles from './status-cells.module.css'

/**
 * The brand's status cell: one square per post, in the colour of the result's status. A dashed cell is a post that
 * is missing, a dotted one a post that may exist but can't be confirmed. The legend under "What the status means"
 * and every result draw the same cells, so a result reads like its key. Cells are never decorative and never yellow
 * (threadreceipt-brand/brand.json, element).
 */
export type Cell = 'on' | 'gap' | 'maybe'

export function StatusCells({ status, cells, size = 18 }: { status: Status; cells: readonly Cell[]; size?: number }) {
  return (
    <span
      className={styles.cells}
      data-status={status}
      style={{ '--cell': `${size}px` } as React.CSSProperties}
      aria-hidden="true"
    >
      {cells.map((c, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: a fixed row of cells
        <i key={i} data-cell={c} />
      ))}
    </span>
  )
}

const MAYBE = new Set(['thread_continuation_unverified', 'thread_tail_unverified'])
// A long thread shows its first cells and a count, so the row never wraps the rail.
const MAX_CELLS = 12

/** A result's cells and their words: each post, a dashed cell where one is missing, a dotted one if more may follow. */
export function resultCells(result: IngestResult): { cells: Cell[]; words: string } {
  if (result.items.length === 0) return { cells: ['gap'], words: 'No posts' }
  const cells: Cell[] = []
  let gaps = 0
  for (const item of result.items) {
    if (item.missingParentId) {
      cells.push('gap')
      gaps++
    }
    cells.push('on')
  }
  const maybe = result.reasons.some((r) => MAYBE.has(r))
  if (maybe) cells.push('maybe')
  const n = result.items.length
  const posts = (k: number) => `${k} post${k === 1 ? '' : 's'}`
  const words = gaps ? `${n} of ${posts(n + gaps)}, ${gaps} missing` : maybe ? `${posts(n)}, maybe more` : posts(n)
  const shown = cells.length > MAX_CELLS ? cells.slice(0, MAX_CELLS) : cells
  return { cells: shown, words }
}
