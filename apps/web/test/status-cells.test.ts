import type { IngestResult } from 'threadreceipt'
import { describe, expect, it } from 'vitest'
import { resultCells } from '@/components/status-cells'

// Only the fields resultCells reads; the rest of an IngestResult doesn't affect the cells.
const result = (items: { missingParentId: string | null }[], reasons: string[] = []) =>
  ({ items, reasons }) as unknown as IngestResult

describe('result status cells', () => {
  it('draws one cell per post', () => {
    expect(resultCells(result([{ missingParentId: null }]))).toEqual({ cells: ['on'], words: '1 post' })
  })

  it('draws a dashed cell where a post is missing, and counts it', () => {
    const r = result([{ missingParentId: null }, { missingParentId: '7' }])
    expect(resultCells(r)).toEqual({ cells: ['on', 'gap', 'on'], words: '2 of 3 posts, 1 missing' })
  })

  it('adds a dotted cell when the thread may continue', () => {
    const r = result([{ missingParentId: null }, { missingParentId: null }], ['thread_tail_unverified'])
    expect(resultCells(r)).toEqual({ cells: ['on', 'on', 'maybe'], words: '2 posts, maybe more' })
  })

  it('shows one dashed cell when nothing came back', () => {
    expect(resultCells(result([]))).toEqual({ cells: ['gap'], words: 'No posts' })
  })

  it('caps a long thread at twelve cells and keeps the full count in words', () => {
    const r = result(Array.from({ length: 30 }, () => ({ missingParentId: null })))
    const { cells, words } = resultCells(r)
    expect(cells).toHaveLength(12)
    expect(words).toBe('30 posts')
  })
})
