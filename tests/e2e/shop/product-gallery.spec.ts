/**
 * The product page's gallery with several pictures (the UI/UX revisions of 2026-12-07 and
 * 2026-12-08; the owner's feedback of 2026-12-08 and 2026-12-09): the stage swipes between them,
 * the arrows at its sides (on a phone too) go round, and the nodes and the thumbnails follow;
 * enlarged, the pictures slide the same way in the dialog, and leaving it the stage shows the view
 * the dialog was left on, its arrows light on its dark frame — on a production build, at 390 and
 * 1280 px, axe clean. Reads the published products over Payload's REST; skips when none has
 * more than one picture.
 */
import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Locator, type Page } from '@playwright/test'

import { BASE_URL, HOST_HEADER } from './product-candidates'

async function axeClean(page: Page, label: string) {
  const { violations } = await new AxeBuilder({ page }).analyze()
  const found = violations.map(
    ({ id, impact, nodes }) => `${impact ?? 'unknown'} ${id}: ${nodes.map((n) => n.target).join()}`,
  )
  expect(found, label).toEqual([])
}

/** Which view a track stands on: one view is one track's width. */
const standing = (track: Locator) =>
  track.evaluate((row) => Math.round(row.scrollLeft / row.clientWidth))

test.describe('Shop product gallery', () => {
  test('a product with several pictures swipes between them; the arrows and thumbnails follow', async ({
    page,
    request,
  }) => {
    const res = await request.get(`${BASE_URL}/api/products?limit=100&depth=0`, {
      headers: HOST_HEADER,
    })
    const { docs } = (await res.json()) as { docs: { slug: string; images?: unknown[] }[] }
    const many = docs.find((doc) => (doc.images?.length ?? 0) > 1)
    test.skip(!many, 'no published product with more than one picture')
    const views = page.getByRole('list', { name: 'Other views' })
    // The stage's track: the first in the page (the dialog's is only there while it is open).
    const track = page.locator('[class*="_track"]').first()
    // The view in sight is the stage's one button that enlarges it; the others are inert.
    const enlarge = page.locator('button[aria-label="Enlarge"]:not([inert])')

    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(`/product/${many!.slug}`)
    await track.evaluate((row) => row.scrollTo({ left: row.clientWidth }))
    await expect(views.getByRole('button', { name: 'View 2' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    // On a phone the arrows stand on the stage's edges too.
    await expect(page.getByRole('button', { name: 'Next view' })).toBeVisible()

    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto(`/product/${many!.slug}`)
    // The views the page draws (a picture the page cannot show is left out).
    const count = await views.getByRole('button').count()
    // The arrows go round: from the first view, Previous slides to the last.
    await page.getByRole('button', { name: 'Previous view' }).click()
    await expect.poll(() => standing(track)).toBe(count - 1)
    await views.getByRole('button', { name: 'View 1' }).click()
    await expect.poll(() => standing(track)).toBe(0)
    await page.getByRole('button', { name: 'Next view' }).click()
    await expect(views.getByRole('button', { name: 'View 2' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await expect.poll(() => standing(track)).toBe(1)

    // Enlarged, the pictures slide too (the owner, 2026-12-09): the frame stays in the window,
    // the arrow moves the dialog's track, and leaving it the stage shows the same view.
    await enlarge.click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    const dialogTrack = dialog.getByRole('group', { name: 'Other views' })
    await expect.poll(() => standing(dialogTrack)).toBe(1)
    const frame = (await dialog.locator('[class*="_frame"]').boundingBox())!
    expect(frame.x, 'the frame starts inside the window').toBeGreaterThanOrEqual(0)
    expect(frame.x + frame.width, 'and ends inside it').toBeLessThanOrEqual(1280)
    // The arrows show on the dialog's dark frame (the owner, 2026-12-10): light, as the close
    // button is, never dark on dark.
    const closeColour = await dialog
      .getByRole('button', { name: 'Close' })
      .evaluate((button) => getComputedStyle(button).color)
    for (const name of ['Previous view', 'Next view']) {
      const arrow = dialog.getByRole('button', { name })
      await expect(arrow).toBeVisible()
      expect(await arrow.evaluate((button) => getComputedStyle(button).color), name).toBe(
        closeColour,
      )
    }
    await dialog.getByRole('button', { name: 'Next view' }).click()
    await expect.poll(() => standing(dialogTrack)).toBe(2 % count)
    await dialog.getByRole('button', { name: 'Previous view' }).click()
    await expect.poll(() => standing(dialogTrack)).toBe(1)
    await dialog.getByRole('button', { name: 'Next view' }).click()
    await expect.poll(() => standing(dialogTrack)).toBe(2 % count)
    await axeClean(page, 'product gallery enlarged, 1280px')
    await page.keyboard.press('Escape')
    await expect.poll(() => standing(track)).toBe(2 % count)

    // On a phone the dialog's track swipes.
    await page.setViewportSize({ width: 390, height: 844 })
    await enlarge.click()
    const phoneFrame = (await dialog.locator('[class*="_frame"]').boundingBox())!
    expect(phoneFrame.x + phoneFrame.width, 'the frame fits a phone').toBeLessThanOrEqual(390)
    await dialogTrack.evaluate((row) => row.scrollTo({ left: 0 }))
    await expect.poll(() => standing(dialogTrack)).toBe(0)
    await page.keyboard.press('Escape')
    await expect(views.getByRole('button', { name: 'View 1' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await axeClean(page, 'product gallery with several pictures, 390px')
  })
})
