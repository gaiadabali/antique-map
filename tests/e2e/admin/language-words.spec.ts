/**
 * The admin says "language", never "locale" (the owner, 2026-12-10: "locale" confused the
 * editors): the language switcher above a page's form, as the owner on a production build. Reads
 * the form, saves nothing.
 */
import { expect, test } from '@playwright/test'

import { ACCOUNTS } from './accounts'
import { signIn } from './admin'

test.use({ viewport: { width: 1280, height: 900 } })

test('the language switcher is called Language', async ({ page }) => {
  await signIn(page, ACCOUNTS.owner.email)
  await page.goto('/admin/collections/pages')
  await page.locator('.table a, .cell-title a').first().click()
  const switcher = page.locator('.localizer')
  await expect(switcher).toBeVisible()
  await expect(switcher).toContainText('Language')
  await expect(switcher).not.toContainText(/locale/i)
})
