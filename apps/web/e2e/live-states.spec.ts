// Live-mode states the gate returns before any request to X (see playwright.config.ts for the servers' env).
import { expect, type Page, test } from '@playwright/test'

const SHOTS = '../../artifacts/screens/web'
const shot = (page: Page, name: string) =>
  page.screenshot({ path: `${SHOTS}/${test.info().project.name}-${name}.png`, fullPage: true })
const LINK = 'https://x.com/someone/status/1234567890'

async function convert(page: Page, origin: string) {
  await page.goto(origin)
  await page.getByLabel('X post link').fill(LINK)
  await page.getByRole('button', { name: 'Convert' }).click()
}

test('with the budget spent, a real link says so and points to the samples and the CLI', async ({ page }) => {
  await convert(page, 'http://127.0.0.1:3418/')
  await expect(page.getByRole('heading', { name: "This site's free conversions are used up" })).toBeVisible()
  await expect(page.getByText(/Posts are read through the official X API/)).toBeVisible()
  await shot(page, 'budget-used')
})

test('over the per-address limit, a real link asks to wait a minute', async ({ page }) => {
  await convert(page, 'http://127.0.0.1:3419/')
  await expect(page.getByRole('heading', { name: 'Too many conversions from your connection' })).toBeVisible()
  await shot(page, 'rate-limited')
})

test('samples still convert in live mode, labelled synthetic', async ({ page }) => {
  await page.goto('http://127.0.0.1:3418/')
  await page.getByRole('button', { name: 'Post with a quote', exact: true }).click()
  await expect(page.getByText('Synthetic sample', { exact: true })).toBeVisible()
  await expect(page.getByText('Live from X', { exact: true })).toHaveCount(0)
})
