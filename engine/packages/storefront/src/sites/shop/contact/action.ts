'use server'

/**
 * The shop's contact form Server Action: reached by anyone who can POST, so it trusts nothing but
 * what `handleContactForm` validates — Turnstile, the per-address limit and the lead service's
 * validator all run server-side. The client address is the one nginx appended to
 * `X-Forwarded-For` (`@engine/chat/server/identity`).
 */
import { headers } from 'next/headers'

import { clientAddress } from '@engine/chat/server/identity'
import { leadDeps } from '@engine/site/leads/deps'

import { FORM_ERROR_KEYS, type ContactState } from './state'
import { formValues, handleContactForm } from './submit'

export async function submitContact(
  _previous: ContactState,
  form: FormData,
): Promise<ContactState> {
  try {
    const [deps, requestHeaders] = await Promise.all([leadDeps(), headers()])
    return await handleContactForm(deps, form, clientAddress(requestHeaders))
  } catch {
    // No database yet, or Payload would not start: the visitor's words are not kept anywhere.
    return {
      status: 'error',
      values: formValues(form),
      errors: { form: FORM_ERROR_KEYS.unavailable },
    }
  }
}
