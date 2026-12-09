/**
 * What the shop's contact form's server action answers and its island renders (the owner's
 * request of 2026-12-09: a message by the website, kept in the CMS, instead of an email link).
 * Plain data only: it crosses from the server to the browser, so errors are lexicon keys and the
 * typed values come back so a refused post does not empty the form.
 */

export const CONTACT_FIELDS = ['name', 'email', 'whatsapp', 'message'] as const
export type ContactField = (typeof CONTACT_FIELDS)[number]
export type ContactValues = Record<ContactField, string>

export type ContactState = {
  readonly status: 'idle' | 'error' | 'success'
  /** Field name (or `form`) → lexicon key. Empty unless `status` is `error`. */
  readonly errors: Readonly<Record<string, string>>
  /** What the visitor typed, so a refused post does not empty the form. Empty after success. */
  readonly values: ContactValues
}

export const EMPTY_VALUES: ContactValues = { name: '', email: '', whatsapp: '', message: '' }

export const INITIAL_CONTACT_STATE: ContactState = {
  status: 'idle',
  errors: {},
  values: EMPTY_VALUES,
}

/** The form-level errors the lead service answers with besides a field's own. */
export const FORM_ERROR_KEYS = {
  challenge: 'lead.error.challenge',
  rate: 'lead.error.rate',
  unavailable: 'lead.error.unavailable',
} as const

/** The consent the lead records: sending the form under its privacy line is the consent. */
export const CONSENT_VERSION = 'shop-contact-2026-12-09'

/** Turnstile's hidden field, inserted into the form by the widget. */
export const TURNSTILE_FIELD = 'cf-turnstile-response'
