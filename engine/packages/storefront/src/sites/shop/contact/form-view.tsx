/**
 * The shop's contact form as a pure view of its state: name, email, WhatsApp and the message. The
 * island (`./contact-form`) feeds it the action's state and `pending`; a test renders it directly.
 * Per-field errors are lexicon keys the server chose, shown under their fields; a refusal that is
 * not a field's (the security check, the rate limit) shows above the button. Tokens and shared
 * components only — the partnership form's styles.
 */
import { Button } from '@engine/ui/button'
import { FormMessage } from '@engine/ui/form-message'
import { Input } from '@engine/ui/input'
import { Textarea } from '@engine/ui/textarea'

import styles from '../partnership/partnership-form.module.css'
import { TurnstileWidget } from '../partnership/turnstile-widget'
import type { FormText } from './form-text'
import type { ContactState } from './state'

type Props = {
  readonly text: FormText
  readonly state: ContactState
  readonly pending: boolean
  readonly action: (form: FormData) => void
  readonly locale: 'en' | 'id'
  /** Turnstile's public site key, or `null` while the host has none — the server then refuses. */
  readonly siteKey: string | null
  readonly privacyHref: string
  /** Changes after each submit so the widget fetches a fresh token. */
  readonly resetToken?: unknown
}

export function ContactFormView({
  text,
  state,
  pending,
  action,
  locale,
  siteKey,
  privacyHref,
  resetToken,
}: Props) {
  if (state.status === 'success') {
    return (
      <div className={styles.form}>
        <FormMessage tone="success">
          <strong>{text['contactPage.formSuccessTitle']}</strong>
          <p className={styles.messageBody}>{text['contactPage.formSuccessBody']}</p>
        </FormMessage>
      </div>
    )
  }

  const words: Readonly<Record<string, string>> = text
  const say = (key: string | undefined): string | undefined =>
    key === undefined ? undefined : (words[key] ?? text['lead.error.invalid'])
  const { errors, values } = state

  return (
    <form className={styles.form} action={action} noValidate>
      <input type="hidden" name="locale" value={locale} />
      <Input
        label={text['contactPage.formName']}
        id="c-name"
        name="name"
        autoComplete="name"
        defaultValue={values.name}
        error={say(errors.name)}
        required
      />
      {errors.contact !== undefined && (
        <FormMessage tone="error">{say(errors.contact)}</FormMessage>
      )}
      <Input
        label={text['contactPage.formEmail']}
        id="c-email"
        name="email"
        type="email"
        autoComplete="email"
        defaultValue={values.email}
        error={say(errors.email)}
        required
      />
      <Input
        label={text['contactPage.formWhatsapp']}
        id="c-whatsapp"
        name="whatsapp"
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        defaultValue={values.whatsapp}
        error={say(errors.whatsapp)}
      />
      <Textarea
        label={text['contactPage.formMessage']}
        id="c-message"
        name="message"
        rows={5}
        maxLength={2000}
        defaultValue={values.message}
        error={say(errors.message)}
        required
      />
      {siteKey !== null && <TurnstileWidget siteKey={siteKey} resetToken={resetToken} />}
      {errors.form !== undefined && <FormMessage tone="error">{say(errors.form)}</FormMessage>}
      <div className={styles.actions}>
        <Button variant="primary" size="small" type="submit" disabled={pending}>
          {pending ? text['contactPage.formSending'] : text['contactPage.formSubmit']}
        </Button>
        <p className={styles.formNote}>{text['contactPage.formReply']}</p>
      </div>
      {/* No consent box: sending under this line and its privacy notice is the consent, recorded
          with the lead as CONSENT_VERSION (COMPLIANCE.md §6). */}
      <p className={styles.promise}>
        {text['contactPage.formPromise']}{' '}
        <a href={privacyHref} className={styles.privacy}>
          {text['contactPage.formPrivacy']}
        </a>
      </p>
    </form>
  )
}
