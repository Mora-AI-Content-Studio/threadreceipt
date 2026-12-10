import { expect, type Page } from '@playwright/test'

/** Wait until no button is busy and every button shows one label, so a capture shows the settled page. */
export async function settle(page: Page): Promise<void> {
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0)
  await expect(page.locator('button [class*="_loader"]')).toHaveCount(0)
  await page.waitForFunction(() =>
    [...document.querySelectorAll('button')].every((b) => b.querySelectorAll('[class*="_labelPhase"]').length <= 1),
  )
}
