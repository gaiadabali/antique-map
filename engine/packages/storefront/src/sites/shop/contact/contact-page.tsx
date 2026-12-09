/**
 * The shop's contact page view (the owner's request of 2026-12-09): the words at the left with
 * WhatsApp for a visitor who would rather chat, the form on white at the right — the partnership
 * page's apply band. The form makes a `contact` lead in the CMS, which notifies the owner. The
 * contact is site-settings' public fields; Turnstile's public site key reaches the browser only as
 * a prop (SECURITY.md K2).
 */
import type { PublicSiteSettings } from '@engine/site/site-settings'

import { Caps } from '../ui/caps-link'
import hover from '../ui/hover-line.module.css'
import { ContactForm } from '../ui/lazy-islands'
import { spacedNumber } from '../partnership/enquiry-sections'
import styles from '../partnership/partnership-page.module.css'
import { formText } from './form-text'
import { contactText } from './messages'

export function ContactPage({
  locale,
  contact,
  siteKey,
  privacyHref,
}: {
  readonly locale: 'en' | 'id'
  readonly contact: PublicSiteSettings['contact']
  readonly siteKey: string | null
  readonly privacyHref: string
}) {
  const t = contactText(locale)
  const whatsapp = contact.whatsapp
  return (
    <section className={styles.apply} aria-labelledby="contact-title">
      <div className={styles.applyText}>
        <Caps className={styles.eyebrow}>{t('contactPage.eyebrow')}</Caps>
        <h1 id="contact-title" className={styles.applyTitle}>
          {t('contactPage.title')}
        </h1>
        <p className={styles.applyBody}>{t('contactPage.lede')}</p>
        {whatsapp ? (
          <p className={styles.talk}>
            {t('contactPage.talkFirst')}
            <br />
            {/* a new tab, so the form and what the visitor typed stay open behind WhatsApp */}
            <a
              href={`https://wa.me/${whatsapp.replace(/\D/g, '')}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={t('contactPage.talkWhatsappLabel', { number: spacedNumber(whatsapp) })}
              className={`${styles.talkLink} ${hover.line}`}
            >
              {t('contactPage.talkWhatsapp', { number: spacedNumber(whatsapp) })}
            </a>
          </p>
        ) : null}
      </div>
      <div className={styles.panel}>
        <ContactForm
          text={formText(t)}
          locale={locale}
          siteKey={siteKey}
          privacyHref={privacyHref}
        />
      </div>
    </section>
  )
}
