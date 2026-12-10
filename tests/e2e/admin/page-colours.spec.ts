/**
 * Every section of a shop page can take any background colour (the owner's request, 2026-12-10):
 * each block's form ends with "Background colour" — the browser's colour picker beside a hex box.
 * Picking fills the box, a typed hex moves the picker, the clear button empties both. As the owner
 * on a production build; works the form, saves nothing.
 */
import { expect, test, type Page } from '@playwright/test'

import { ACCOUNTS } from './accounts'
import { signIn } from './admin'

test.use({ viewport: { width: 1280, height: 900 } })
expect.configure({ timeout: 15_000 })

/** The shop page at `slug`: its id and how many sections it holds, through the admin's REST. */
async function pageAt(page: Page, slug: string): Promise<{ id: number; blocks: number }> {
  return page.evaluate(async (at) => {
    const res = await fetch(`/api/pages?where[slug][equals]=${at}&depth=0&limit=1&draft=true`, {
      credentials: 'include',
    })
    const docs = ((await res.json()) as { docs: { id: number; layout?: unknown[] }[] }).docs
    if (!docs[0]) throw new Error(`no page ${at}`)
    return { id: docs[0].id, blocks: docs[0].layout?.length ?? 0 }
  }, slug)
}

test('every section of a shop page takes any background colour, picked or typed', async ({
  page,
}) => {
  await signIn(page, ACCOUNTS.owner.email)
  await page.goto('/admin/collections/pages')
  const home = await pageAt(page, 'home')
  expect(home.blocks).toBeGreaterThan(0)

  await page.goto(`/admin/collections/pages/${home.id}`)
  await page
    .locator('.tabs-field__tab-button', { hasText: /^Content$/ })
    .first()
    .click()
  const showAll = page.getByRole('button', { name: 'Show All' })
  await expect(showAll.first()).toBeVisible()
  await showAll.first().click()
  await page.waitForLoadState('networkidle')

  // One colour per section, the hero's two halves one each.
  await expect(page.locator('.bc-field')).toHaveCount(home.blocks + 1)
  await expect(page.locator('#field-layout__0__background')).toBeAttached()
  await expect(page.locator('#field-layout__0__pictureBackground')).toBeAttached()
  await expect(page.getByText('Words side colour')).toBeVisible()
  await expect(page.getByText('Picture side colour')).toBeVisible()
  const field = page.locator('.bc-field').nth(2)
  const hex = field.getByRole('textbox', { name: 'Hex code' })
  const picker = field.getByLabel('Pick a colour')
  await field.scrollIntoViewIfNeeded()
  await expect(hex).toHaveValue('')

  // A typed hex moves the picker; a picked colour fills the box.
  await hex.fill('#3B2A1E')
  await expect(picker).toHaveValue('#3b2a1e')
  await picker.fill('#f4efe6')
  await expect(hex).toHaveValue('#f4efe6')
  await page.screenshot({ path: test.info().outputPath('page-colour-1280.png') })

  // The clear button gives the section its usual colour back.
  await field.getByRole('button', { name: 'Use the usual colour' }).click()
  await expect(hex).toHaveValue('')

  // The self-filling sections are blocks too, so each can be placed and coloured.
  await page.getByRole('button', { name: 'Add Section' }).last().click()
  for (const name of [
    'Same-day promise (automatic)',
    'Wall Decor rail (automatic)',
    'Latest articles (automatic)',
    'Stores (automatic)',
  ]) {
    await expect(page.getByText(name, { exact: true })).toBeVisible()
  }
  await page.keyboard.press('Escape')
  // Nothing was saved: the form is left without pressing Save.
})

test('the Shop, Collections and Articles pages are block pages too, their listing a block', async ({
  page,
}) => {
  await signIn(page, ACCOUNTS.owner.email)
  await page.goto('/admin/collections/pages')
  for (const [slug, listing] of [
    ['shop', 'Shop: sections and products (automatic)'],
    ['collections', 'Collections grid (automatic)'],
    ['articles', 'Articles list (automatic)'],
  ] as const) {
    const at = await pageAt(page, slug)
    expect(at.blocks, slug).toBeGreaterThan(0)
    await page.goto(`/admin/collections/pages/${at.id}`)
    await page
      .locator('.tabs-field__tab-button', { hasText: /^Content$/ })
      .first()
      .click()
    await expect(page.getByText(listing, { exact: true }).first()).toBeVisible()
    // A folded block draws none of its fields: unfold them.
    await page.getByRole('button', { name: 'Show All' }).first().click()
    await expect(page.locator('.bc-field')).toHaveCount(at.blocks)
  }
})
