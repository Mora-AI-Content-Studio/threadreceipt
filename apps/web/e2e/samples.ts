// The synthetic samples, reached the way a visitor would: paste the link and Convert, then Read the thread for a thread.
import { expect, type Page } from '@playwright/test'

const BASE = 'https://x.com/ada_example/status/20600000000000000'
export const SAMPLES = {
  'Post quoting an article': { url: `${BASE}53`, thread: false },
  'Post with a quote': { url: `${BASE}05`, thread: false },
  'Long post': { url: `${BASE}02`, thread: false },
  'Thread with a gap': { url: `${BASE}15`, thread: true },
  'Thread search failed': { url: `${BASE}70`, thread: true },
  Article: { url: `${BASE}80`, thread: false },
  'Deleted post': { url: `${BASE}90`, thread: false },
} as const
export type SampleLabel = keyof typeof SAMPLES

const settled = (page: Page) =>
  expect(page.getByRole('region', { name: 'Result' })).toHaveAttribute('aria-busy', 'false')

export async function sample(page: Page, label: SampleLabel) {
  const s = SAMPLES[label]
  await page.getByLabel('X post link').fill(s.url)
  await page.getByRole('button', { name: 'Convert' }).click()
  await settled(page)
  if (s.thread) {
    await page.getByRole('button', { name: 'Read the thread' }).click()
    await settled(page)
  }
  await expect(page.getByText('Example post', { exact: true })).toBeVisible()
}

/** The status region of the result: author line, origin and the status pill. */
// The result as a whole: its author line says "Example post" and the status badge sits in the receipt rail.
export const status = (page: Page) => page.getByRole('region', { name: 'Result' }).filter({ hasText: 'Example post' })
