// Dark-theme captures of every sample and page state (light captures come from page.spec.ts).
import { expect, type Page, test } from '@playwright/test'
import { settle } from './settle'

const SHOTS = '../../artifacts/screens/web'
const shot = async (page: Page, name: string) => {
  await settle(page)
  await page.screenshot({ path: `${SHOTS}/${test.info().project.name}-${name}-dark.png`, fullPage: true })
}

test.use({ colorScheme: 'dark', reducedMotion: 'reduce' })
test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
})

test('empty', async ({ page }) => {
  await shot(page, 'empty')
})

for (const [label, name] of [
  ['Post with a quote', 'complete'],
  ['Long post', 'long-text'],
  ['Thread search failed', 'unknown'],
  ['Article', 'article'],
  ['Deleted post', 'unavailable'],
] as const) {
  test(`sample ${name}`, async ({ page }) => {
    await page.getByRole('button', { name: label, exact: true }).click()
    await expect(page.getByText('Synthetic sample', { exact: true })).toBeVisible()
    await shot(page, name)
  })
}

test('input error', async ({ page }) => {
  await page.getByLabel('X post link').fill('https://example.com/a/status/1')
  await page.keyboard.press('Enter')
  await expect(page.getByText('Only x.com and twitter.com links are supported.').last()).toBeVisible()
  await shot(page, 'input-error')
})

test('live off', async ({ page }) => {
  await page.getByLabel('X post link').fill('https://x.com/someone/status/1234567890')
  await page.getByRole('button', { name: 'Convert' }).click()
  await expect(page.getByRole('heading', { name: 'Live conversion is off in this preview' })).toBeVisible()
  await shot(page, 'live-off')
})

test('json view', async ({ page }) => {
  await page.getByRole('button', { name: 'Post with a quote', exact: true }).click()
  await expect(page.getByText('Synthetic sample', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'JSON', exact: true }).click()
  await shot(page, 'json')
})
