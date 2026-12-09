/**
 * The shop's contact form submit, away from Next so a test can run it on doubles: the form's
 * values become a `contact` lead for the shop through the lead service, which notifies the owner.
 * `site`, `kind` and `source` are this module's constants — nothing in the request picks them.
 * The field checks run before Turnstile is asked, so a form with a mistake does not spend the
 * visitor's one-time token; the service still validates again as the authority.
 */
import { createLead, parseLeadInput, type LeadContext, type LeadDeps } from '@engine/site/leads'

import {
  CONSENT_VERSION,
  CONTACT_FIELDS,
  EMPTY_VALUES,
  FORM_ERROR_KEYS,
  TURNSTILE_FIELD,
  type ContactField,
  type ContactState,
  type ContactValues,
} from './state'

const text = (value: FormDataEntryValue | null): string => (typeof value === 'string' ? value : '')

/** Each field's longest kept value, inside the lead service's own limits. */
const FIELD_LIMIT: Record<ContactField, number> = {
  name: 200,
  email: 254,
  whatsapp: 32,
  message: 2000,
}

export function formValues(form: FormData): ContactValues {
  return Object.fromEntries(
    CONTACT_FIELDS.map((field) => [field, text(form.get(field)).slice(0, FIELD_LIMIT[field])]),
  ) as ContactValues
}

export async function handleContactForm(
  deps: LeadDeps,
  form: FormData,
  ip: string | null,
): Promise<ContactState> {
  const values = formValues(form)
  const context: LeadContext = {
    kind: 'contact',
    site: 'shop',
    source: 'form',
    consentVersion: CONSENT_VERSION,
  }
  const input = {
    name: values.name,
    email: values.email,
    whatsapp: values.whatsapp,
    message: values.message,
    locale: text(form.get('locale')) === 'id' ? 'id' : 'en',
    consent: true,
  }

  const early = parseLeadInput(input, context)
  if (!early.ok) return { status: 'error', values, errors: early.errors }

  const result = await createLead(deps, {
    input,
    context,
    turnstileToken: text(form.get(TURNSTILE_FIELD)) || null,
    ip,
  })
  if (result.ok) return { status: 'success', errors: {}, values: EMPTY_VALUES }
  return {
    status: 'error',
    values,
    errors: result.reason === 'invalid' ? result.errors : { form: FORM_ERROR_KEYS[result.reason] },
  }
}
