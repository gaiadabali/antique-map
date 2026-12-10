/**
 * Every section of a shop page that shows a picture lets the editor choose it (the owner's request,
 * 2026-12-10): a numbered step, the bridge to the gallery's two pictures, the story's two, the
 * home's hero; on the partnership page its hero and each offer's two. Empty, each keeps its
 * stand-in. As the owner on a production build; reads the forms, saves nothing.
 */
import { expect, test, type Page } from '@playwright/test'

import { ACCOUNTS } from './accounts'
import { signIn } from './admin'

test.use({ viewport: { width: 1280, height: 900 } })
// A long page's form draws its unfolded rows slowly.
expect.configure({ timeout: 15_000 })

/** The shop page's id at `slug`, read through the admin's own REST in the signed-in browser. */
async function pageId(page: Page, slug: string): Promise<number> {
  return page.evaluate(async (at) => {
    const res = await fetch(`/api/pages?where[slug][equals]=${at}&depth=0&limit=1&draft=true`, {
      credentials: 'include',
    })
    const docs = ((await res.json()) as { docs: { id: number }[] }).docs
    if (!docs[0]) throw new Error(`no page ${at}`)
    return docs[0].id
  }, slug)
}

/** Opens the page form's Content tab (the admin keeps the last tab a person had open). */
async function openContent(page: Page, id: number) {
  await page.goto(`/admin/collections/pages/${id}`)
  await page
    .locator('.tabs-field__tab-button', { hasText: /^Content$/ })
    .first()
    .click()
  // A folded block draws none of its fields: unfold every list, the nested ones as they appear.
  const showAll = page.getByRole('button', { name: 'Show All' })
  await expect(showAll.first()).toBeVisible()
  for (let seen = 0; seen < (await showAll.count()); seen += 1) {
    await showAll.nth(seen).click()
  }
  // The unfolded rows draw their fields as the form state arrives.
  await page.waitForLoadState('networkidle')
}

/** The upload fields of the page's form whose path ends with `suffix`. */
const uploads = (page: Page, suffix: string) =>
  page.locator(`[id^="field-layout__"][id$="${suffix}"]`)

test('a shop page offers a picture wherever a section shows one', async ({ page }) => {
  await signIn(page, ACCOUNTS.owner.email)
  await page.goto('/admin/collections/pages')

  await openContent(page, await pageId(page, 'home'))
  await expect(uploads(page, '__steps__0__image').first()).toBeAttached()
  // The story's pair and the bridge's pair: two sections, two pictures each.
  await expect(uploads(page, '__firstImage')).toHaveCount(2)
  await expect(uploads(page, '__secondImage')).toHaveCount(2)

  await openContent(page, await pageId(page, 'partnership'))
  await expect(uploads(page, '__image').first()).toBeAttached()
  await expect(uploads(page, '__firstImage').first()).toBeAttached()
  await expect(uploads(page, '__secondImage').first()).toBeAttached()
})
