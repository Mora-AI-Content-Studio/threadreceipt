// Captures a page for the blind first-visit review (docs/design/ux-review.md): first screen and full page in light and
// dark, desktop and phone, then the page after its example is run. One browser, closed in finally (machine rules).
//
// Usage: BASE_URL=http://localhost:3471 node apps/web/scripts/ux-capture.mjs <out-dir>
// Options (environment):
//   UX_PATH        path under BASE_URL, default "/"
//   UX_EXAMPLE     name of the button that runs an example, default "Thread with a gap" (the current page's sample)
//   UX_SCENARIOS   comma-separated labels of a scenario switch to capture once each after the example, e.g.
//                  "Article fetched,Article not returned" for the /proposal prototype
import { mkdirSync } from 'node:fs'
import { chromium } from '@playwright/test'

const base = process.env.BASE_URL ?? 'http://localhost:3417'
const path = process.env.UX_PATH ?? '/'
const example = process.env.UX_EXAMPLE ?? 'Thread with a gap'
const scenarios = (process.env.UX_SCENARIOS ?? '').split(',').filter(Boolean)
const out = process.argv[2]
if (!out) throw new Error('usage: ux-capture.mjs <out-dir>')
mkdirSync(out, { recursive: true })

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-')

/** Runs the page's example and waits until nothing is busy, so the shot shows the finished result. */
async function runExample(page) {
  await page.getByRole('button', { name: example }).first().click()
  await page.waitForTimeout(300)
  await page.waitForFunction(() => !document.querySelector('[aria-busy="true"]'), null, { timeout: 15000 })
  await page.waitForTimeout(500)
}

const browser = await chromium.launch(
  process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
)
try {
  for (const theme of ['light', 'dark']) {
    for (const [name, width] of [
      ['desktop', 1440],
      ['phone', 390],
    ]) {
      const ctx = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce' })
      // A first visit, with the consent banner already answered so it doesn't cover the page.
      await ctx.addInitScript((t) => {
        try {
          localStorage.setItem('theme', t)
          localStorage.setItem('cookie-consent', 'declined')
        } catch {}
      }, theme)
      const page = await ctx.newPage()
      await page.goto(new URL(path, base).href, { waitUntil: 'networkidle' })
      // The dev server's floating Next.js badge isn't part of the page.
      await page.addStyleTag({ content: 'nextjs-portal { display: none !important; }' })
      await page.screenshot({ path: `${out}/${name}-${theme}-fold.png` })
      await page.screenshot({ path: `${out}/${name}-${theme}-full.png`, fullPage: true })
      await runExample(page)
      if (!scenarios.length) {
        await page.screenshot({ path: `${out}/${name}-${theme}-after-example.png`, fullPage: true })
      }
      for (const label of scenarios) {
        await page.getByText(label, { exact: true }).first().click()
        await page.waitForTimeout(500)
        await page.screenshot({ path: `${out}/${name}-${theme}-after-example-${slug(label)}.png`, fullPage: true })
      }
      await ctx.close()
    }
  }
} finally {
  await browser.close()
}
console.log(`captured to ${out}`)
