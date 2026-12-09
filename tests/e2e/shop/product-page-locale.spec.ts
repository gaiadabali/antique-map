/**
 * The product page's fixed words in the visitor's language (TASKS.md 27.5.c): the page is in the
 * visitor's language and shows no delivery line until the owner writes one in
 * `site-settings.shop.productPage` (the owner's feedback of 2026-12-08). The two signal lines ("300gsm cotton · archival inks", "Printed in our own workshop")
 * are gone in both languages (the owner's feedback of 2026-11-19, TASKS.md 28.2). At 390 and
 * 1280 px.
 */
import { expect, test } from '@playwright/test'

import { createHref, SITES } from '../../../engine/packages/config/src/sites'

const PORT = process.env.E2E_PORT ?? '4200'
const API = `http://127.0.0.1:${PORT}`
const HOST = { Host: `shop.localhost:${PORT}` }
const href = createHref(SITES.shop)

/** The lines the owner had removed, in both languages: the two signals and the delivery line. */
const GONE = [
  /300gsm cotton · archival inks/i,
  /Printed in our own workshop/i,
  /Katun 300gsm · tinta arsip/i,
  /Dicetak di workshop kami sendiri/i,
  /Sent from the nearest store/i,
  /Dikirim dari toko terdekat/i,
]

for (const width of [390, 1280] as const) {
  test(`the product page's fixed words follow the language — ${width} px`, async ({
    page,
    request,
  }) => {
    await page.setViewportSize({ width, height: 900 })
    const products = await request.get(
      `${API}/api/products?limit=1&depth=0&where[site][equals]=shop`,
      { headers: HOST },
    )
    const slug = String(((await products.json()) as { docs: { slug?: string }[] }).docs[0]?.slug)
    expect(slug, 'a published shop product').not.toBe('undefined')

    for (const locale of ['id', 'en'] as const) {
      await page.goto(href('product', { slug }, locale))
      const main = page.locator('main')
      await expect(main.locator('h1').first()).toBeVisible()
      await expect(page.locator('html')).toHaveAttribute('lang', locale)
      for (const line of GONE) await expect(main.getByText(line)).toHaveCount(0)
    }
  })
}
