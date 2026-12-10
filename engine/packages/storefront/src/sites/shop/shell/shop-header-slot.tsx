/**
 * The shop header's server half: the links with the current page marked (from the public path the
 * proxy hands the request, as `PrimaryNav` reads it), the search and bag addresses, each marked
 * current on its own page (the design pass: shown in bold), the bag's count, and the owner's
 * accounts as icons beside the bag (the UI/UX revision of 2026-12-04). The links are the
 * owner's main menu (`shop-header`; TASKS.md 27.5.c), or the shop's own four while the menu is empty.
 * The client half is `./shop-header`.
 */
import type { LocaleCode } from '@engine/config/constants'
import type { SiteLocale } from '@engine/config/sites'
import { PROXY_REQUEST_HEADERS } from '@engine/http/manifest'
import type { ReactNode } from 'react'
import { headers } from 'next/headers'

import type { NavLink } from '../../../server/shop/pages/navigation/load'
import { isCurrent, navItems } from '../../../shell/primary-nav'
import { siteHref, type ShellText } from '../../../shell/site'
import { BagLink } from './bag-link'
import { ContactIcons, type ContactIconLink } from './contact-icons'
import { SearchBar } from './search-bar'
import type { ColourProps } from '../ui/colour-props'
import { ShopHeader } from './shop-header'
import styles from './header-social.module.css'
import { shopShellText } from './shell-messages'

type Props = {
  readonly locale: LocaleCode
  readonly logo: ReactNode
  readonly locales: ReactNode
  /** The drawer's languages (the header's code list on a phone). */
  readonly drawerLocales?: ReactNode
  /** The owner's accounts and WhatsApp, drawn as icons beside the bag. */
  readonly icons?: readonly ContactIconLink[]
  /** An icon's name with "opens in a new tab", from the shell's lexicon. */
  readonly newTab?: (label: string) => string
  /** The owner's main menu, resolved; empty draws the shop's own four links. */
  readonly menu: readonly NavLink[]
  /** The contact details, drawn in the phone's menu (TASKS.md 28.2). */
  readonly contact?: ReactNode
  readonly t: ShellText
  /** The owner's header colour and the logo for the white phone menu (2026-12-10). */
  readonly colour?: ColourProps
  readonly drawerLogo?: ReactNode
}

export async function ShopHeaderSlot({
  locale,
  logo,
  locales,
  drawerLocales,
  icons = [],
  newTab,
  menu,
  contact,
  t,
  colour,
  drawerLogo,
}: Props) {
  const path = (await headers()).get(PROXY_REQUEST_HEADERS.publicPath)
  const href = siteHref('shop')
  const words = shopShellText(locale as SiteLocale)
  const links =
    menu.length > 0
      ? menu.map((item) => ({
          href: item.href,
          label: item.label,
          current: !item.external && isCurrent(path, item.href),
          ...(item.external ? { newTabLabel: t('shell.newTab', { label: item.label }) } : {}),
        }))
      : navItems('shop').map((item) => {
          const target = item.href(locale)
          return { href: target, label: t(item.label), current: isCurrent(path, target) }
        })
  const searchAction = href('search', { q: '' }, locale)
  const cartHref = href('cart', {}, locale)
  return (
    <ShopHeader
      logo={logo}
      {...(colour ? { colour } : {})}
      {...(drawerLogo ? { drawerLogo } : {})}
      links={links}
      locales={locales}
      drawerLocales={drawerLocales}
      contact={contact}
      social={
        newTab && icons.length > 0 ? (
          <ContactIcons
            links={icons}
            newTab={newTab}
            className={styles.socialList}
            linkClassName={styles.socialLink}
          />
        ) : null
      }
      search={
        <SearchBar
          action={searchAction}
          current={isCurrent(path, searchAction.split('?')[0] ?? searchAction)}
          openLabel={words('shell.shop.search')}
          fieldLabel={words('shell.shop.searchField')}
          submitLabel={words('shell.shop.searchSubmit')}
          closeLabel={words('shell.shop.searchClose')}
        />
      }
      bag={<BagLink href={cartHref} current={isCurrent(path, cartHref)} t={words} />}
      navLabel={t('shell.menu')}
      openLabel={t('shell.menu.open')}
      closeLabel={t('shell.menu.close')}
      menuLabel={t('shell.menu')}
    />
  )
}
