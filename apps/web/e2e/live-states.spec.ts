// Live-mode states the gate returns before any request to X (see playwright.config.ts for the servers' env).
import AxeBuilder from '@axe-core/playwright'
import { expect, type Page, test } from '@playwright/test'
import { settle } from './settle'

const SHOTS = '../../artifacts/screens/web'
const shot = async (page: Page, name: string) => {
  await settle(page)
  await page.screenshot({ path: `${SHOTS}/${test.info().project.name}-${name}.png`, fullPage: true })
}
const LINK = 'https://x.com/someone/status/1234567890'
// The live servers sit on the ports after E2E_PORT (playwright.config.ts): +1 no budget, +2 no per-address quota,
// +3 live against the X stand-in.
const BASE = Number(process.env.E2E_PORT) || 3417
const NO_BUDGET = `http://127.0.0.1:${BASE + 1}/`
const NO_QUOTA = `http://127.0.0.1:${BASE + 2}/`

// Captures show the settled page (Arc's reduced-motion branch).
test.use({ reducedMotion: 'reduce' })

async function convert(page: Page, origin: string) {
  await page.goto(origin)
  await page.getByLabel('X post link').fill(LINK)
  await page.getByRole('button', { name: 'Convert' }).click()
}

test('with the budget spent, a real link says so and points to the samples and the CLI', async ({ page }) => {
  await convert(page, NO_BUDGET)
  await expect(page.getByRole('heading', { name: "This site's free conversions are used up" })).toBeVisible()
  await expect(page.getByText(/Free on this site/)).toBeVisible()
  await shot(page, 'budget-used')
})

test('over the per-address limit, a real link asks to wait a minute', async ({ page }) => {
  await convert(page, NO_QUOTA)
  await expect(page.getByRole('heading', { name: 'Too many conversions from your connection' })).toBeVisible()
  await shot(page, 'rate-limited')
})

test('the example still converts in live mode, labelled as an example', async ({ page }) => {
  await page.goto(NO_BUDGET)
  await page.getByRole('button', { name: 'Try an example' }).click()
  await expect(page.getByText('Example post', { exact: true })).toBeVisible()
  await expect(page.getByText('Live from X', { exact: true })).toHaveCount(0)
})

const LIVE = `http://127.0.0.1:${BASE + 3}/`

test('a live result is marked Live from X, with its status', async ({ page }) => {
  await page.goto(LIVE)
  await page.getByLabel('X post link').fill('https://x.com/ada_example/status/2060000000000000001')
  await page.getByRole('button', { name: 'Convert' }).click()
  await expect(page.getByText('Live from X', { exact: true })).toBeVisible()
  await expect(page.getByText('Example post', { exact: true })).toHaveCount(0)
  await page.getByRole('tab', { name: 'Markdown', exact: true }).click()
  await expect(page.getByText(/retrieved_from: x-api/).first()).toBeVisible()
  await shot(page, 'live-result')
})

test('when X fails, the live result says nothing could be retrieved', async ({ page }) => {
  await page.goto(LIVE)
  await page.getByLabel('X post link').fill('https://x.com/someone/status/1234567890')
  await page.getByRole('button', { name: 'Convert' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Unavailable' }).first()).toBeVisible()
  await expect(page.getByText('Nothing came back this time', { exact: true }).first()).toBeVisible()
  await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible()
  await shot(page, 'live-error')
})

const axe = async (page: Page) =>
  (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()).violations.map(
    (v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`,
  )

for (const scheme of ['light', 'dark'] as const) {
  test.describe(`${scheme} theme`, () => {
    test.use({ colorScheme: scheme })
    for (const [name, origin] of [
      ['budget-used', NO_BUDGET],
      ['rate-limited', NO_QUOTA],
      ['live-result', LIVE],
      ['live-error', LIVE],
    ] as const) {
      test(`${name} has no WCAG violations`, async ({ page }) => {
        await page.goto(origin)
        await page
          .getByLabel('X post link')
          .fill(name === 'live-result' ? 'https://x.com/ada_example/status/2060000000000000001' : LINK)
        await page.getByRole('button', { name: 'Convert' }).click()
        await expect(page.getByRole('region', { name: 'Result' })).toHaveAttribute('aria-busy', 'false')
        await expect.poll(() => axe(page), { timeout: 5_000 }).toEqual([])
        if (scheme === 'dark') await shot(page, `${name}-dark`)
      })
    }
  })
}
