/**
 * Search engines and sharing in the admin (the owner's requests of 2026-12-08), as the owner on a
 * production build at 1280 px: a product’s, a category’s and a page’s Search engines section
 * hold a focus keyword, a sharing picture and the share preview — the card a link makes, read
 * live from the form, with where the keyword appears; a page has no Site field and a Preview
 * button that opens the page in a new tab. Screenshots go to `SHARE_SHOTS` when set.
 */
import { expect, test, type Page } from '@playwright/test'

import { ACCOUNTS } from './accounts'
import { signIn } from './admin'
import { sql } from './local.mjs'

const shot = async (page: Page, name: string) => {
  if (process.env.SHARE_SHOTS) {
    await page.screenshot({ path: `${process.env.SHARE_SHOTS}/${name}.png`, fullPage: true })
  }
}

async function openSearchEngines(page: Page) {
  await expect(page.locator('#field-slug')).toBeVisible()
  const tab = page.getByRole('button', { name: /^Search engines$/ })
  if ((await tab.count()) > 0) await tab.first().click()
  // The product editor folds it (`foldSections`): a collapsible whose toggle is its own button.
  const fold = page.locator('.collapsible', { hasText: 'Search engines' })
  const keyword = page.locator('#field-seo__focusKeyword')
  if ((await fold.count()) > 0) {
    await expect(async () => {
      if (!(await keyword.isVisible()))
        await fold.first().locator('.collapsible__toggle-wrap').click()
      await expect(keyword).toBeVisible({ timeout: 2_000 })
    }).toPass({ timeout: 30_000 })
  }
  await expect(keyword).toBeVisible()
}

test.use({ viewport: { width: 1280, height: 900 } })

test('a product’s share preview follows the form, and checks the focus keyword', async ({
  page,
}) => {
  const id = sql(
    `SELECT p.id FROM products p JOIN products_locales l ON l._parent_id = p.id AND l._locale = 'en'
      WHERE p._status = 'published' ORDER BY p.id LIMIT 1`,
  )
  await signIn(page, ACCOUNTS.owner.email)
  await page.goto(`/admin/collections/products/${id}?locale=en`)
  await openSearchEngines(page)

  const preview = page.locator('.share-preview')
  await expect(preview).toBeVisible()
  const name = await page.locator('#field-name').inputValue()
  await expect(preview.locator('.share-preview__title')).toHaveText(name.slice(0, 70).trim())
  await expect(preview.locator('.share-preview__note')).toContainText('the name or title')
  await expect(preview.locator('.share-preview__picture img')).toHaveAttribute('src', /\S/)

  await page.locator('#field-seo__title').fill('Old Bali map, museum-grade print')
  await expect(preview.locator('.share-preview__title')).toHaveText(
    'Old Bali map, museum-grade print',
  )
  await page.locator('#field-seo__focusKeyword').fill('bali map')
  const checks = preview.locator('.share-preview__checks li')
  await expect(checks).toHaveCount(3)
  await expect(checks.first()).toHaveAttribute('data-found', 'true')
  await shot(page, 'product-share-preview')
})

test('a category’s Search engines tab holds a focus keyword and the share preview', async ({
  page,
}) => {
  const id = sql(`SELECT id FROM categories ORDER BY id LIMIT 1`)
  test.skip(id === '', 'no category')
  await signIn(page, ACCOUNTS.owner.email)
  await page.goto(`/admin/collections/categories/${id}?locale=en`)
  await openSearchEngines(page)

  const preview = page.locator('.share-preview')
  await expect(preview).toBeVisible()
  await page.locator('#field-seo__title').fill('Bali wall maps and prints')
  await expect(preview.locator('.share-preview__title')).toHaveText('Bali wall maps and prints')
  await page.locator('#field-seo__focusKeyword').fill('wall maps')
  await expect(preview.locator('.share-preview__checks li').first()).toHaveAttribute(
    'data-found',
    'true',
  )
  await shot(page, 'category-share-preview')
})

test('a page has no Site field, a Preview button and a share preview', async ({
  page,
  context,
}) => {
  const id = sql(
    // The shop's own CMS has no `site` column: its pages are all the shop's.
    `SELECT id FROM pages p WHERE slug = 'home' AND coalesce(to_jsonb(p)->>'site', 'shop') = 'shop' LIMIT 1`,
  )
  test.skip(id === '', 'no shop home page')
  await signIn(page, ACCOUNTS.owner.email)
  await page.goto(`/admin/collections/pages/${id}?locale=en`)
  await expect(page.locator('#field-slug')).toBeVisible()
  await expect(page.locator('label', { hasText: /^Site/ })).toHaveCount(0)

  const opened = context.waitForEvent('page')
  await page
    .getByRole('link', { name: /^Preview$/ })
    .first()
    .click()
  const tab = await opened
  await tab.waitForLoadState()
  expect(new URL(tab.url()).pathname).not.toContain('/admin')
  await tab.close()

  await openSearchEngines(page)
  const preview = page.locator('.share-preview')
  await expect(preview).toBeVisible()
  await expect(preview.locator('.share-preview__title')).not.toHaveText('')
  await shot(page, 'page-share-preview')
})
