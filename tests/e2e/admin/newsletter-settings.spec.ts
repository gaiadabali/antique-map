/**
 * The newsletter's Brevo settings (the owner's choice of 2026-12-09: the key is entered in the CMS;
 * Brevo in place of Mailchimp since 2026-12-10), as the owner on a production build: the key typed
 * once is stored sealed — never in the clear, never shown again, only its last four characters; a
 * later save that leaves it blank keeps it; "Remove the saved key" clears it; Payload's public REST
 * never returns any of it. Double opt-in shows its template and page only when ticked. The settings
 * are put back as they were.
 */
import { expect, test, type Page } from '@playwright/test'

import { ACCOUNTS } from './accounts'
import { signIn } from './admin'
import { sql } from './local.mjs'

const KEY = 'xkeysib-e2efakekey000000000000ab12'
const FIELD = '#field-shop__brevo__'

const stored = () =>
  sql(
    `SELECT coalesce(shop_brevo_api_key_sealed, '') || '|' || coalesce(shop_brevo_api_key_hint, '')
       || '|' || coalesce(shop_brevo_list_id::text, '') FROM site_settings LIMIT 1`,
  ).split('|')

async function openNewsletter(page: Page) {
  await page.goto('/admin/globals/site-settings')
  const shop = page.getByRole('button', { name: /^Shop$/ })
  if ((await shop.count()) > 0) await shop.first().click()
  await page
    .getByRole('button', { name: /^Newsletter$/ })
    .first()
    .click()
  await expect(page.locator(`${FIELD}apiKey`)).toBeVisible()
}

async function save(page: Page) {
  await page.locator('#action-save').click()
  await expect(page.locator('.payload-toast-container')).toContainText(/updated|success/i)
}

test.use({ viewport: { width: 1280, height: 900 } })

test('the Brevo key is sealed, shown only by its last four characters, kept and removed', async ({
  page,
  request,
}) => {
  const [, , listBefore] = stored()
  await signIn(page, ACCOUNTS.owner.email)

  await openNewsletter(page)
  // Double opt-in's template and page show only when it is ticked.
  await expect(page.locator(`${FIELD}templateId`)).toHaveCount(0)
  await page.getByLabel(/double opt-in/i).check()
  await expect(page.locator(`${FIELD}templateId`)).toBeVisible()
  await expect(page.locator(`${FIELD}redirectUrl`)).toBeVisible()
  await page.getByLabel(/double opt-in/i).uncheck()

  await page.locator(`${FIELD}apiKey`).fill(KEY)
  await page.locator(`${FIELD}listId`).fill('901')
  await save(page)
  const [sealed, hint, list] = stored()
  expect(sealed, 'sealed, not in the clear').toMatch(/^v1\./)
  expect(sealed).not.toContain('e2efakekey')
  expect(hint).toBe('…ab12')
  expect(list).toBe('901')

  // Shown again: the field is empty, the hint names the saved key.
  await openNewsletter(page)
  await expect(page.locator(`${FIELD}apiKey`)).toHaveValue('')
  await expect(page.locator(`${FIELD}apiKeyHint`)).toHaveValue('…ab12')
  await expect(page.locator('body')).not.toContainText('e2efakekey')

  // A save that leaves the key blank keeps it.
  await page.locator(`${FIELD}listId`).fill('902')
  await save(page)
  expect(stored()[0], 'the same sealed key').toBe(sealed)

  // Nothing of it reaches the public REST.
  // Signed out, through the loopback address (Node does not resolve *.localhost) with the host named.
  const base = new URL(test.info().project.use.baseURL!)
  const open = await request.get(`http://127.0.0.1:${base.port}/api/globals/site-settings`, {
    headers: { Host: base.host },
  })
  expect(await open.text()).not.toMatch(/brevo|v1\.|e2efakekey/i)

  // "Remove the saved key" clears it; the list is put back.
  await openNewsletter(page)
  await page.getByLabel('Remove the saved key').check()
  await page.locator(`${FIELD}listId`).fill(listBefore ?? '')
  await save(page)
  const [sealedAfter, hintAfter, listAfter] = stored()
  expect(sealedAfter).toBe('')
  expect(hintAfter).toBe('')
  expect(listAfter).toBe(listBefore ?? '')
})
