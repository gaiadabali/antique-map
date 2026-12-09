/**
 * The shop's contact page (the owner's request of 2026-12-09): a website form that keeps the
 * message as a `contact` lead in the CMS, in place of an email link. At 390 and 1280 px, in English
 * and Indonesian: the page draws its title and the four fields, axe clean and without a horizontal
 * scroll; an empty post comes back with the field errors; the footer's email line leads here, not
 * to a mail program.
 *
 * Nothing is written: a workstation has no Turnstile key, so a full post is refused by the security
 * check (the lead service asks Turnstile before it stores anything) and the typed words stay. With
 * a key set the widget is drawn instead and the post is not sent.
 */
import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

import { createHref, SITES } from '../../../engine/packages/config/src/sites'

const PORT = process.env.E2E_PORT ?? '4200'
const ORIGIN = `http://shop.localhost:${PORT}`
const href = createHref(SITES.shop)
const WIDTHS = [390, 1280] as const

const WORDS = {
  en: {
    title: 'Write to us',
    name: 'Your name',
    email: 'Email',
    whatsapp: 'WhatsApp (optional)',
    message: 'Your message',
    send: 'Send message',
    nameError: 'Please tell us your name.',
    contactError: 'Please give a WhatsApp number or an email address.',
    challenge: 'The security check did not pass. Please try again.',
  },
  id: {
    title: 'Tulis kepada kami',
    name: 'Nama Anda',
    email: 'Email',
    whatsapp: 'WhatsApp (opsional)',
    message: 'Pesan Anda',
    send: 'Kirim pesan',
  },
} as const

async function noSideScroll(page: Page) {
  const wide = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  )
  expect(wide, 'no horizontal scroll').toBe(false)
}

for (const width of WIDTHS) {
  test.describe(`contact page at ${width}px`, () => {
    test.use({ viewport: { width, height: width === 390 ? 844 : 900 } })

    for (const locale of ['en', 'id'] as const) {
      test(`draws the form in ${locale}, axe clean`, async ({ page }) => {
        const words = WORDS[locale]
        const res = await page.goto(`${ORIGIN}${href('contact', {}, locale)}`)
        expect(res?.status()).toBe(200)
        await expect(page.getByRole('heading', { level: 1, name: words.title })).toBeVisible()
        await expect(page.getByLabel(words.name)).toBeVisible()
        await expect(page.getByLabel(words.email, { exact: true })).toBeVisible()
        await expect(page.getByLabel(words.whatsapp)).toBeVisible()
        await expect(page.getByLabel(words.message)).toBeVisible()
        await expect(page.getByRole('button', { name: words.send })).toBeEnabled()
        await noSideScroll(page)
        const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
        expect(axe.violations.map((v) => v.id)).toEqual([])
      })
    }

    test('answers an empty post with the field errors, and a full one keeps the words', async ({
      page,
    }) => {
      const words = WORDS.en
      await page.goto(`${ORIGIN}/contact`)
      const send = page.getByRole('button', { name: words.send })
      await send.click()
      await expect(page.getByText(words.nameError)).toBeVisible()
      await expect(page.getByText(words.contactError)).toBeVisible()

      // With a Turnstile key the widget would need a real browser check: stop at the errors.
      if ((await page.locator('.cf-turnstile, [data-sitekey]').count()) > 0) return
      await page.getByLabel(words.name).fill('E2E Contact')
      await page.getByLabel(words.email, { exact: true }).fill('e2e-contact@example.test')
      await page.getByLabel(words.message).fill('A question from the contact e2e.')
      await send.click()
      await expect(page.getByText(words.challenge)).toBeVisible()
      await expect(page.getByLabel(words.name)).toHaveValue('E2E Contact')
    })
  })
}

test('the footer email line leads to the contact page, not a mail program', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto(`${ORIGIN}/`)
  const footer = page.locator('footer')
  const line = footer.getByRole('link', { name: /^Send a message to / })
  test.skip((await line.count()) === 0, 'no shop email in the site settings')
  await expect(line.first()).toHaveAttribute('href', '/contact')
})
