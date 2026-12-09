/**
 * The words the contact form's client island needs, as plain strings: the page builds them on the
 * server from the lexicon (`contactText`) — a function cannot cross into a client component, and
 * the island must not import the whole message table.
 */
export const FORM_TEXT_KEYS = [
  'contactPage.formName',
  'contactPage.formEmail',
  'contactPage.formWhatsapp',
  'contactPage.formMessage',
  'contactPage.formSubmit',
  'contactPage.formSending',
  'contactPage.formReply',
  'contactPage.formSuccessTitle',
  'contactPage.formSuccessBody',
  'contactPage.formPromise',
  'contactPage.formPrivacy',
  'lead.error.name',
  'lead.error.message',
  'lead.error.contact',
  'lead.error.whatsapp',
  'lead.error.email',
  'lead.error.invalid',
  'lead.error.challenge',
  'lead.error.rate',
  'lead.error.unavailable',
] as const

export type FormTextKey = (typeof FORM_TEXT_KEYS)[number]
export type FormText = Readonly<Record<FormTextKey, string>>

/** The island's words from any `t` that knows these keys. */
export function formText(t: (key: FormTextKey) => string): FormText {
  return Object.fromEntries(FORM_TEXT_KEYS.map((key) => [key, t(key)])) as FormText
}
