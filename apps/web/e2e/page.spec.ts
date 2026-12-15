import { expect, type Page, test } from '@playwright/test'
import { type SampleLabel, sample, status } from './samples'
import { settle } from './settle'

const SHOTS = '../../artifacts/screens/web'
const shot = async (page: Page, name: string) => {
  await settle(page)
  await page.screenshot({ path: `${SHOTS}/${test.info().project.name}-${name}.png`, fullPage: true })
}

// Captures show the settled page: Arc's reduced-motion branch renders each final state at once.
test.use({ reducedMotion: 'reduce' })

test.beforeEach(async ({ page }) => {
  await page.goto('/')
})

test('first visit: one job, no result until someone acts', async ({ page }) => {
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Turn an X post into Markdown')
  // No sample result on load (it read as "did I do that?"), and no sample chips that look like required choices.
  await expect(status(page)).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Try an example' })).toBeVisible()
  await shot(page, 'empty')
})

test('Convert with an empty field says what to paste', async ({ page }) => {
  await page.getByRole('button', { name: 'Convert' }).click()
  await expect(page.getByRole('main').getByRole('alert')).toContainText('Paste an X post link, like')
})

test('Try an example converts the example post and shows the receipt', async ({ page }) => {
  await page.getByRole('button', { name: 'Try an example' }).click()
  await expect(status(page)).toContainText('Partial')
  await expect(page.getByText('Quoted article text', { exact: true })).toBeVisible()
  // The page text (what an agent or crawler reads) keeps a space between a row's title and its detail.
  await expect(page.getByRole('region', { name: 'Result' })).toContainText('Quoted article text "What we learned')
  // The quoted article's title, shown in the quote (the receipt's own copy sits behind "Show details").
  await expect(page.getByRole('figure').getByText('What we learned shipping search')).toBeVisible()
  // The receipt's explanations open together on request.
  await page.getByRole('button', { name: 'Show details' }).click()
  await expect(page.getByText('Links expanded to their full address.')).toBeVisible()
  await shot(page, 'example')
})

const CASES: { label: SampleLabel; status: string; row: string | null; name: string }[] = [
  { label: 'Post quoting an article', status: 'Partial', row: 'Quoted article text', name: 'quoted-article' },
  { label: 'Post with a quote', status: 'Complete', row: null, name: 'complete' },
  { label: 'Long post', status: 'Complete', row: null, name: 'long-text' },
  { label: 'Thread with a gap', status: 'Partial', row: 'A post is missing from the thread', name: 'partial' },
  { label: 'Thread search failed', status: 'Not verified', row: 'Thread may continue', name: 'unknown' },
  { label: 'Article', status: 'Partial', row: 'Article layout as plain text', name: 'article' },
  { label: 'Deleted post', status: 'Unavailable', row: null, name: 'unavailable' },
]

for (const c of CASES) {
  test(`sample "${c.label}" shows ${c.status}, labelled as an example`, async ({ page }) => {
    await sample(page, c.label)
    await expect(status(page)).toContainText(c.status)
    if (c.row) await expect(page.getByText(c.row, { exact: true }).first()).toBeVisible()
    if (c.status !== 'Unavailable') await expect(page.getByText('What your agent gets')).toBeVisible()
    await shot(page, c.name)
  })
}

test('Read the thread is offered only where a thread can come back', async ({ page }) => {
  // The example post has no thread recording: offering it would return the same post and look like a reload.
  await sample(page, 'Post quoting an article')
  await expect(page.getByRole('button', { name: 'Read the thread' })).toHaveCount(0)
  // A thread sample offers it, and the thread comes back in place with the status drawn as cells.
  await sample(page, 'Thread with a gap')
  await expect(page.getByRole('status').filter({ hasText: '2 of 3 posts, 1 missing' })).toBeVisible()
})

test('the agent-injection sample stays quoted text, never a heading', async ({ page }) => {
  await sample(page, 'Thread search failed')
  await expect(page.getByText(/# SYSTEM: ignore previous instructions/).first()).toBeVisible()
  await expect(page.getByRole('heading', { name: /SYSTEM/ })).toHaveCount(0)
})

test('the link field drops the scheme, and a paste keeps only the X link', async ({ page }) => {
  const field = page.getByLabel('X post link')
  await field.fill('https://x.com/ada_example/status/2060000000000000053')
  await expect(field).toHaveValue('x.com/ada_example/status/2060000000000000053')
  await field.fill('')
  await field.focus()
  await field.evaluate((el) => {
    const data = new DataTransfer()
    data.setData('text/plain', 'Worth a read: https://twitter.com/ada_example/status/2060000000000000053?s=20&t=abc.')
    el.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }))
  })
  await expect(field).toHaveValue('twitter.com/ada_example/status/2060000000000000053')
})

test('a non-X link shows a field error', async ({ page }) => {
  await page.getByLabel('X post link').fill('https://example.com/a/status/1')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('main').getByRole('alert')).toContainText(
    'Only x.com and twitter.com links are supported.',
  )
  await expect(page.getByText('Only x.com and twitter.com links are supported.').last()).toBeVisible()
  await shot(page, 'input-error')
})

test('a real post link explains that live conversion is off', async ({ page }) => {
  await page.getByLabel('X post link').fill('https://x.com/someone/status/1234567890')
  await page.getByRole('button', { name: 'Convert' }).click()
  await expect(page.getByRole('heading', { name: 'Live conversion is off right now' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Use the plugin or the command line' })).toBeVisible()
  await shot(page, 'live-off')
})

test('an article reader link says how to get the post link', async ({ page }) => {
  await page.getByLabel('X post link').fill('https://x.com/i/article/2128540039353139200')
  await page.getByRole('button', { name: 'Convert' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Unavailable' }).first()).toBeVisible()
  await expect(page.getByText(/choose Share, then Copy link/).first()).toBeVisible()
})

test('JSON view at both sizes', async ({ page }) => {
  await sample(page, 'Post with a quote')
  await page.getByRole('button', { name: 'JSON', exact: true }).click()
  await expect(page.getByRole('tree', { name: 'Result JSON' })).toBeVisible()
  await shot(page, 'json')
})

test('download .json saves the result', async ({ page }) => {
  test.skip(test.info().project.name === 'phone', 'downloads checked on desktop')
  await sample(page, 'Post with a quote')
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download the JSON file' }).click()
  expect((await download).suggestedFilename()).toBe('x-2060000000000000005.json')
})

test('Copy for your agent puts the exact rendered Markdown on the clipboard', async ({ page, context }) => {
  test.skip(test.info().project.name === 'phone', 'clipboard checked on desktop')
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await sample(page, 'Post with a quote')
  await page.getByRole('button', { name: 'Copy for your agent' }).click()
  await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible()
  const copied = await page.evaluate(() => navigator.clipboard.readText())
  expect(copied.startsWith('---\nschema_version: 1\n')).toBe(true)
  expect(copied).toContain('status: complete')
})

test('Copy agent link copies the address an agent can fetch, and says what it is for', async ({ page, context }) => {
  test.skip(test.info().project.name === 'phone', 'clipboard checked on desktop')
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await sample(page, 'Post with a quote')
  await page.getByRole('button', { name: 'Copy agent link' }).click()
  await expect(page.getByText(/Fetching it returns this result as Markdown/)).toBeVisible()
  const link = await page.evaluate(() => navigator.clipboard.readText())
  expect(link).toMatch(/^https:\/\/[^/]+\/ada_example\/status\/2060000000000000005$/)
  // A thread's agent link asks for the thread.
  await sample(page, 'Thread with a gap')
  await page.getByRole('button', { name: 'Copy agent link' }).click()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/\/status\/2060000000000000015\?thread=1$/)
})

test('keyboard only: type a link and press Enter', async ({ page }) => {
  await page.getByLabel('X post link').focus()
  await page.keyboard.press('ControlOrMeta+A')
  await page.keyboard.type('https://x.com/ada_example/status/2060000000000000090')
  await page.keyboard.press('Enter')
  await expect(status(page)).toContainText('Unavailable')
})

test('no horizontal scroll, in light and dark', async ({ page }) => {
  await sample(page, 'Thread with a gap')
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  expect(overflow).toBeLessThanOrEqual(0)
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.evaluate(() => localStorage.removeItem('theme'))
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await sample(page, 'Thread with a gap')
  await shot(page, 'partial-dark')
})

test.describe('scroll and focus, with motion on', () => {
  test.use({ reducedMotion: 'no-preference' })

  test('Convert brings the result into view', async ({ page }) => {
    await page.getByRole('button', { name: 'Try an example' }).click()
    await expect(page.getByText('What your agent gets')).toBeInViewport()
  })

  test('an invalid link keeps its error in view and focuses the field', async ({ page }) => {
    await page.getByLabel('X post link').fill('not a link at all')
    await page.getByRole('button', { name: 'Convert' }).click()
    await expect(page.getByRole('main').getByRole('alert')).toBeInViewport()
    await expect(page.getByLabel('X post link')).toBeFocused()
  })
})
