/**
 * A lead's form in the admin shows what the lead holds (the owner's feedback of 2026-12-09): a
 * newsletter sign-up is its email alone — no name, message, items or WhatsApp; an enquiry shows its
 * name, email and message but not an empty WhatsApp; no lead shows its site or the consent version,
 * and a save still goes through. The leads are Payload's own list, with its "Export CSV".
 * As the owner on a production build. The two leads are made through the admin's own REST in the
 * signed-in browser and deleted at the end.
 */
import { expect, test, type Page } from '@playwright/test'

import { ACCOUNTS } from './accounts'
import { signIn } from './admin'

test.use({ viewport: { width: 1280, height: 900 } })

/** Makes a lead as the signed-in owner (the browser's session) and answers its id. */
async function makeLead(page: Page, data: Record<string, unknown>): Promise<number> {
  return page.evaluate(async (body) => {
    const res = await fetch('/api/leads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(body),
    })
    if (!res.ok) throw new Error(`POST /api/leads ${res.status}`)
    return ((await res.json()) as { doc: { id: number } }).doc.id
  }, data)
}

async function deleteLead(page: Page, id: number) {
  await page.evaluate(async (leadId) => {
    await fetch(`/api/leads/${leadId}`, { method: 'DELETE', credentials: 'include' })
  }, id)
}

const field = (page: Page, path: string) => page.locator(`#field-${path.replace('.', '__')}`)

test("a lead's form shows only the fields the lead uses", async ({ page }) => {
  await signIn(page, ACCOUNTS.owner.email)
  await page.goto('/admin/collections/leads')
  const made: number[] = []
  try {
    const consent = { consentVersion: 'e2e-lead-fields', consentAt: new Date().toISOString() }
    const newsletter = await makeLead(page, {
      kind: 'newsletter',
      source: 'form',
      site: 'shop',
      payload: { email: 'e2e-lead-fields@example.test', locale: 'en', ...consent },
    })
    made.push(newsletter)
    const contact = await makeLead(page, {
      kind: 'contact',
      source: 'form',
      site: 'shop',
      payload: {
        name: 'E2E Lead Fields',
        email: 'e2e-lead-fields@example.test',
        message: 'A question from the lead-fields e2e.',
        locale: 'en',
        ...consent,
      },
    })
    made.push(contact)

    // The leads are Payload's own list (the owner, 2026-12-09): the sidebar opens it, newest
    // first, no site column, and "Export CSV" downloads what its filter shows.
    await page.goto('/admin')
    await page.locator('nav a[href="/admin/collections/leads"]').first().click()
    await page.waitForURL(/\/admin\/collections\/leads(\?|$)/)
    const headers = page.locator('table thead th')
    await expect(headers.nth(1)).toContainText(/created/i)
    await expect(headers.filter({ hasText: /^\s*site\s*$/i })).toHaveCount(0)
    await expect(page.locator(`a[href$="/collections/leads/${contact}"]`).first()).toBeVisible()
    const exportCsv = page.getByRole('link', { name: 'Export CSV' })
    await expect(exportCsv).toHaveAttribute('href', '/api/leads/export?site=shop')
    await page.goto('/admin/collections/leads?where[status][equals]=new')
    await expect(exportCsv).toHaveAttribute('href', '/api/leads/export?site=shop&status=new')

    await page.goto(`/admin/collections/leads/${newsletter}`)
    await expect(field(page, 'payload.email')).toHaveValue('e2e-lead-fields@example.test')
    for (const path of ['payload.name', 'payload.message', 'payload.whatsapp', 'items']) {
      await expect(field(page, path), path).toHaveCount(0)
    }
    await expect(field(page, 'payload.consentVersion')).toHaveCount(0)
    await expect(page.locator('#field-site')).toBeHidden()

    await page.goto(`/admin/collections/leads/${contact}`)
    await expect(field(page, 'payload.name')).toHaveValue('E2E Lead Fields')
    await expect(field(page, 'payload.message')).toHaveValue('A question from the lead-fields e2e.')
    await expect(field(page, 'payload.whatsapp')).toHaveCount(0)
    await expect(field(page, 'items')).toHaveCount(0)
    await expect(page.locator('#field-site')).toBeHidden()
    // The hidden site keeps its value: a save of the owner's note goes through.
    await page.locator('#field-notes').fill('Answered by email.')
    await page.locator('#action-save').click()
    await expect(page.locator('.payload-toast-container')).toContainText(/updated|success/i)
  } finally {
    for (const id of made) await deleteLead(page, id)
  }
})
