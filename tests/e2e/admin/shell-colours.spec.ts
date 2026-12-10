/**
 * The shop's header, footer and same-day banner each take any colour (the owner's request,
 * 2026-12-10): Header → "Header colour", Footer → "Footer colour" and "Bottom bar colour", Site
 * settings → Promotions → "Banner colour" — the colour picker beside a hex box, as a page block's.
 * As the owner on a production build; reads the forms, saves nothing.
 */
import { expect, test } from '@playwright/test'

import { ACCOUNTS } from './accounts'
import { signIn } from './admin'

test.use({ viewport: { width: 1280, height: 900 } })
expect.configure({ timeout: 15_000 })

test('the header, the footer and the same-day banner each offer a colour', async ({ page }) => {
  await signIn(page, ACCOUNTS.owner.email)

  await page.goto('/admin/globals/shop-header')
  await expect(page.getByText('Header colour', { exact: true })).toBeVisible()
  await expect(page.locator('#field-background')).toBeVisible()
  await expect(page.getByLabel('Pick a colour')).toHaveCount(1)

  await page.goto('/admin/globals/shop-footer')
  await expect(page.getByText('Footer colour', { exact: true })).toBeVisible()
  await expect(page.getByText('Bottom bar colour', { exact: true })).toBeVisible()
  await expect(page.locator('#field-background')).toBeVisible()
  await expect(page.locator('#field-barBackground')).toBeVisible()

  await page.goto('/admin/globals/site-settings')
  const shop = page.getByRole('button', { name: /^Shop$/ })
  if ((await shop.count()) > 0) await shop.first().click()
  await page
    .getByRole('button', { name: /^Promotions$/ })
    .first()
    .click()
  await expect(page.getByText('Banner colour', { exact: true })).toBeVisible()
  // A typed hex moves the picker; nothing is saved.
  const hex = page.locator('#field-shop__promo__background')
  await hex.fill('#f4efe6')
  await expect(page.locator('.bc-field', { has: hex }).getByLabel('Pick a colour')).toHaveValue(
    '#f4efe6',
  )
})
