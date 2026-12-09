/**
 * The purchase path's accessibility pass (TASKS.md 10.2.b), on the shop host: product → bag →
 * checkout → order → tracking. Every page gets axe at 390 and 1280 px, a screenshot at both, its
 * accessibility tree, and a Tab walk; and the path is then walked WITH THE KEYBOARD ONLY — Tab to
 * "Add to cart" and Enter, Tab to "Checkout", fill the checkout by Tab and typing, Enter on "Continue
 * to payment" — so "operable by keyboard" (Requirement 12.3) is shown by doing it.
 *
 * It places a real order on the server it runs against (a local production build, simulate mode),
 * so it never runs against staging; `A11Y_STATE` names the file the Lighthouse run reads the bag
 * cookie and the order's tracking address from.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'

import { expect, test, type Page } from '@playwright/test'

import type { SmokeMetadata } from '../../../playwright.config'
import {
  axeBothWidths,
  ariaTree,
  shoot,
  slug,
  tabTo,
  tabWalk,
  walkMarkdown,
  writeEvidence,
  WIDTHS,
  type AxeRecord,
} from './audit'

const DENPASAR = { lat: '-8.6705', lng: '115.2126' }

async function audit(
  page: Page,
  name: string,
  axe: AxeRecord[],
  keyboard: string[],
): Promise<void> {
  axe.push(...(await axeBothWidths(page, `shop ${name}`)))
  for (const viewport of WIDTHS) {
    await page.setViewportSize(viewport)
    await shoot(page, `shop-${slug(name)}-${viewport.width}`)
  }
  await page.setViewportSize(WIDTHS[0])
  await ariaTree(page, `shop-${slug(name)}`)
  for (const viewport of WIDTHS) {
    await page.setViewportSize(viewport)
    const walk = await tabWalk(page)
    keyboard.push(walkMarkdown(name, viewport.width, walk))
    expect.soft(walk.problems, `${name} keyboard at ${viewport.width} px`).toEqual([])
  }
  await page.setViewportSize(WIDTHS[0])
}

/** The listing's first product links; the loop in the test keeps the first one that can be bought. */
async function sellableItems(page: Page, origin: string): Promise<string[]> {
  await page.goto(`${origin}/shop`)
  const links = await page
    .locator('main a[href^="/product/"]')
    .evaluateAll((els) => els.map((el) => (el as HTMLAnchorElement).getAttribute('href') ?? ''))
  return [...new Set(links)].slice(0, 16)
}

test('purchase path: axe, keyboard-only run and accessibility tree', async ({
  page,
  baseURL,
}, testInfo) => {
  test.setTimeout(600000)
  test.skip((testInfo.project.metadata as SmokeMetadata).site !== 'shop', 'the shop host only')
  const origin = (baseURL ?? '').replace(/\/$/, '')
  const axe: AxeRecord[] = []
  const keyboard: string[] = ['## shop: purchase path, keyboard walk\n\n']

  // 1. A product that can be bought (add button enabled, no picker), from the live listing.
  let product: string | null = null
  for (const href of await sellableItems(page, origin)) {
    await page.goto(`${origin}${href}`)
    const add = page.getByRole('button', { name: 'Add to cart' })
    if ((await add.count()) === 1 && (await add.isEnabled())) {
      product = href
      break
    }
  }
  expect(product, 'a sellable product in the live listing').not.toBeNull()
  await audit(page, 'product', axe, keyboard)

  // 2. Keyboard only: Tab to "Add to cart", Enter. The actions' names are matched without case:
  // Chrome's accessibility tree names a `text-transform: uppercase` link in capitals ("CHECKOUT"
  // since the 2026-10-20 redesign), which a case-sensitive pattern never meets.
  await page.goto(`${origin}${product}`)
  await tabTo(page, /^Add to cart$/i)
  await page.keyboard.press('Enter')
  await expect(page.getByText('Added to your cart.')).toBeVisible()

  // 3. The bag, then keyboard-only to checkout.
  await page.goto(`${origin}/cart`)
  await expect(page.getByRole('heading', { level: 1, name: /cart/i })).toBeVisible()
  await audit(page, 'bag', axe, keyboard)
  const cookies = await page.context().cookies()
  await tabTo(page, /^Checkout$/i)
  await page.keyboard.press('Enter')
  await page.waitForURL(/\/checkout/)

  // 4. Checkout, filled by keyboard alone; the pin by a pasted Google Maps link.
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await audit(page, 'checkout', axe, keyboard)
  await page.goto(`${origin}/checkout`)
  const fields: [RegExp, string][] = [
    [/full name/i, 'A11y Walkthrough'],
    [/whatsapp/i, '0812 0000 0001'],
    [/email/i, 'a11y-walkthrough@example.test'],
  ]
  for (const [label, value] of fields) {
    await tabTo(page, label)
    await page.keyboard.type(value)
  }
  // Where the parcel goes: the "Address" choice is checked; the arrow key moves to "Google Maps
  // link" (no Maps key here to search an address), then the pasted link gives the pin.
  await tabTo(page, /^Address$/)
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('radio', { name: 'Google Maps link' })).toBeChecked()
  await tabTo(page, /^Paste a Google Maps link$/i)
  await page.keyboard.type(`https://www.google.com/maps/@${DENPASAR.lat},${DENPASAR.lng},17z`)
  await page.keyboard.press('Tab')
  await expect(page.locator('input[type="hidden"][name="lat"]')).toHaveValue(DENPASAR.lat)
  await tabTo(page, /^Continue to payment$/i)
  await page.keyboard.press('Enter')
  await page.waitForURL(/\/order\//, { timeout: 30000 })

  // 5. The order page. The tracking page is its own test below: an order that is not yet paid has
  // no tracking page (it answers 404, by design), so the order must first be paid.
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await audit(page, 'order', axe, keyboard)
  const orderUrl = page.url()
  // The order's address token is its tracking credential (`/order/<token>` and `/track/<token>`).
  const token = /\/order\/([^/?#]+)/.exec(orderUrl)?.[1] ?? null
  const trackingUrl = token === null ? null : `${origin}/track/${token}`

  const state = process.env.A11Y_STATE
  if (state) {
    mkdirSync(dirname(state), { recursive: true })
    writeFileSync(
      state,
      JSON.stringify({
        product,
        orderUrl,
        trackingUrl,
        cookies: cookies.map((c) => `${c.name}=${c.value}`).join('; '),
      }),
    )
  }
  writeEvidence('a11y/axe-shop-purchase-path.json', `${JSON.stringify(axe, null, 2)}\n`)
  writeEvidence('a11y/keyboard-shop-purchase-path.md', keyboard.join(''))
  expect(trackingUrl, 'the order address names a tracking token').not.toBeNull()
})

/**
 * The tracking page of the order the test above placed, once the run has moved that order to paid
 * (a staff quote and the simulator's Settle are the payment gate's, `tests/e2e/shop/gate.spec.ts`;
 * here the order's status is set by SQL on the throwaway local database and said so in the gate
 * doc). Reads `A11Y_STATE`, written by the test above.
 */
test('tracking page of a paid order: axe, keyboard walk and accessibility tree', async ({
  page,
}, testInfo) => {
  test.skip((testInfo.project.metadata as SmokeMetadata).site !== 'shop', 'the shop host only')
  const state = process.env.A11Y_STATE
  // A step between the two tests (the order moved to paid by SQL on a throwaway local database)
  // is done by hand for the gate's evidence run, which then sets A11Y_STATE; CI has no such step.
  test.skip(!state, 'A11Y_STATE names the file the purchase-path test wrote: the evidence run only')
  const { trackingUrl } = JSON.parse(readFileSync(state!, 'utf8')) as { trackingUrl: string }
  const axe: AxeRecord[] = []
  const keyboard: string[] = ['## shop: tracking page, keyboard walk\n\n']
  const response = await page.goto(trackingUrl)
  expect(response?.status(), 'the tracking page of a paid order').toBe(200)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await audit(page, 'tracking', axe, keyboard)
  writeEvidence('a11y/axe-shop-tracking.json', `${JSON.stringify(axe, null, 2)}\n`)
  writeEvidence('a11y/keyboard-shop-tracking.md', keyboard.join(''))
})
