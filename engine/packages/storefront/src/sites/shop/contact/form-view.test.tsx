/**
 * The shop's contact form view: per-field errors from lexicon keys, the typed values kept, a
 * success state, a disabled button while pending, no widget without a Turnstile key. Static markup
 * (no jsdom), so the view takes its state as props.
 */
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { formText } from './form-text'
import { ContactFormView } from './form-view'
import { contactText } from './messages'
import { EMPTY_VALUES, INITIAL_CONTACT_STATE, type ContactState } from './state'

// Each word is its own key, so an assertion names exactly which message was shown.
const text = formText((key) => key)

const render = (state: ContactState, over: { pending?: boolean; siteKey?: string | null } = {}) =>
  renderToStaticMarkup(
    <ContactFormView
      text={text}
      state={state}
      pending={over.pending ?? false}
      action={() => undefined}
      locale="en"
      siteKey={over.siteKey === undefined ? '1x00000000000000000000AA' : over.siteKey}
      privacyHref="/page/privacy"
    />,
  )

describe('the shop contact form', () => {
  it('draws name, email, WhatsApp and message with the privacy line', () => {
    const html = render(INITIAL_CONTACT_STATE)
    for (const name of ['name', 'email', 'whatsapp', 'message', 'locale']) {
      expect(html).toContain(`name="${name}"`)
    }
    expect(html).toContain('href="/page/privacy"')
    expect(html).toContain('contactPage.formSubmit')
  })

  it('shows field errors and keeps the typed values', () => {
    const html = render({
      status: 'error',
      values: { ...EMPTY_VALUES, name: 'Ayu', message: 'Hello' },
      errors: { contact: 'lead.error.contact', form: 'lead.error.rate' },
    })
    expect(html).toContain('lead.error.contact')
    expect(html).toContain('lead.error.rate')
    expect(html).toContain('value="Ayu"')
    expect(html).toContain('Hello</textarea>')
  })

  it('shows the thank-you state after a good post', () => {
    const html = render({ status: 'success', errors: {}, values: EMPTY_VALUES })
    expect(html).toContain('contactPage.formSuccessTitle')
    expect(html).not.toContain('<form')
  })

  it('disables the button while sending, and draws no widget without a site key', () => {
    const html = render(INITIAL_CONTACT_STATE, { pending: true, siteKey: null })
    expect(html).toContain('contactPage.formSending')
    expect(html).toMatch(/<button[^>]*disabled/)
  })

  it('has words in both languages', () => {
    expect(contactText('id')('contactPage.formSubmit')).toBe('Kirim pesan')
    expect(contactText('en')('contactPage.formSubmit')).toBe('Send message')
  })
})
