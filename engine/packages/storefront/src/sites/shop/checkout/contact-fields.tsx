'use client'

/**
 * The checkout's contact fields: name, WhatsApp number and email, each with an example as its
 * placeholder (the owner, 2026-12-09). The WhatsApp field takes digits, `+` and spaces only —
 * anything else typed or pasted is dropped as it arrives; the server still checks the number.
 * Uncontrolled like the rest of the form: `submissionId` remounts the fields with the echoed
 * values after a refusal (`checkout-form`).
 */
import { Input } from '@engine/ui/input'
import styles from './checkout.module.css'

export type ContactLabels = {
  readonly contactTitle: string
  readonly fullName: string
  readonly fullNameHint: string
  readonly namePlaceholder: string
  readonly whatsapp: string
  readonly whatsappHint: string
  readonly whatsappPlaceholder: string
  readonly email: string
  readonly emailPlaceholder: string
}

export type ContactField = 'contact.name' | 'contact.whatsapp' | 'contact.email'

type Props = {
  readonly labels: ContactLabels
  readonly values?: { readonly name: string; readonly whatsapp: string; readonly email: string }
  /** The refusal's words for a field the server marked, else nothing. */
  readonly bad: (field: ContactField) => string | undefined
  readonly submissionId: number
}

/** What a phone number may hold here: digits, `+` and spaces. */
export const phoneOnly = (value: string): string => value.replace(/[^\d+ ]/g, '')

export function ContactFields({ labels, values, bad, submissionId }: Props): React.ReactElement {
  return (
    <section className={styles.section}>
      <h2 className={styles.sectionTitle}>{labels.contactTitle}</h2>
      <Input
        key={`name-${submissionId}`}
        id="checkout-name"
        name="name"
        label={labels.fullName}
        hint={labels.fullNameHint}
        placeholder={labels.namePlaceholder}
        error={bad('contact.name')}
        autoComplete="name"
        defaultValue={values?.name}
        required
      />
      <Input
        key={`whatsapp-${submissionId}`}
        id="checkout-whatsapp"
        name="whatsapp"
        type="tel"
        inputMode="tel"
        label={labels.whatsapp}
        hint={labels.whatsappHint}
        placeholder={labels.whatsappPlaceholder}
        error={bad('contact.whatsapp')}
        autoComplete="tel"
        defaultValue={values?.whatsapp}
        required
        onInput={(event) => {
          const field = event.currentTarget
          const clean = phoneOnly(field.value)
          if (clean !== field.value) field.value = clean
        }}
      />
      <Input
        key={`email-${submissionId}`}
        id="checkout-email"
        name="email"
        type="email"
        label={labels.email}
        placeholder={labels.emailPlaceholder}
        error={bad('contact.email')}
        autoComplete="email"
        defaultValue={values?.email}
        required
      />
    </section>
  )
}
