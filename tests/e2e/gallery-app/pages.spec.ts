/**
 * The gallery app's public pages on its own host (TASKS.md 25.7.a; 25.3.c; phase 25's **Done
 * when**): the host is the gallery's alone (the shop's host, an unknown one and the old
 * `/gallery/<locale>` prefix are not found); browse narrows by a facet; every main page answers 200
 * in English and Indonesian, axe clean, with no price and no sideways scroll; an unknown address is
 * the gallery's not-found page with a 404, in both languages. Each runs at 390 and 1280 (the
 * config's two projects).
 */
import { request as httpRequest } from 'node:http'

import { expect, test, type Page } from '@playwright/test'

import {
  axeClean,
  firstLink,
  GALLERY_HOST,
  indonesianPath,
  noOverflow,
  noPrice,
  PORT,
} from './support'

function status(host: string, path: string): Promise<number> {
  return new Promise((resolve, reject) => {
    const sent = httpRequest(
      { host: '127.0.0.1', port: Number(PORT), path, headers: { host: `${host}:${PORT}` } },
      (response) => {
        response.resume()
        resolve(response.statusCode ?? 0)
      },
    )
    sent.on('error', reject)
    sent.end()
  })
}

test('the gallery app serves its own host only, at the root', async () => {
  const cases: [string, string, number][] = [
    [GALLERY_HOST, '/', 200],
    [GALLERY_HOST, '/id', 200],
    [GALLERY_HOST, '/admin/login', 200],
    [GALLERY_HOST, '/api/health', 200],
    [GALLERY_HOST, '/gallery/en', 404],
    ['shop.localhost', '/', 404],
    ['shop.localhost', '/admin/login', 404],
    ['unknown.localhost', '/', 404],
  ]
  for (const [host, path, expected] of cases) {
    expect(await status(host, path), `${host}${path}`).toBe(expected)
  }
})

test('browse narrows by a facet: Map lists as many works as its count says', async ({ page }) => {
  const res = await page.goto('/browse')
  expect(res?.status()).toBe(200)
  await expect(page.getByRole('heading', { level: 1, name: 'Browse the collection' })).toBeVisible()
  const all = await page.locator('main a[href^="/product/"]').count()
  expect(all, 'browse lists the seeded works').toBeGreaterThan(0)
  // Below 768 px the facets live in the Filters sheet (a modal dialog); above, beside the grid.
  const narrow = (page.viewportSize()?.width ?? 1280) < 768
  if (narrow) await page.getByRole('button', { name: 'Filters' }).click()
  const scope = narrow ? page.getByRole('dialog', { name: 'Filters' }) : page.locator('main')
  const facet = scope.locator('a[href="/antique-maps"]').filter({ visible: true }).first()
  const counted = Number((await facet.innerText()).match(/(\d+)\s*$/)?.[1])
  expect(counted, 'the Map facet shows a count').toBeGreaterThan(0)
  await facet.click()
  await expect(page).toHaveURL(/\/antique-maps$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Antique maps' })).toBeVisible()
  await expect(page.locator('main a[href^="/product/"]')).toHaveCount(counted)
  expect(counted, 'the facet narrows the listing').toBeLessThanOrEqual(all)
  // The facet's own address is the canonical one, and it has an Indonesian twin.
  expect(await indonesianPath(page)).toMatch(/^\/id\//)
})

type Found = (page: Page) => Promise<string>
const PAGES: [string, string | Found][] = [
  ['home', '/'],
  ['browse', '/browse'],
  ['browse facet', '/antique-maps'],
  ['search', '/search?q=java'],
  ['item', (page) => firstLink(page, '/antique-maps', 'a[href^="/product/"]')],
  ['makers', '/makers'],
  ['maker', (page) => firstLink(page, '/makers', 'a[href^="/makers/"]')],
  ['places', '/places'],
  ['place', (page) => firstLink(page, '/places', 'a[href^="/places/"]')],
  ['contact', '/contact'],
  ['sell to us', '/sell-to-us'],
]

for (const [name, where] of PAGES) {
  test(`${name}: 200 in en and id, axe clean, no price`, async ({ page }) => {
    const en = typeof where === 'string' ? where : await where(page)
    // `load`, never `networkidle`: the Turnstile widget on the form pages keeps a request open.
    const res = await page.goto(en)
    expect(res?.status(), en).toBe(200)
    const id = await indonesianPath(page)
    for (const [locale, path] of [
      ['en', en],
      ['id', id],
    ] as const) {
      if (locale === 'id') expect((await page.goto(path))?.status(), path).toBe(200)
      await expect(page.locator('html')).toHaveAttribute('lang', locale)
      await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
      await axeClean(page, `${name} (${locale})`)
      await noPrice(page, `${name} (${locale})`)
      await noOverflow(page, `${name} (${locale})`)
    }
  })
}

test('an unknown address is the gallery’s not-found page, 404, in en and id', async ({ page }) => {
  for (const [path, title] of [
    ['/no/such/page', 'Page not found'],
    ['/id/no/such/page', null],
  ] as const) {
    const res = await page.goto(path)
    expect(res?.status(), path).toBe(404)
    const heading = page.getByRole('heading', { level: 1 }).first()
    await expect(heading).toBeVisible()
    if (title) await expect(heading).toHaveText(title)
    await expect(page.locator('main a[href="/browse"], main a[href^="/id/"]').first()).toBeVisible()
    await axeClean(page, `not found ${path}`)
  }
})
