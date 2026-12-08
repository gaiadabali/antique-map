/**
 * The shop's contact details (TASKS.md 28.2; the owner's feedback of 2026-11-19: "contact details
 * on the top of the page and at the bottom; also in the drop-down list"): the phone, WhatsApp and
 * email from `site-settings.shop.contact` (`@engine/site/site-settings`, public fields only). No
 * address: the owner took it out of the header, the footer and the menu (2026-11-24). Drawn inside
 * the phone's menu; the footer has its own Contact column. With no detail set, nothing is drawn.
 *
 * The slim bar above the header is gone (the owner, 2026-12-08): its icons — the owner's accounts
 * and WhatsApp (`./contact-icons`) — sit beside the bag in the header (`HeaderContactIcons`).
 */
import type { SiteLocale } from '@engine/config/sites'
import type { PublicSiteSettings } from '@engine/site/site-settings'

import { sectionsText } from '../sections/copy'
import { ContactIcons, contactIconLinks } from './contact-icons'
import styles from './contact-strip.module.css'

type Line = {
  readonly key: 'phone' | 'whatsapp' | 'email'
  readonly text: string
  readonly href?: string
  readonly label?: string
  readonly away?: boolean
}

/** The settings' contact as lines, in the owner's order: phone, WhatsApp, email. */
export function contactLinesOf(
  contact: PublicSiteSettings['contact'],
  locale: SiteLocale,
): readonly Line[] {
  const t = sectionsText(locale)
  const lines: Line[] = []
  if (contact.phone) {
    lines.push({
      key: 'phone',
      text: contact.phone,
      href: `tel:${contact.phone.replace(/[^+\d]/g, '')}`,
      label: t('contact.phoneLabel', { number: contact.phone }),
    })
  }
  if (contact.whatsapp) {
    lines.push({
      key: 'whatsapp',
      text: t('contact.whatsapp', { number: contact.whatsapp }),
      href: `https://wa.me/${contact.whatsapp.replace(/\D/g, '')}`,
      label: t('contact.whatsappLabel', { number: contact.whatsapp }),
      away: true,
    })
  }
  if (contact.email) {
    lines.push({
      key: 'email',
      text: contact.email,
      href: `mailto:${contact.email}`,
      label: t('contact.emailLabel', { email: contact.email }),
    })
  }
  return lines
}

/** The header's icons beside the bag: the owner's accounts, then WhatsApp (a wide screen only). */
export function HeaderContactIcons({
  contact,
  locale,
  social,
  newTab,
}: {
  readonly contact: PublicSiteSettings['contact']
  readonly locale: SiteLocale
  readonly social: PublicSiteSettings['social']
  readonly newTab: (label: string) => string
}) {
  const whatsapp = contactLinesOf(contact, locale).find((line) => line.key === 'whatsapp')
  return (
    <ContactIcons
      links={contactIconLinks(social, whatsapp)}
      newTab={newTab}
      className={styles.headerIcons}
      linkClassName={styles.headerIconLink}
    />
  )
}

export function ContactStrip({
  contact,
  locale,
  social,
  newTab,
}: {
  readonly contact: PublicSiteSettings['contact']
  readonly locale: SiteLocale
  /** The menu's icons: the owner's accounts (WhatsApp's from `contact`). */
  readonly social?: PublicSiteSettings['social']
  /** An icon's name with "opens in a new tab", from the shell's lexicon. */
  readonly newTab?: (label: string) => string
}) {
  const lines = contactLinesOf(contact, locale)
  const icons = newTab
    ? contactIconLinks(
        social ?? null,
        lines.find((line) => line.key === 'whatsapp'),
      )
    : []
  // The menu leaves WhatsApp's words out (the owner's request, 2026-11-24).
  const shown = lines.filter((line) => line.key !== 'whatsapp')
  if (shown.length === 0 && icons.length === 0) return null
  return (
    <nav
      className={styles.menu}
      aria-label={sectionsText(locale)('contact.label')}
      data-contact="menu"
    >
      {shown.length > 0 ? (
        <ul className={styles.list}>
          {shown.map((line) => (
            <li key={line.key} className={styles.item} data-line={line.key}>
              {line.href ? (
                <a
                  href={line.href}
                  aria-label={line.label}
                  {...(line.away ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                >
                  {line.text}
                </a>
              ) : (
                <span>{line.text}</span>
              )}
            </li>
          ))}
        </ul>
      ) : null}
      {newTab ? (
        <ContactIcons
          links={icons}
          newTab={newTab}
          className={styles.icons}
          linkClassName={styles.iconLink}
        />
      ) : null}
    </nav>
  )
}
