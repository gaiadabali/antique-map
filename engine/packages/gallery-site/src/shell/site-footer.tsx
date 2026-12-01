/** The gallery's footer: titled link columns, contact and hours from `site-settings`, the legal row and the sister bridge. */
import type { LocaleCode } from '@engine/config/constants'

import { Footer } from '@engine/ui/footer'
import type { PublicSiteSettings } from '@engine/site/site-settings'

import { ContactBlock } from './contact-block'
import type { NavItemSpec } from './primary-nav'
import { siteHref, sisterHref, type ShellText } from './site'
import styles from './shell.module.css'

type ShellPart = {
  readonly locale: LocaleCode
  /** The logo for the footer's dark ground. */
  readonly logoOnDark: string
}

type Column = { readonly title: string; readonly links: readonly NavItemSpec[] }

function columnsOf(t: ShellText): readonly Column[] {
  const href = siteHref('gallery')
  return [
    {
      title: t('footer.title.explore'),
      links: [
        { label: 'footer.collection', href: (l) => href('browse', {}, l) },
        { label: 'footer.makers', href: (l) => href('maker', {}, l) },
        { label: 'footer.places', href: (l) => href('place', {}, l) },
        { label: 'footer.stories', href: (l) => href('story', {}, l) },
      ],
    },
    {
      title: t('footer.title.about'),
      links: [
        { label: 'footer.sellToUs', href: (l) => href('sellToUs', {}, l) },
        { label: 'footer.about', href: (l) => href('page', { slug: 'about' }, l) },
        { label: 'footer.contact', href: (l) => href('contact', {}, l) },
      ],
    },
  ]
}

export function SiteFooter({
  shell,
  settings,
  t,
}: {
  shell: ShellPart
  settings: PublicSiteSettings
  t: ShellText
}) {
  const locale = shell.locale
  const page = (slug: string) => siteHref('gallery')('page', { slug }, locale)
  return (
    <Footer
      logo={<img className="site-logo" src={shell.logoOnDark} alt="" />}
      nav={columnsOf(t).map((column) => (
        <div className={styles.footerGroup} key={column.title}>
          <h2 className={styles.footerTitle}>{column.title}</h2>
          <ul className={styles.footerList}>
            {column.links.map((item) => (
              <li key={item.label}>
                <a className={styles.footerLink} href={item.href(locale)}>
                  {t(item.label)}
                </a>
              </li>
            ))}
          </ul>
        </div>
      ))}
      legal={
        <ul className={styles.legalList}>
          <li>
            <a className={styles.footerLink} href={page('privacy')}>
              {t('shell.privacy')}
            </a>
          </li>
          <li>
            <a className={styles.footerLink} href={page('terms')}>
              {t('shell.terms')}
            </a>
          </li>
          <li>
            {/* The two-way bridge: the shop lives on its own host, so the link is absolute — a
                root-relative path would land on this site's own home. */}
            <a className={styles.footerLink} href={sisterHref(locale)}>
              {t('shell.sister')}
            </a>
          </li>
        </ul>
      }
      social={
        <div className={styles.footerGroup}>
          <h2 className={styles.footerTitle}>{t('shell.contact')}</h2>
          <div className={styles.footerContact}>
            <ContactBlock settings={settings} t={t} />
            {settings.hours && (
              <p className={styles.footerLine}>
                {t('shell.hours')}: {settings.hours}
              </p>
            )}
            {settings.replyPromise && <p className={styles.footerLine}>{settings.replyPromise}</p>}
          </div>
        </div>
      }
    />
  )
}
