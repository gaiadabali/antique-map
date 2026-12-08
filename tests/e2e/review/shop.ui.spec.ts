/**
 * 10.6.f clause 5 (browser half), at 390 and 1280 px: the shop listing (page 1 and 2) shows 24 real design
 * cards each, every card image is the file the CMS holds, under its own name (`/api/x/image/…`, the
 * owner's choice, 2026-12-08), loads (naturalWidth > 0) and answers 200 with an image type; catalogue and Instagram products open with their pictures loaded, the variants Mounted
 * print Rp 450.000 and Framed print Rp 950.000. The shop shows no digital mockup at all (the owner,
 * 2026-11-25): no print in a mat or a frame, and no "Digital mockup" label anywhere.
 */
import { expect, test, type Page } from '@playwright/test'

import { SHOP } from './support'

const MOCK = /SEED-SHOP-|Mock seed|Produk seed/
const INSTAGRAM = ['exotic-bali-1930s', 'balinese-legong-dancer-1925']
/** The other two Instagram designs: Knott's dancer and the Lombok turtle. */
const INSTAGRAM_OTHER = ['balinese-dancer-photograph-c-1927', 'lombok-turtle-snorkelling']
const CATALOGUE = ['bali-island-road-map-1937']
const norm = (s: string) => s.replace(/\u00a0/g, ' ')

for (const pageNo of [1, 2]) {
  test(`/shop page ${pageNo}: 24 real designs, images load as the CMS's own files`, async ({
    page,
  }, testInfo) => {
    const res = await page.goto(`${SHOP}/shop${pageNo === 1 ? '' : `?page=${pageNo}`}`, {
      waitUntil: 'load',
    })
    expect(res?.status()).toBe(200)
    const cards = page.locator('a[href^="/product/"][class*="card"]')
    await expect(cards).toHaveCount(24)
    expect(await page.content(), 'no mock marker').not.toMatch(MOCK)
    await expect(page.getByText('157 products').first()).toBeVisible()

    const images = cards.locator('img')
    const count = await images.count()
    expect(count).toBe(24)
    const info = await images.evaluateAll((els) =>
      els.map((e) => ({
        src: (e as HTMLImageElement).src,
        srcset: (e as HTMLImageElement).srcset,
      })),
    )
    expect(
      info.filter((i) => !i.src.includes('/api/x/image/') || i.srcset !== ''),
      "every card shows the CMS's own file, no derivative ladder",
    ).toEqual([])
    // Each lazy image, scrolled into view, decodes.
    for (let i = 0; i < count; i++) {
      const img = images.nth(i)
      await img.scrollIntoViewIfNeeded()
      await expect
        .poll(() => img.evaluate((e: HTMLImageElement) => e.complete && e.naturalWidth), {
          message: `card ${i} image decodes`,
          timeout: 20_000,
        })
        .toBeGreaterThan(0)
    }
    const statuses: string[] = []
    for (const { src } of info) {
      const r = await page.request.get(src)
      const type = r.headers()['content-type'] ?? ''
      if (r.status() !== 200 || !type.startsWith('image/'))
        statuses.push(`${src} ${r.status()} ${type}`)
    }
    expect(statuses, 'own files 200 image/*').toEqual([])
    console.log(
      `[${testInfo.project.name}] /shop page ${pageNo}: 24 cards, ${count} images decoded, own files 200 image/*`,
    )
  })
}

async function openProduct(page: Page, slug: string) {
  const imgs: { url: string; status: number; type: string }[] = []
  page.on('response', (r) => {
    if (r.url().includes('/api/x/image/'))
      imgs.push({ url: r.url(), status: r.status(), type: r.headers()['content-type'] ?? '' })
  })
  const res = await page.goto(`${SHOP}/product/${slug}`, { waitUntil: 'load' })
  expect(res?.status(), slug).toBe(200)
  const main = page.locator('main')
  await expect(main.locator('h1')).toBeVisible()
  const first = main.locator('img[src*="/api/x/image/"]').first()
  await first.scrollIntoViewIfNeeded()
  await expect
    .poll(() => first.evaluate((e: HTMLImageElement) => e.complete && e.naturalWidth), {
      timeout: 20_000,
    })
    .toBeGreaterThan(0)
  await page.waitForLoadState('networkidle')
  expect(imgs.length, 'own file requests').toBeGreaterThan(0)
  expect(
    imgs.filter((i) => i.status !== 200 || !i.type.startsWith('image/')),
    'own files 200 image/*',
  ).toEqual([])
  return main
}

async function expectVariants(page: Page, main: ReturnType<Page['locator']>) {
  await expect(main.getByText('Mounted print').first()).toBeVisible()
  await expect(main.getByText('Framed print').first()).toBeVisible()
  expect(norm(await main.innerText())).toContain('Rp 450.000')
  await main.getByText('Framed print').first().click()
  await expect.poll(async () => norm(await main.innerText())).toContain('Rp 950.000')
  void page
}

for (const slug of CATALOGUE) {
  test(`catalogue design ${slug}: pictures load, variants and prices, no mock-up label`, async ({
    page,
  }) => {
    const main = await openProduct(page, slug)
    await expectVariants(page, main)
    expect(await page.content(), 'no mock-up label').not.toContain('Digital mockup')
    expect(await page.content()).not.toMatch(MOCK)
  })
}

test('two more catalogue designs from /shop page 2: pictures, variants, no mock-up label', async ({
  page,
}) => {
  await page.goto(`${SHOP}/shop?page=2`, { waitUntil: 'load' })
  const hrefs = await page
    .locator('a[href^="/product/"][class*="card"]')
    .evaluateAll((els) => els.map((e) => (e as HTMLAnchorElement).getAttribute('href')!))
  const slugs = hrefs
    .map((h) => h.replace('/product/', ''))
    .filter((s) => ![...INSTAGRAM, ...INSTAGRAM_OTHER].includes(s))
    .slice(0, 2)
  console.log(`catalogue designs opened from /shop page 2: ${slugs.join(', ')}`)
  expect(slugs).toHaveLength(2)
  for (const slug of slugs) {
    const main = await openProduct(page, slug)
    await expectVariants(page, main)
    expect(await page.content(), `${slug}: no mock-up label`).not.toContain('Digital mockup')
  }
})

for (const slug of [...INSTAGRAM, ...INSTAGRAM_OTHER]) {
  test(`Instagram product ${slug}: pictures load, variants and prices, no digital mockup`, async ({
    page,
  }) => {
    const main = await openProduct(page, slug)
    await expectVariants(page, main)
    // No print in a mat or a frame: every picture is the artwork itself.
    expect(await main.locator('img[alt*="frame"], img[alt*="mat with"]').count()).toBe(0)
    expect(await page.content(), 'no mock-up label').not.toContain('Digital mockup')
    expect(await page.content()).not.toMatch(MOCK)
  })
}

test('Instagram product in Indonesian has no "Mockup digital" label', async ({ page }) => {
  // The id product route is found from the en page's language link.
  await page.goto(`${SHOP}/product/${INSTAGRAM[0]}`, { waitUntil: 'load' })
  const href = await page.locator('nav[aria-label="Language"] a[lang="id"]').getAttribute('href')
  expect(href).toMatch(/^\/id\//)
  const res = await page.goto(`${SHOP}${href}`, { waitUntil: 'load' })
  expect(res?.status()).toBe(200)
  await expect(page.locator('main h1')).toBeVisible()
  expect(await page.content()).not.toContain('Mockup digital')
})
