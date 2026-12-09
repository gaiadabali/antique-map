/**
 * The shop shell's own message keys (the redesign of 2026-10-20: the header's search and bag
 * icons), with their neutral defaults; the values are in `../lexicon/{en,id}.json`. The shared
 * shell's keys stay in `shell/messages.ts`, which the gallery reads too.
 */
import { createMessages, defineMessages } from '@engine/i18n'
import type { SiteLocale } from '@engine/config/sites'

import { SITE_COPY } from '../../../shell/copy'

export const SHOP_SHELL_MESSAGES = defineMessages({
  'shell.shop.search': 'Search',
  'shell.shop.searchField': 'Search the shop',
  'shell.shop.searchSubmit': 'Search',
  'shell.shop.searchClose': 'Close search',
  'shell.shop.bag': 'Cart',
  'shell.shop.bagCount': 'Cart, {count} items',
  'shell.shop.home': 'Home',
  'shell.shop.breadcrumb': 'Breadcrumb',
  // The footer's last line when the owner sets none (TASKS.md 27.5.c).
  'shell.shop.copyright': '© {year} Old East Indies',
  // The bar's legal links while the owner lists none of their own (the UI/UX revision of 2026-12-07).
  'shell.shop.privacy': 'Privacy Policy',
  'shell.shop.terms': 'Terms & Conditions',
  // A staff member's draft preview (TASKS.md 27.5.a).
  'shell.shop.preview': 'Preview: you are seeing this page’s latest draft.',
  'shell.shop.previewLeave': 'Leave preview',
})

export type ShopShellMessageKey = keyof typeof SHOP_SHELL_MESSAGES

export type ShopShellText = (key: ShopShellMessageKey, params?: Record<string, string>) => string

/** The shop shell's words for one locale. */
export function shopShellText(locale: SiteLocale): ShopShellText {
  const messages = createMessages({
    defaults: SHOP_SHELL_MESSAGES,
    locale,
    defaultLocale: 'en',
    copy: SITE_COPY.shop,
  })
  return (key, params) => messages.t(key, params)
}
