/**
 * The product page's gallery with several pictures (the owner's feedback of 2026-12-08): the stage
 * swipes between them and the arrows and thumbnails follow — on a production build, at 390 and
 * 1280 px, axe clean. The enlarged dialog shows one picture, as before. Reads the published
 * products over Payload's REST; skips when none has more than one picture.
 */
import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

import { BASE_URL, HOST_HEADER } from './product-candidates'

async function axeClean(page: Page, label: string) {
  const { violations } = await new AxeBuilder({ page }).analyze()
  const found = violations.map(
    ({ id, impact, nodes }) => `${impact ?? 'unknown'} ${id}: ${nodes.map((n) => n.target).join()}`,
  )
  expect(found, label).toEqual([])
}

test.describe('Shop product gallery', () => {
  test('a product with several pictures swipes between them; the arrows and thumbnails follow', async ({
    page,
    request,
  }) => {
    // The owner's feedback of 2026-12-08.
    const res = await request.get(`${BASE_URL}/api/products?limit=100&depth=0`, {
      headers: HOST_HEADER,
    })
    const { docs } = (await res.json()) as { docs: { slug: string; images?: unknown[] }[] }
    const many = docs.find((doc) => (doc.images?.length ?? 0) > 1)
    test.skip(!many, 'no published product with more than one picture')
    const views = page.getByRole('list', { name: 'Other views' })

    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(`/product/${many!.slug}`)
    const track = page.locator('[class*="_track"]')
    await track.evaluate((row) => row.scrollTo({ left: row.clientWidth }))
    await expect(views.getByRole('button', { name: 'View 2' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await expect(page.getByRole('button', { name: 'Next view' })).toBeHidden()

    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto(`/product/${many!.slug}`)
    await expect(page.getByRole('button', { name: 'Previous view' })).toBeDisabled()
    await page.getByRole('button', { name: 'Next view' }).click()
    await expect(views.getByRole('button', { name: 'View 2' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await expect
      .poll(() => track.evaluate((row) => Math.round(row.scrollLeft / row.clientWidth)))
      .toBe(1)
    await views.getByRole('button', { name: 'View 1' }).click()
    await expect
      .poll(() => track.evaluate((row) => Math.round(row.scrollLeft / row.clientWidth)))
      .toBe(0)
    await axeClean(page, 'product gallery with several pictures, 1280px')
  })
})
