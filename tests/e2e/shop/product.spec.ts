/**
 * The shop product page (6.1.c; ticket 6qa-r3 point 2): at 390 px a seeded product with variants
 * loads, the variant picker changes the variant and its price, Add to cart works against the real
 * bag (`addToBagAction`), and the zero-stock product's add button is disabled and a forced post of
 * the same action is refused. Axe is clean at 390 and 1280 px on both a variant product and the
 * zero-stock product. No `data-testid` is added to product code — every locator is a real role or
 * the lexicon's own text (the same strings `engine/apps/web/src/sites/shop/product/copy.ts` and
 * `engine/apps/web/src/sites/shop/bag/copy.ts` render).
 *
 * Products are never hard-coded: `findCandidates` reads the live `/api/products` list (published
 * only, the same access rule a visitor's browser gets) and loads each product page to find, from
 * the real rendered markup, one with a working (non-disabled) variant picker whose variants carry
 * different prices, and one whose add button is disabled (out of stock everywhere). A worktree
 * without either is a setup gap (`docs/gates/phase-6-checks.md` §6.1.c, ticket 6qa.md step 1), and
 * the suite fails loudly rather than skipping (rule 6: "a missing product is a failure").
 */
import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

import {
  BASE_URL,
  findCandidates,
  PORT,
  PRICE,
  SHOP_ORIGIN,
  type Candidates,
} from './product-candidates'

const SHOTS = process.env.PHASE6_SHOTS

async function shoot(page: Page, name: string) {
  if (!SHOTS) return
  const { mkdirSync } = await import('node:fs')
  mkdirSync(SHOTS, { recursive: true })
  await page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: true, animations: 'disabled' })
}

/**
 * Clicks the real "Add to cart" button on `slug`'s own page, in a throwaway browser context the
 * test closes right after — so the click's real, successful add never touches the calling test's
 * own bag — and returns the exact POST it sent: the request Next's client runtime makes for a
 * `useActionState` form action (a `Next-Action` header naming the function, a multipart body of
 * the form's own named fields). Replaying it with a field swapped is the only way to force the
 * action without inventing a route.
 */
async function captureAddToBagRequest(
  page: Page,
  slug: string,
): Promise<{ url: string; headers: Record<string, string>; body: string }> {
  const browser = page.context().browser()
  if (browser === null) throw new Error('capturing the add-to-bag request needs a real browser')
  const captureContext = await browser.newContext()
  const capturePage = await captureContext.newPage()
  await capturePage.goto(`${SHOP_ORIGIN}/product/${slug}`)
  const [addRequest] = await Promise.all([
    capturePage.waitForRequest(
      (req) => req.method() === 'POST' && req.headers()['next-action'] !== undefined,
    ),
    capturePage.getByRole('button', { name: 'Add to cart' }).click(),
  ])
  const url = addRequest.url()
  const headers = addRequest.headers()
  const body = (addRequest.postDataBuffer() ?? Buffer.from('')).toString('utf8')
  await captureContext.close()
  return { url, headers, body }
}

async function axeClean(page: Page, label: string) {
  const { violations } = await new AxeBuilder({ page }).analyze()
  const found = violations.map(
    ({ id, impact, nodes }) => `${impact ?? 'unknown'} ${id}: ${nodes.map((n) => n.target).join()}`,
  )
  expect(found, label).toEqual([])
}

test.describe('Shop product page (6.1.c)', () => {
  let candidates: Candidates

  test.beforeAll(async ({ playwright }) => {
    const request = await playwright.request.newContext()
    candidates = await findCandidates(request)
    await request.dispose()
  })

  test('a seeded product with variants loads at 390 px; the picker changes variant and price', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    const response = await page.goto(`/product/${candidates.withVariants.slug}`)
    expect(response?.status()).toBe(200)

    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    const radios = page.getByRole('radio')
    await expect(radios).toHaveCount(candidates.withVariants.variantLabels.length)

    const first = page.getByRole('radio', { name: candidates.withVariants.variantLabels[0] })
    const second = page.getByRole('radio', { name: candidates.withVariants.variantLabels[1] })
    await expect(first).toBeChecked()
    await expect(second).not.toBeChecked()

    // The options are sizes (TASKS.md 28.2), unless they are the finishes (Mounted, Framed).
    const finishes = candidates.withVariants.variantLabels.every((l) => /mounted|framed/i.test(l))
    await expect(page.locator('[id$="-legend"]')).toContainText(finishes ? 'Option:' : 'Size:')

    const priceBefore = await page.locator(PRICE).first().textContent()
    await second.check()
    await expect(second).toBeChecked()
    await expect(first).not.toBeChecked()
    const priceAfter = await page.locator(PRICE).first().textContent()
    expect(priceAfter, 'the price text changes with the chosen variant').not.toBe(priceBefore)

    await shoot(page, 'product-variants-390')
    await axeClean(page, 'product with variants, 390px')
  })

  test('axe is clean on the variant product at 1280 px', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    const response = await page.goto(`/product/${candidates.withVariants.slug}`)
    expect(response?.status()).toBe(200)
    await shoot(page, 'product-variants-1280')
    await axeClean(page, 'product with variants, 1280px')
  })

  test('"About this product" sits under the price, folded behind Read more; the rail under the page shows more prints', async ({
    page,
  }) => {
    // The UI/UX revision of 2026-12-07 (About under the price, more prints under the page) and the
    // owner's feedback of 2026-12-08 (a long text folded behind Read more).
    for (const width of [390, 1280]) {
      await page.setViewportSize({ width, height: 844 })
      const slug = candidates.withVariants.slug
      await page.goto(`/product/${slug}`)
      const about = page.locator('#product-about')
      if ((await about.count()) > 0) {
        // In the details' column, above Add to cart.
        const aboutBox = await about.boundingBox()
        const addBox = await page
          .getByRole('button', { name: /add to cart/i })
          .first()
          .boundingBox()
        if (width > 900) expect(aboutBox!.y).toBeLessThan(addBox!.y)
        const more = page.getByRole('button', { name: 'Read more' })
        if ((await more.count()) > 0) {
          await more.click()
          await expect(page.getByRole('button', { name: 'Read less' })).toHaveAttribute(
            'aria-expanded',
            'true',
          )
        }
      }
      // "More Mounted Art Prints", or "More prints" for a product without a collection.
      const rail = page.getByRole('heading', { name: /^More / })
      await expect(rail).toBeVisible()
      const cards = rail.locator('xpath=ancestor::section[1]').locator('a[href*="/product/"]')
      expect(await cards.count()).toBeGreaterThan(0)
      await expect(cards.and(page.locator(`[href$="/product/${slug}"]`))).toHaveCount(0)
      await shoot(page, `product-more-${width}`)
    }
    await axeClean(page, 'product with more prints, 1280px')
  })

  test('Add to cart works: choosing a variant and pressing Add to cart adds it, and pressing again raises its quantity to 2', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(`/product/${candidates.withVariants.slug}`)

    const variantLabel = candidates.withVariants.variantLabels[1]!
    const variant = page.getByRole('radio', { name: variantLabel })
    await variant.check()
    await expect(variant).toBeChecked()

    const addButton = page.getByRole('button', { name: 'Add to cart' })
    const addedStatus = page.getByRole('status').filter({ hasText: 'Added to your cart.' })

    await expect(addButton).toBeEnabled()
    await addButton.click()
    await expect(addedStatus).toBeVisible()

    await shoot(page, 'product-added-bag-390')

    await page.goto('/cart')
    const line = page.getByRole('listitem').filter({ hasText: variantLabel })
    await expect(line).toBeVisible()
    await expect(line.getByRole('group', { name: 'Quantity' })).toContainText('1')

    // Pressing again, same product and variant, merges into the same line (`addToBag`'s
    // `updated` outcome) rather than adding a second one.
    await page.goto(`/product/${candidates.withVariants.slug}`)
    await variant.check()
    await expect(variant).toBeChecked()
    await addButton.click()
    await expect(addedStatus).toBeVisible()

    await page.goto('/cart')
    await expect(page.getByRole('listitem').filter({ hasText: variantLabel })).toHaveCount(1)
    await expect(line.getByRole('group', { name: 'Quantity' })).toContainText('2')
  })

  test('the zero-stock product shows "Out of stock" at 390 px, has no working add button, and a forced post of the real add action is refused', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    const response = await page.goto(`/product/${candidates.outOfStock.slug}`)
    expect(response?.status()).toBe(200)

    const addButton = page.getByRole('button', { name: 'Out of stock' })
    await expect(addButton).toBeVisible()
    await expect(addButton).toBeDisabled()
    await expect(page.getByText('Out of stock').first()).toBeVisible()

    await shoot(page, 'product-out-of-stock-390')
    await axeClean(page, 'out-of-stock product, 390px')

    // The real add-to-bag server action (`addToBagAction`), forced: captured from the enabled
    // variant product's own request in a throwaway browser context (so this test's own, still
    // empty, bag cookie is never touched by that real click), then replayed on this page's
    // session with the zero-stock product's id swapped in for the captured one and no variant —
    // no invented route, the exact POST the enabled page's button sends.
    const captured = await captureAddToBagRequest(page, candidates.withVariants.slug)
    const forcedBody = captured.body
      .replace(/(name="productId"\r\n\r\n)\d+/, `$1${candidates.outOfStock.id}`)
      .replace(/(name="variantSku"\r\n\r\n)[^\r\n]*/, '$1')
    const headers = { ...captured.headers, host: `shop.localhost:${PORT}` }
    delete headers['content-length']
    delete headers['cookie']
    // `page.request` uses Node's resolver, which may not know `*.localhost` (this file's own
    // note on `BASE_URL`); the captured URL's path, posted at the plain IP with the real `Host`
    // header above, reaches the same vhost the browser posted to.
    const forcedUrl = captured.url.replace(/^https?:\/\/[^/]+/, BASE_URL)

    const forced = await page.request.post(forcedUrl, {
      headers,
      data: Buffer.from(forcedBody, 'utf8'),
    })
    expect(
      forced.ok(),
      'the forced post reaches the action (refused by outcome, not a transport error)',
    ).toBeTruthy()

    await page.goto('/cart')
    await expect(page.getByText('Your cart is empty')).toBeVisible()
    // The empty cart's words sit centred in the page (the owner, 2026-12-09).
    const width = page.viewportSize()!.width
    const back = (await page
      .getByRole('main')
      .getByRole('link', { name: /start browsing/i })
      .boundingBox())!
    expect(Math.abs(back.x + back.width / 2 - width / 2), 'the way back centred').toBeLessThan(4)
    for (const part of [
      page.getByRole('heading', { level: 1 }),
      page.getByText('Your cart is empty'),
    ]) {
      expect(await part.evaluate((el) => getComputedStyle(el).textAlign)).toBe('center')
    }
  })

  test('axe is clean on the out-of-stock product at 1280 px', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    const response = await page.goto(`/product/${candidates.outOfStock.slug}`)
    expect(response?.status()).toBe(200)
    await shoot(page, 'product-out-of-stock-1280')
    await axeClean(page, 'out-of-stock product, 1280px')
  })
})
