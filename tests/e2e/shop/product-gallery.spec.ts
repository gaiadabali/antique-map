/**
 * The product page's gallery with several pictures (the owner's feedback of 2026-12-08): the stage
 * swipes between them and the arrows and thumbnails follow — on a production build, at 390 and
 * 1280 px, axe clean; enlarged, they swipe the same way (2026-12-09). Reads the published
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
    // Hovered, an arrow takes a ringed ink border (2026-12-09).
    const next = page.getByRole('button', { name: 'Next view' })
    const ring = () => next.evaluate((el) => getComputedStyle(el).boxShadow)
    expect(await ring()).toBe('none')
    await next.hover()
    await expect.poll(ring).toContain('inset')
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
    // Enlarged, the pictures swipe too (the owner, 2026-12-09): the frame stays in the window,
    // the arrow moves the dialog's row, and leaving it the stage shows the same view.
    await page.getByRole('button', { name: 'Enlarge' }).click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    const frame = (await dialog.locator('[class*="_frame"]').boundingBox())!
    expect(frame.x, 'the frame starts inside the window').toBeGreaterThanOrEqual(0)
    expect(frame.x + frame.width, 'and ends inside it').toBeLessThanOrEqual(1280)
    // No background behind the enlarged picture: no frame, no mat (the owner, 2026-12-09).
    const backgrounds = await dialog
      .locator('[class*="_frame"], [class*="_large"]')
      .evaluateAll((els) => els.map((el) => getComputedStyle(el).backgroundColor))
    expect(new Set(backgrounds)).toEqual(new Set(['rgba(0, 0, 0, 0)']))
    await dialog.getByRole('button', { name: 'Next view' }).click()
    const dialogTrack = dialog.locator('[class*="_dialogTrack"]')
    await expect
      .poll(() => dialogTrack.evaluate((row) => Math.round(row.scrollLeft / row.clientWidth)))
      .toBe(1)
    await axeClean(page, 'product gallery enlarged, 1280px')
    await page.keyboard.press('Escape')
    await expect(views.getByRole('button', { name: 'View 2' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await expect
      .poll(() => track.evaluate((row) => Math.round(row.scrollLeft / row.clientWidth)))
      .toBe(1)

    // On a phone the dialog's row swipes.
    await page.setViewportSize({ width: 390, height: 844 })
    await page.getByRole('button', { name: 'Enlarge' }).click()
    const phoneFrame = (await dialog.locator('[class*="_frame"]').boundingBox())!
    expect(phoneFrame.x + phoneFrame.width, 'the frame fits a phone').toBeLessThanOrEqual(390)
    await dialogTrack.evaluate((row) => row.scrollTo({ left: 0 }))
    await page.waitForTimeout(300)
    await page.keyboard.press('Escape')
    await expect(views.getByRole('button', { name: 'View 1' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await axeClean(page, 'product gallery with several pictures, 1280px')
  })
})
