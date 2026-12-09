/**
 * The newsletter's Mailchimp settings (the owner's choice of 2026-12-09: the key is entered in the
 * CMS), as the owner on a production build: the key typed once is stored sealed — never in the
 * clear, never shown again, only its last four characters; a later save that leaves it blank keeps
 * it; "Remove the saved key" clears it; Payload's public REST never returns any of it. The settings
 * are put back as they were.
 */
import { expect, test, type Page } from '@playwright/test'

import { ACCOUNTS } from './accounts'
import { signIn } from './admin'
import { sql } from './local.mjs'

const KEY = 'e2efakekey0000000000-us21'

const stored = () =>
  sql(
    `SELECT coalesce(shop_mailchimp_api_key_sealed, '') || '|' || coalesce(shop_mailchimp_api_key_hint, '')
       || '|' || coalesce(shop_mailchimp_audience_id, '') FROM site_settings LIMIT 1`,
  ).split('|')

async function openNewsletter(page: Page) {
  await page.goto('/admin/globals/site-settings')
  const shop = page.getByRole('button', { name: /^Shop$/ })
  if ((await shop.count()) > 0) await shop.first().click()
  await page
    .getByRole('button', { name: /^Newsletter$/ })
    .first()
    .click()
  await expect(page.locator('#field-shop__mailchimp__apiKey')).toBeVisible()
}

async function save(page: Page) {
  await page.locator('#action-save').click()
  await expect(page.locator('.payload-toast-container')).toContainText(/updated|success/i)
}

test.use({ viewport: { width: 1280, height: 900 } })

test('the Mailchimp key is sealed, shown only by its last four characters, kept and removed', async ({
  page,
  request,
}) => {
  const [, , audienceBefore] = stored()
  await signIn(page, ACCOUNTS.owner.email)

  await openNewsletter(page)
  await page.locator('#field-shop__mailchimp__apiKey').fill(KEY)
  await page.locator('#field-shop__mailchimp__audienceId').fill('e2eaudience1')
  await save(page)
  const [sealed, hint, audience] = stored()
  expect(sealed, 'sealed, not in the clear').toMatch(/^v1\./)
  expect(sealed).not.toContain('e2efakekey')
  expect(hint).toBe('…us21')
  expect(audience).toBe('e2eaudience1')

  // Shown again: the field is empty, the hint names the saved key.
  await openNewsletter(page)
  await expect(page.locator('#field-shop__mailchimp__apiKey')).toHaveValue('')
  await expect(page.locator('#field-shop__mailchimp__apiKeyHint')).toHaveValue('…us21')
  await expect(page.locator('body')).not.toContainText('e2efakekey')

  // A save that leaves the key blank keeps it.
  await page.locator('#field-shop__mailchimp__audienceId').fill('e2eaudience2')
  await save(page)
  expect(stored()[0], 'the same sealed key').toBe(sealed)

  // Nothing of it reaches the public REST.
  // Signed out, through the loopback address (Node does not resolve *.localhost) with the host named.
  const base = new URL(test.info().project.use.baseURL!)
  const open = await request.get(`http://127.0.0.1:${base.port}/api/globals/site-settings`, {
    headers: { Host: base.host },
  })
  expect(await open.text()).not.toMatch(/mailchimp|v1\.|e2efakekey/i)

  // "Remove the saved key" clears it; the audience is put back.
  await openNewsletter(page)
  await page.getByLabel('Remove the saved key').check()
  await page.locator('#field-shop__mailchimp__audienceId').fill(audienceBefore ?? '')
  await save(page)
  const [sealedAfter, hintAfter, audienceAfter] = stored()
  expect(sealedAfter).toBe('')
  expect(hintAfter).toBe('')
  expect(audienceAfter).toBe(audienceBefore ?? '')
})
