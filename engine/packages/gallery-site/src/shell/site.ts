/**
 * The gallery as one request sees it, read at request time. The app serving it is known from its
 * tree (today's app rewrote the request into `app/(gallery)/gallery/…`; the gallery app serves
 * nothing else), so nothing here trusts a header. What it adds is the canonical origin, from the
 * environment: the gallery app's `SITE_HOSTS`, or today's two-site `GALLERY_HOSTS` (`siteOrigin`) —
 * the process's, so never read while `next build` prerenders: `connection()` comes first. Next
 * renders a layout and its page concurrently, so the layout's own `connection()` does not hold the
 * page back (the Cache Components spike §1); every caller — a layout, a page, metadata — comes
 * through here.
 */
import type { LocaleCode } from '@engine/config/constants'
import {
  appOrigin,
  createHref,
  siteOrigin,
  sisterOrigin,
  SITES,
  type Href,
  type SiteLocale,
} from '@engine/config/sites'
import { SITE_ASSETS } from '@engine/http/manifest'
import type { ShellMessageKey } from '@engine/i18n/shell'
import { connection } from 'next/server'

import { siteMessages } from './messages'

export type CurrentSite = (typeof SITES)['gallery'] & {
  /** The canonical origin every absolute URL is built on; `null` while the host list is unusable. */
  readonly origin: string | null
}

type Env = Readonly<Record<string, string | undefined>>

/** The gallery's canonical origin: the one-app list when the process has one, else the two-site one. */
export function galleryOrigin(env: Env = process.env): string | null {
  return env.SITE_HOSTS?.trim() ? appOrigin('gallery', env) : siteOrigin('gallery', env)
}

/**
 * The shop's origin, for the footer's bridge: `SHOP_ORIGIN` or today's two-site list
 * (`sisterOrigin`); `null` draws the path alone.
 */
export function shopOrigin(env: Env = process.env): string | null {
  return sisterOrigin('gallery', env)
}

export async function currentSite(key: 'gallery'): Promise<CurrentSite> {
  await connection()
  return { ...SITES[key], origin: galleryOrigin() }
}

const galleryHref: Href = createHref(SITES.gallery)

/** The gallery's `href()`: every link a page renders, built on the server, never spelt by hand. */
export function siteHref(key: 'gallery'): Href {
  void key
  return galleryHref
}

/** A gallery file's public path, `/gallery/<file>`, which the proxy passes through on its hosts. */
export function siteAsset(key: 'gallery', file: (typeof SITE_ASSETS)[keyof typeof SITE_ASSETS]) {
  return `/${key}/${file}`
}

export type ShellText = (key: ShellMessageKey, params?: Record<string, string>) => string

/** The shell's words for the gallery and a locale. */
export function shellText(site: 'gallery', locale: SiteLocale): ShellText {
  const { t } = siteMessages(site, locale)
  return (key, params) => t(key, params)
}

const shopHref: Href = createHref(SITES.shop)

/** The shop's home on its own host: an absolute URL, or the path when no origin is known. */
export function sisterHref(locale: SiteLocale | LocaleCode): string {
  const path = shopHref('home', {}, locale as SiteLocale)
  const origin = shopOrigin()
  return origin === null ? path : `${origin}${path}`
}
