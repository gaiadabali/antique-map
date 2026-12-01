/**
 * The gallery's header links: quiet text that underlines on hover and on the current page (a link's
 * `aria-current`), never permanently. The current page comes from the path the proxy hands the
 * request (`x-public-path`), the same one the language switcher keeps.
 */
import type { LocaleCode } from '@engine/config/constants'
import { PROXY_REQUEST_HEADERS } from '@engine/http/manifest'
import { headers } from 'next/headers'

import type { ShellMessageKey } from './messages'
import { siteHref, type ShellText } from './site'
import styles from './shell.module.css'
import { isCurrent } from '@engine/site/shell'

export { isCurrent }

/** One link: its surface, its params and the lexicon key of its label. */
export type NavItemSpec = {
  readonly label: ShellMessageKey
  readonly href: (locale: LocaleCode) => string
}

/** The gallery's header links, from the drawing, each a real surface of the gallery. */
export function navItems(): readonly NavItemSpec[] {
  const href = siteHref('gallery')
  return [
    { label: 'nav.collection', href: (l) => href('browse', {}, l) },
    { label: 'nav.makers', href: (l) => href('maker', {}, l) },
    { label: 'nav.places', href: (l) => href('place', {}, l) },
    { label: 'nav.stories', href: (l) => href('story', {}, l) },
    { label: 'nav.sellToUs', href: (l) => href('sellToUs', {}, l) },
  ]
}

export async function PrimaryNav({ locale, t }: { locale: LocaleCode; t: ShellText }) {
  const path = (await headers()).get(PROXY_REQUEST_HEADERS.publicPath)
  return (
    <nav className={styles.nav} aria-label={t('shell.menu')}>
      <ul className={styles.navList}>
        {navItems().map((item) => {
          const href = item.href(locale)
          return (
            <li key={item.label}>
              <a
                className={styles.navLink}
                href={href}
                aria-current={isCurrent(path, href) ? 'page' : undefined}
              >
                {t(item.label)}
              </a>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
