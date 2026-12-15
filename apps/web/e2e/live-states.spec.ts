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
  await page.getByRole('button', { name: 'Markdown', exact: true }).click()
  await expect(page.getByText(/retrieved_from: x-api/).first()).toBeVisible()
  await shot(page, 'live-result')
})

test('a post read through FxTwitter shows its images in place, with alt text, and says where it came from', async ({
  page,
}) => {
  // The fixture's image links point at pbs.twimg.com; serve them locally so nothing reaches X.
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAABAAAAAJCAYAAAA7KqwyAAAAGUlEQVR4nGP4z8Dwn4ECwESJ5lEDRg0YBgAA3QQRAP3P+0gAAAAASUVORK5CYII=',
    'base64',
  )
  await page.route('https://pbs.twimg.com/**', (route) =>
    route.fulfill({ status: 200, contentType: 'image/png', body: png }),
  )
  await page.goto(LIVE)
  await page.getByLabel('X post link').fill('https://x.com/ada_example/status/2060000000000000062')
  await page.getByRole('button', { name: 'Convert' }).click()
  await expect(page.getByText('Live, through FxTwitter', { exact: true })).toBeVisible()
  await expect(page.getByText('Read through FxTwitter, not X').first()).toBeVisible()
  // The article's cover and its inline image, in the reading view.
  const images = page.getByRole('region', { name: 'Result' }).locator('img[src^="https://pbs.twimg.com/media/"]')
  await expect(images).toHaveCount(2)
  await expect(page.getByText('What changed', { exact: true })).toBeVisible()
  await shot(page, 'live-fxtwitter-article')
})

test('a long article gets a contents list that jumps to its sections', async ({ page }) => {
  await page.route('https://pbs.twimg.com/**', (route) => route.fulfill({ status: 404, body: '' }))
  await page.goto(LIVE)
  await page.getByLabel('X post link').fill('https://x.com/ada_example/status/2060000000000000960')
  await page.getByRole('button', { name: 'Convert' }).click()
  await expect(page.getByRole('heading', { level: 2, name: 'A long synthetic guide with sections' })).toBeVisible()
  // Wide screens show the contents beside the article; phones fold them into a list above it.
  if (test.info().project.name === 'phone') await page.locator('summary', { hasText: 'Contents' }).click()
  const contents = page.getByRole('navigation', { name: 'Contents' }).filter({ visible: true })
  await contents.getByRole('link', { name: 'Section 5' }).click()
  const target = page.getByRole('heading', { level: 3, name: 'Section 5' })
  await expect(target).toBeInViewport()
  await expect(target).toBeFocused()
  // The action bar stays at the top of the window while the article scrolls under it.
  await expect(page.getByRole('button', { name: 'Copy for your agent' })).toBeInViewport()
  await shot(page, 'live-long-article')
})

test('a long article takes the page column and never scrolls sideways', async ({ page }) => {
  test.skip(test.info().project.name === 'phone', 'wide layouts checked on desktop')
  await page.route('https://pbs.twimg.com/**', (route) => route.fulfill({ status: 404, body: '' }))
  // 1024 stacks the receipt above the text; 1280 and 1512 put it in the rail beside the text, contents included.
  for (const width of [1024, 1280, 1512]) {
    await page.setViewportSize({ width, height: 860 })
    await page.goto(LIVE)
    await page.getByLabel('X post link').fill('https://x.com/ada_example/status/2060000000000000960')
    await page.getByRole('button', { name: 'Convert' }).click()
    await expect(page.getByRole('heading', { level: 2, name: 'A long synthetic guide with sections' })).toBeVisible()
    const edges = await page.evaluate(() => {
      const r = (el: Element | null | undefined) => el?.getBoundingClientRect()
      const bar = r(document.querySelector('header [class*="bar"]'))
      const card = r(document.querySelector('#result article'))
      const statuses = r(document.querySelector('#statuses h2'))
      return {
        bar: [bar?.left, bar?.right],
        card: [card?.left, card?.right],
        statusesLeft: statuses?.left,
        overflow: document.documentElement.scrollWidth - innerWidth,
      }
    })
    // One page column: the header bar, the result card and the sections below share their edges.
    expect(edges.card).toEqual(edges.bar)
    expect(edges.statusesLeft).toBe(edges.card[0])
    expect(edges.overflow).toBeLessThanOrEqual(0)
    await expect(page.getByRole('complementary', { name: 'Contents' })).toBeVisible({ visible: width >= 980 })
  }
})

test("an author's code block shows as code, and its copy button copies the code without the fence lines", async ({
  page,
  context,
}) => {
  test.skip(test.info().project.name === 'phone', 'clipboard checked on desktop')
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.route('https://pbs.twimg.com/**', (route) => route.fulfill({ status: 404, body: '' }))
  await page.goto(LIVE)
  await page.getByLabel('X post link').fill('https://x.com/ada_example/status/2060000000000000960')
  await page.getByRole('button', { name: 'Convert' }).click()
  const code = page.getByRole('region', { name: 'Code source code', exact: true })
  await expect(code).toContainText('make release')
  await expect(code).not.toContainText('```')
  await code.getByRole('button', { name: 'Copy code' }).click()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('make release')
  // The Markdown keeps the author's fence lines.
  await page.getByRole('button', { name: 'Markdown', exact: true }).click()
  await expect(page.getByRole('region', { name: 'x-2060000000000000960.md source code' })).toContainText('> ```sh')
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
      ['long-article', LIVE],
    ] as const) {
      test(`${name} has no WCAG violations`, async ({ page }) => {
        await page.goto(origin)
        await page
          .getByLabel('X post link')
          .fill(
            name === 'live-result'
              ? 'https://x.com/ada_example/status/2060000000000000001'
              : name === 'long-article'
                ? 'https://x.com/ada_example/status/2060000000000000960'
                : LINK,
          )
        await page.getByRole('button', { name: 'Convert' }).click()
        await expect(page.getByRole('region', { name: 'Result' })).toHaveAttribute('aria-busy', 'false')
        await expect.poll(() => axe(page), { timeout: 5_000 }).toEqual([])
        if (scheme === 'dark') await shot(page, `${name}-dark`)
      })
    }
  })
}
