// Captures the page for the blind first-visit review (docs/design/ux-review.md): full page in light and dark, desktop
// and phone, plus the result area after a sample is picked. One browser, closed in finally (machine rules).
// Usage: BASE_URL=http://localhost:3471 node apps/web/scripts/ux-capture.mjs <out-dir>
import { mkdirSync } from 'node:fs'
import { chromium } from '@playwright/test'

const base = process.env.BASE_URL ?? 'http://localhost:3417'
const out = process.argv[2]
if (!out) throw new Error('usage: ux-capture.mjs <out-dir>')
mkdirSync(out, { recursive: true })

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
      await page.goto(base, { waitUntil: 'networkidle' })
      // The dev server's floating Next.js badge isn't part of the page.
      await page.addStyleTag({ content: 'nextjs-portal { display: none !important; }' })
      await page.screenshot({ path: `${out}/${name}-${theme}-fold.png` })
      await page.screenshot({ path: `${out}/${name}-${theme}-full.png`, fullPage: true })
      if (name === 'desktop') {
        await page.getByRole('button', { name: 'Thread with a gap' }).click()
        await page.locator('#result [role="status"]').waitFor()
        await page.locator('#result').screenshot({ path: `${out}/${name}-${theme}-picked-sample.png` })
      }
      await ctx.close()
    }
  }
} finally {
  await browser.close()
}
console.log(`captured to ${out}`)
