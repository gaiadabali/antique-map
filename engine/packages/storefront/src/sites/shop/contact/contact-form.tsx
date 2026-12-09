'use client'

/**
 * The shop's contact form island: `useActionState` over the Server Action, so a refused post comes
 * back with per-field errors and the typed values, a good one with a success state, and the button
 * is disabled while the post is in flight. The words arrive as plain strings (`./form-text`).
 */
import { useActionState } from 'react'

import { submitContact } from './action'
import type { FormText } from './form-text'
import { ContactFormView } from './form-view'
import { INITIAL_CONTACT_STATE } from './state'

export function ContactForm({
  text,
  locale,
  siteKey,
  privacyHref,
}: {
  readonly text: FormText
  readonly locale: 'en' | 'id'
  readonly siteKey: string | null
  readonly privacyHref: string
}) {
  const [state, action, pending] = useActionState(submitContact, INITIAL_CONTACT_STATE)
  return (
    <ContactFormView
      text={text}
      state={state}
      pending={pending}
      action={action}
      locale={locale}
      siteKey={siteKey}
      privacyHref={privacyHref}
      resetToken={state}
    />
  )
}
