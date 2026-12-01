/**
 * A work's page on the gallery app (TASKS.md 25.7.a; 25.3.a; phase 25's **Done when**: deep zoom
 * on a production build at 390 and 1280). The page's pictures load — from the media origin when
 * the run names it (`E2E_MEDIA_ORIGIN`, the bucket's) — and the viewer is not loaded until asked:
 * "Zoom into the image" opens OpenSeadragon on the work's tile source (the IIIF `info.json` when
 * the pyramid exists, else the largest derivative), which answers 200 and draws, with no "cannot be
 * opened" notice and no WebGL, texture or CORS error. No response the page fetches carries a price.
 *
 * The pictures test needs object storage: with no bucket (gallery-serve.yml in CI) the seed makes no
 * web sizes and the media file route is staff-only, so the picture answers 403. It runs when the run
 * names the bucket's origin (E2E_MEDIA_ORIGIN), as playwright.config.ts keeps today's gallery
 * item.spec for where the media stack is. The no-price test runs everywhere.
 */
import { expect, test, type Response } from '@playwright/test'

import { axeClean, firstLink, MEDIA_ORIGIN, noPrice, PRICE } from './support'

test('the item page’s pictures load, and the deep-zoom viewer opens on the work', async ({
  page,
}) => {
  test.skip(!MEDIA_ORIGIN, 'needs object storage: set E2E_MEDIA_ORIGIN to the bucket’s origin')
  const errors: string[] = []
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  const item = await firstLink(page, '/antique-maps', 'a[href^="/product/"]')
  const pictures: Response[] = []
  page.on('response', (response) => {
    if (response.request().resourceType() === 'image') pictures.push(response)
  })
  const res = await page.goto(item)
  expect(res?.status(), item).toBe(200)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

  // The work's main picture is drawn, from the media origin.
  const main = page.locator('main img').first()
  await expect(main).toBeVisible()
  await expect
    .poll(() => main.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0))
    .toBe(true)
  const src = await main.evaluate((img: HTMLImageElement) => img.currentSrc)
  if (MEDIA_ORIGIN) expect(new URL(src).origin, 'the picture is the bucket’s').toBe(MEDIA_ORIGIN)
  const before = pictures.length

  // The viewer: opened by the button, drawing on its canvas.
  await page.getByRole('button', { name: 'Zoom into the image' }).click()
  const viewport = page.locator('div[role="group"] .openseadragon-canvas').first()
  await expect(viewport).toBeVisible({ timeout: 30_000 })
  await expect(page.locator('.openseadragon-canvas canvas').first()).toBeAttached()
  await expect(page.getByText('Scroll or pinch to zoom.', { exact: false })).toBeVisible()
  // The tile source answered: a picture (or IIIF tile / info.json) after the click, all 200.
  await expect.poll(() => pictures.length, { timeout: 30_000 }).toBeGreaterThan(before)
  await page.waitForTimeout(1_000)
  const viewerPictures = pictures.slice(before)
  for (const each of viewerPictures) expect(each.status(), each.url()).toBeLessThan(400)
  if (MEDIA_ORIGIN) {
    for (const each of viewerPictures) {
      expect(new URL(each.url()).origin, 'the viewer reads the media origin').toBe(MEDIA_ORIGIN)
    }
  }
  await expect(page.getByText('This image cannot be opened in the viewer just now.')).toHaveCount(0)
  await page.getByRole('button', { name: 'Zoom in' }).first().click()
  expect(errors.filter((text) => /webgl|texture|cors/i.test(text))).toEqual([])
  await page.screenshot({ path: test.info().outputPath('viewer.png') })
  await axeClean(page, 'item with the viewer open')
})

test('no price anywhere on a work’s page: text, HTML, RSC or JSON', async ({ page }) => {
  const item = await firstLink(page, '/antique-maps', 'a[href^="/product/"]')
  const bodies: Promise<string>[] = []
  page.on('response', (response) => {
    const type = response.headers()['content-type'] ?? ''
    if (/text\/html|text\/x-component|application\/json/.test(type)) {
      bodies.push(response.text().catch(() => ''))
    }
  })
  await page.goto(item)
  await noPrice(page, item)
  const all = (await Promise.all(bodies)).join('\n')
  expect(all, 'no askingPrice in any response').not.toContain('askingPrice')
  expect(all.match(PRICE)?.[0] ?? null, 'no currency figure in any response').toBeNull()
})
