/**
 * The gallery app's two lead forms (TASKS.md 25.7.a; 25.4.a; phase 25's **Done when**: enquiry and
 * sell-to-us work on a production build at 390 and 1280). A visitor writes on Contact ("Ask about a
 * work") and on Sell to us; each send is one `leads` row in the gallery's own database, which the
 * owner reads over REST: its kind (`contact`, `sell`), source `form`, and the visitor's own fields. The
 * route answers `{ ok: true }` and nothing stored. The server runs with Cloudflare's always-pass
 * Turnstile pair, so the widget hands the form a dummy token and `siteverify` passes it.
 *
 * Each test posts from its own client address (`ownAddress`): the route allows five posts an hour
 * per address, and a second local run against the same server would otherwise trip it.
 */
import { expect, test, type APIRequestContext } from '@playwright/test'

import { axeClean, leadsFor, ownAddress, publicApi, staffApi } from './support'

let owner: APIRequestContext
test.beforeAll(async () => {
  owner = await staffApi('owner')
})
test.afterAll(async () => {
  await owner.dispose()
})

const FORMS = [
  {
    name: 'an enquiry (Ask about a work) from Contact',
    path: '/contact',
    kind: 'contact',
    messageLabel: 'What would you like to ask?',
    message: 'E2E: is the Valentijn map of Bali still with you, and can I see it in Singapore?',
  },
  {
    name: 'an offer from Sell to us',
    path: '/sell-to-us',
    kind: 'sell',
    messageLabel: 'What do you have?',
    message: 'E2E: I have an 1880s chart of Sumatra to sell.',
  },
] as const

for (const form of FORMS) {
  test(`${form.name} is one lead the owner reads`, async ({ page }, info) => {
    const email = `e2e-25.7-${form.kind}.${info.project.name}.${Date.now()}@example.test`
    await ownAddress(page)
    const res = await page.goto(form.path)
    expect(res?.status(), form.path).toBe(200)
    await axeClean(page, `${form.path} before sending`)
    await page.getByLabel('Your name').fill('E2E Visitor')
    await page.getByLabel('Email address').fill(email)
    await page.getByLabel(form.messageLabel).fill(form.message)
    await page.getByLabel(/I agree that Indies Gallery/).check()
    // Turnstile's test site key answers at once with a dummy token in the form's hidden field.
    await expect(page.locator('input[name="cf-turnstile-response"]')).toHaveValue(/.+/, {
      timeout: 30_000,
    })
    const posted = page.waitForResponse((r) => r.url().endsWith('/api/x/leads'))
    await page.getByRole('button', { name: 'Send message' }).click()
    const answer = await posted
    expect(answer.status(), 'the route accepts the lead').toBe(201)
    expect(await answer.json(), 'no stored field comes back').toEqual({ ok: true })
    await expect(page.getByText('Thank you — we have your message.')).toBeVisible()
    await page.screenshot({ path: info.outputPath('sent.png') })
    await axeClean(page, `${form.path} after sending`)

    const leads = await leadsFor(owner, email)
    expect(leads, 'exactly one lead for the one send').toHaveLength(1)
    const [lead] = leads
    expect(lead!.kind).toBe(form.kind)
    expect(lead!.source).toBe('form')
    expect(lead!.payload.email).toBe(email)
    expect(lead!.payload.message).toBe(form.message)
    expect(lead!.payload.locale).toBe('en')
  })
}

test('the leads are the staff’s: the public is refused them', async () => {
  const anonymous = await publicApi()
  const res = await anonymous.get('/api/leads?limit=1&depth=0')
  expect([401, 403], `anonymous GET /api/leads: ${res.status()}`).toContain(res.status())
  await anonymous.dispose()
})
