// Arc Pro accessibility audit (structure, names, keyboard, feedback, visual and touch, motion) as repeatable checks.
import AxeBuilder from '@axe-core/playwright'
import { expect, type Page, test } from '@playwright/test'

async function axe(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze()
  return violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)
}

async function sample(page: Page, label: string) {
  await page.getByRole('button', { name: label, exact: true }).click()
  await expect(page.getByText('Synthetic sample', { exact: true })).toBeVisible()
}

for (const scheme of ['light', 'dark'] as const) {
  test.describe(`${scheme} theme`, () => {
    test.use({ colorScheme: scheme })

    test('empty page has no WCAG violations', async ({ page }) => {
      await page.goto('/')
      await expect(page.locator('html')).toHaveAttribute('data-theme', scheme)
      expect(await axe(page)).toEqual([])
    })

    for (const label of ['Post with a quote', 'Thread with a gap', 'Thread search failed', 'Deleted post']) {
      test(`"${label}" result has no WCAG violations`, async ({ page }) => {
        await page.goto('/')
        await sample(page, label)
        expect(await axe(page)).toEqual([])
      })
    }

    test('JSON view and field error have no WCAG violations', async ({ page }) => {
      await page.goto('/')
      await sample(page, 'Post with a quote')
      await page.getByRole('button', { name: 'JSON', exact: true }).click()
      // The copy button's label morphs word by word ("Copy Markdown" to "Copy JSON"); check the settled page.
      await expect.poll(() => axe(page), { timeout: 5_000 }).toEqual([])
      await page.getByLabel('X post link').fill('not a link at all')
      await page.getByRole('button', { name: 'Convert' }).click()
      await expect(page.getByRole('main').getByRole('alert')).toBeVisible()
      // The error's words fade in over ~250 ms; a slow runner can catch them part-way. Check the settled page.
      await expect.poll(() => axe(page), { timeout: 5_000 }).toEqual([])
    })
  })
}

test('structure: one h1, landmarks, labelled result region', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
  for (const role of ['banner', 'main', 'contentinfo'] as const) await expect(page.getByRole(role)).toHaveCount(1)
  await expect(page.getByRole('region', { name: 'Result' })).toBeVisible()
  // Heading levels never skip (h1, then h2, then the empty state's h3).
  const levels = await page.evaluate(() =>
    [...document.querySelectorAll('h1,h2,h3,h4')].map((h) => Number(h.tagName[1])),
  )
  for (let i = 1; i < levels.length; i++) expect((levels[i] ?? 0) - (levels[i - 1] ?? 0)).toBeLessThanOrEqual(1)
})

test('keyboard: focus order reaches every control and the focused one is visible', async ({ page }) => {
  test.skip(test.info().project.name === 'phone', 'keyboard order checked on desktop')
  await page.goto('/')
  await page.getByLabel('X post link').fill('https://x.com/ada_example/status/2060000000000000005')
  // The hero fills the top of the page, so start from the first header link instead of a click on the page corner.
  await page.getByRole('link', { name: 'threadreceipt, home' }).focus()
  const names: string[] = ['threadreceipt, home']
  for (let i = 0; i < 13; i++) {
    await page.keyboard.press('Tab')
    const info = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null
      if (!el || el === document.body) return null
      const style = getComputedStyle(el)
      // Arc draws an outline for keyboard focus, except on text fields, whose frame border switches to the foreground.
      const fg = getComputedStyle(document.body).color
      const frame = el.parentElement ? getComputedStyle(el.parentElement).borderColor : ''
      const fieldFocus = el.tagName === 'INPUT' && (style.borderColor === fg || frame === fg)
      const visible = style.outlineStyle !== 'none' || style.boxShadow !== 'none' || fieldFocus
      return {
        name: el.getAttribute('aria-label') || el.textContent?.trim() || el.getAttribute('name') || el.tagName,
        visible,
      }
    })
    if (!info) break
    names.push(info.name)
    expect(info.visible, `focus indicator on ${info.name}`).toBe(true)
  }
  // The header comes first: the home link, the two section links, GitHub, then the theme button.
  expect(names.slice(0, 5)).toEqual([
    'threadreceipt, home',
    'Statuses',
    'Command line',
    'threadreceipt on GitHub',
    expect.stringContaining('theme'),
  ])
  expect(names).toContain('Convert')
  expect(names.some((n) => n.includes('Post with a quote'))).toBe(true)
})

test('touch: controls are at least 44px tall on phones', async ({ page }) => {
  test.skip(test.info().project.name !== 'phone', 'touch targets checked on phone')
  await page.goto('/')
  await sample(page, 'Thread with a gap')
  const small = await page.evaluate(() =>
    [...document.querySelectorAll('main button, main input, header button')]
      .map((el) => ({ el, r: el.getBoundingClientRect() }))
      .filter(({ r }) => r.height > 0 && r.height < 44)
      .map(({ el, r }) => `${el.getAttribute('aria-label') || el.textContent?.trim()}: ${Math.round(r.height)}px`),
  )
  expect(small).toEqual([])
})

test('reflow: no sideways scroll at 320px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 })
  await page.goto('/')
  await sample(page, 'Thread with a gap')
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  expect(overflow).toBeLessThanOrEqual(0)
})

test('reduced motion: results still render and change in place', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await sample(page, 'Post with a quote')
  await sample(page, 'Deleted post')
  await expect(page.getByRole('status').filter({ hasText: 'Synthetic sample' })).toContainText('Unavailable')
})
