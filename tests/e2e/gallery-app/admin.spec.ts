/**
 * The gallery app's admin (TASKS.md 25.7.a; 25.1.c; phase 25's **Done when**: the gallery runs on
 * its own admin). The owner and an editor sign in at `/admin` on the gallery's own host, each with
 * their role, and the landing is axe clean. The asking price is the owner's alone (Q14; DR-10):
 * the owner records one on a seeded work and reads it back, in REST and on the work's edit screen;
 * the editor's REST read has no `askingPrice` at all and the edit screen no such field; the work's
 * public page never shows the figure. The work's price is put back afterwards.
 */
import { expect, test, type APIRequestContext } from '@playwright/test'

import { ACCOUNTS } from '../admin/accounts'
import { rest, signIn } from '../admin/admin'
import { axeClean, publicApi, staffApi } from './support'

/** A figure no seeded work carries, so finding it anywhere is this test's doing. */
const PRICE = 18_735

type Work = {
  id: number
  publicId: number
  slug: string
  title: string
  askingPrice?: number | null
}

let owner: APIRequestContext
let editor: APIRequestContext
test.beforeAll(async () => {
  owner = await staffApi('owner')
  editor = await staffApi('editor')
})
test.afterAll(async () => {
  await owner.dispose()
  await editor.dispose()
})

for (const role of ['owner', 'editor'] as const) {
  test(`the ${role} signs in on the gallery's own admin`, async ({ page }) => {
    await signIn(page, ACCOUNTS[role].email)
    await page.goto('/admin')
    await expect(page).toHaveURL(/\/admin$/)
    const me = await rest(page, '/api/users/me')
    expect((me.body as { user: { role: string } }).user.role).toBe(role)
    await expect(page.getByRole('navigation').first()).toBeAttached()
    await page.waitForLoadState('networkidle').catch(() => undefined)
    await page.screenshot({ path: test.info().outputPath('landing.png') })
    await axeClean(page, `${role}'s admin landing`)
    // The gallery's admin has no store, product or order: those are the shop's.
    const stores = await rest(page, '/api/stores?limit=1')
    expect(stores.status, 'GET /api/stores on the gallery').toBe(404)
  })
}

test('the asking price is the owner’s alone: never the editor’s, never public', async ({
  page,
}) => {
  const listed = await owner.get(
    '/api/works?where[_status][equals]=published&sort=id&limit=1&depth=0',
  )
  expect(listed.status(), 'the owner lists the works').toBe(200)
  const work = ((await listed.json()) as { docs: Work[] }).docs[0]!
  expect(work, 'a published seeded work').toBeTruthy()
  const before = work.askingPrice ?? null

  const set = await owner.patch(`/api/works/${work.id}`, {
    data: { askingPrice: PRICE, _status: 'published' },
  })
  expect(set.status(), `the owner records an asking price: ${await set.text()}`).toBe(200)
  try {
    const mine = (await (await owner.get(`/api/works/${work.id}?depth=0`)).json()) as Work
    expect(mine.askingPrice, 'the owner reads it').toBe(PRICE)
    const theirs = await editor.get(`/api/works/${work.id}?depth=0`)
    expect(theirs.status(), 'the editor reads the work').toBe(200)
    const body = await theirs.text()
    expect(body, 'the editor’s read has no askingPrice').not.toContain('askingPrice')
    expect(body).not.toContain(String(PRICE))

    // The edit screen: the owner's has the field, with the figure; the editor's has none.
    await signIn(page, ACCOUNTS.owner.email)
    await page.goto(`/admin/collections/works/${work.id}`)
    await expect(page.locator('#field-askingPrice')).toHaveValue(String(PRICE))
    await signIn(page, ACCOUNTS.editor.email)
    await page.goto(`/admin/collections/works/${work.id}`)
    await expect(page.locator('#field-title')).toBeVisible()
    await expect(page.locator('#field-askingPrice')).toHaveCount(0)
    expect(await page.content()).not.toContain(String(PRICE))

    // The public page and the public REST never carry it.
    const anonymous = await publicApi()
    const open = await anonymous.get(`/product/${work.publicId}-${work.slug}`)
    expect(open.status(), 'the work’s public page').toBe(200)
    const html = await open.text()
    expect(html).not.toContain('askingPrice')
    expect(html).not.toMatch(new RegExp(`(?<!\\d)18[,. ]?735(?!\\d)`))
    const api = await anonymous.get(`/api/works/${work.id}?depth=0`)
    expect(await api.text(), 'the public REST read').not.toContain('askingPrice')
    await anonymous.dispose()
  } finally {
    const back = await owner.patch(`/api/works/${work.id}`, {
      data: { askingPrice: before, _status: 'published' },
    })
    expect(back.status(), 'the asking price is put back').toBe(200)
  }
})
