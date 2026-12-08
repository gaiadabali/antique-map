/**
 * Partner sign-in on the shop app (TASKS.md 23.6.a). Since the owner's feedback of 2026-12-08 the
 * partnership page carries no "Already a partner" box: the page ends at the enquiry, with no
 * password field anywhere on it. The sign-in block stays in the page builder, and its server
 * action keeps its unit tests (`storefront/src/server/shop/partners/sign-in.test.ts`).
 */
import { expect, test } from '@playwright/test'

import { axeClean, noOverflow, record, SHOP_ORIGIN, WIDTHS } from './support'

test('the partnership page carries no partner sign-in', async ({ page }) => {
  const answer = await page.goto(`${SHOP_ORIGIN}/collaboration`)
  expect(answer?.status()).toBe(200)
  const main = page.locator('main')
  await expect(main.locator('section#apply form')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Sign in to your prices.' })).toHaveCount(0)
  await expect(main.locator('section#signin')).toHaveCount(0)
  await expect(main.locator('input[type="password"]')).toHaveCount(0)
  for (const viewport of WIDTHS) {
    await page.setViewportSize(viewport)
    await noOverflow(page, `partnership at ${viewport.width}`)
    await axeClean(page, `partnership at ${viewport.width}`)
  }
  await record('partner', { signInBoxShown: false })
})
