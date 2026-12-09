/**
 * The shop's search results (the owner's feedback of 2026-12-09), on a production build:
 * - a search that finds nothing says so, centred, at 390 and 1280 px;
 * - the words are marked in a result's name;
 * - a result found by its description alone shows an excerpt with the words marked;
 * axe clean. Reads the dev seed's published products: "bali" is in many names, "autochrome" only
 * in a description (the Balinese dancer's); each case skips when the data has no such product.
 */
import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

async function axeClean(page: Page, label: string) {
  const { violations } = await new AxeBuilder({ page }).analyze()
  expect(
    violations.map(({ id, nodes }) => `${id}: ${nodes.map((n) => n.target).join()}`),
    label,
  ).toEqual([])
}

/** The result cards: each is one link to a product page. */
const cards = (page: Page) => page.getByRole('main').locator('a[href*="/product/"]')

/** The results streamed in (after the page's Suspense): their count, cards or none. */
async function resultCount(page: Page): Promise<number> {
  await expect(
    cards(page)
      .first()
      .or(page.getByText(/Nothing matched/)),
  ).toBeVisible()
  return cards(page).count()
}

test('a search with no results says so, centred', async ({ page }) => {
  const query = 'zzqxnomatch'
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 844 })
    await page.goto(`/search?q=${query}`)
    const line = page.getByText(`Nothing matched “${query}” — try another word.`)
    await expect(line).toBeVisible()
    expect(await line.evaluate((el) => getComputedStyle(el).textAlign)).toBe('center')
    const box = (await line.boundingBox())!
    expect(
      Math.abs(box.x + box.width / 2 - width / 2),
      'the line centred in the page',
    ).toBeLessThan(4)
  }
})

test('the words are marked in a result’s name', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/search?q=bali')
  test.skip((await resultCount(page)) === 0, 'no product with "bali"')
  const marks = cards(page).first().locator('mark')
  await expect(marks.first()).toBeVisible()
  expect((await marks.first().innerText()).toLowerCase()).toBe('bali')
  await axeClean(page, 'search results with marks, 1280px')
})

test('a result found by its description shows an excerpt with the words marked', async ({
  page,
}) => {
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 844 })
    await page.goto('/search?q=autochrome')
    test.skip((await resultCount(page)) === 0, 'no product with "autochrome" in its description')
    const card = cards(page).first()
    const mark = card.locator('mark')
    await expect(mark).toHaveCount(1)
    expect((await mark.innerText()).toLowerCase()).toBe('autochrome')
    // The excerpt is a few words with … where it is cut, never the whole description.
    const excerpt = mark.locator('xpath=..')
    const words = await excerpt.innerText()
    expect(words.length, 'a short excerpt').toBeLessThan(200)
    expect(words).toMatch(/autochrome/i)
  }
  await axeClean(page, 'search result with an excerpt, 1280px')
})
