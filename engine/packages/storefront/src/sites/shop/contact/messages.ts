/**
 * The shop's contact page's message keys and their neutral defaults (CONVENTIONS.md §6): the keys
 * in code, the values in `../lexicon/{en,id}.json`. The lead service's errors are the partnership
 * form's own keys, shared.
 */
import { createMessages, defineMessages, type Messages } from '@engine/i18n'
import type { SiteLocale } from '@engine/config/sites'

import { SITE_COPY } from '../../../shell/copy'
import { PARTNERSHIP_MESSAGES } from '../partnership/page-messages'

const LEAD_ERRORS = Object.fromEntries(
  Object.entries(PARTNERSHIP_MESSAGES).filter(([key]) => key.startsWith('lead.error.')),
) as { [K in Extract<keyof typeof PARTNERSHIP_MESSAGES, `lead.error.${string}`>]: string }

export const CONTACT_MESSAGES = defineMessages({
  'contactPage.eyebrow': 'Contact',
  'contactPage.title': 'Write to us',
  'contactPage.lede':
    'A question about a print, an order or a delivery? Leave us a message and we will answer by email or WhatsApp.',
  'contactPage.talkFirst': 'Prefer to chat?',
  'contactPage.talkWhatsapp': 'WhatsApp {number}',
  'contactPage.talkWhatsappLabel': 'WhatsApp {number} (opens in a new tab)',
  'contactPage.formName': 'Your name',
  'contactPage.formEmail': 'Email',
  'contactPage.formWhatsapp': 'WhatsApp (optional)',
  'contactPage.formMessage': 'Your message',
  'contactPage.formSubmit': 'Send message',
  'contactPage.formSending': 'Sending…',
  'contactPage.formReply': 'We usually reply within one working day.',
  'contactPage.formSuccessTitle': 'Thank you — your message is with us.',
  'contactPage.formSuccessBody': 'We will answer by email or WhatsApp within one working day.',
  'contactPage.formPromise': 'We use your details only to answer you.',
  'contactPage.formPrivacy': 'Privacy notice',
  ...LEAD_ERRORS,
})

export type ContactMessageKey = keyof typeof CONTACT_MESSAGES
export type ContactText = Messages<ContactMessageKey>['t']

/** The contact page's words for one locale, from the shop's lexicon. */
export function contactText(locale: SiteLocale): ContactText {
  const messages = createMessages({
    defaults: CONTACT_MESSAGES,
    locale,
    defaultLocale: 'en',
    copy: SITE_COPY.shop,
  })
  return (key, params) => messages.t(key, params)
}
