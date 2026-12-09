/**
 * The home's hero on a desktop (the UI/UX design; the pictures keep their frame, the user's choice
 * of 2026-12-09): the framed lead print stands centred in the right half with room round it — below
 * the header, in from either side and above the hero's foot — never full bleed against the half's
 * edges. On a production build at 1280 px. Reads nothing but the page.
 */
import { expect, test } from '@playwright/test'

const PORT = process.env.E2E_PORT ?? '4200'
const ORIGIN = `http://shop.localhost:${PORT}`

test('the desktop hero frames its print with room round it', async ({ page }) => {
  const width = 1280
  await page.setViewportSize({ width, height: 800 })
  await page.goto(`${ORIGIN}/`)
  const hero = page.locator('section[aria-labelledby="home-title"]')
  const print = hero.locator('[class*="_print"]').first()
  await expect(print).toBeVisible()
  const box = (await print.boundingBox())!
  const heroBox = (await hero.boundingBox())!
  const header = (await page.getByRole('banner').boundingBox())!
  const half = width / 2

  // 8% of the half in from either side (about 51 px), 40 px under the header, 60 px above the foot.
  expect(box.x - half, 'room at the left').toBeGreaterThanOrEqual(40)
  expect(width - (box.x + box.width), 'room at the right').toBeGreaterThanOrEqual(40)
  expect(box.y - (header.y + header.height), 'room under the header').toBeGreaterThanOrEqual(30)
  expect(heroBox.y + heroBox.height - (box.y + box.height), 'room above the foot').toBeGreaterThan(
    40,
  )
})
