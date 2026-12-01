/**
 * The gallery root's frame and metadata, the same in either app: the shell's frame for a locale
 * (`shellOf`), the layout's metadata (`galleryMetadata`) and the home's canonical and alternates
 * (`homeMetadata`). Absolute URLs — `metadataBase`, the canonical and alternates, Open Graph's image
 * — are built on the canonical origin from the host list (`currentSite`), never on the request's
 * `Host`. Icons and the web manifest are linked at their root URLs, which the proxy answers from the
 * gallery's own files; never Next's file conventions (`app/icon.*`, `app/manifest.ts`).
 */
import type { SiteLocale } from '@engine/config/sites'
import { SITE_ASSETS } from '@engine/http/manifest'
import type { Metadata } from 'next'

import type { GalleryShellFrame } from './gallery-shell'
import { siteLocale } from './messages'
import { currentSite, siteAsset, siteHref, type CurrentSite } from './site'

type LocaleParams = Promise<{ locale: string }>

/** The shell's frame for the gallery and a locale. */
export function shellOf(site: CurrentSite, locale: SiteLocale): GalleryShellFrame {
  const href = siteHref('gallery')
  return {
    site: { key: 'gallery', name: site.name },
    locale,
    homeHref: href('home', {}, locale),
    locales: site.locales.supported.map((each) => ({
      locale: each,
      href: href('home', {}, each),
      current: each === locale,
    })),
    logo: siteAsset('gallery', SITE_ASSETS.logo),
    logoOnDark: siteAsset('gallery', SITE_ASSETS.logoOnDark),
  }
}

/**
 * The gallery's Open Graph floor. A page that sets `openGraph` replaces its layout's whole object
 * (Next merges metadata one key deep), so a page builds on this rather than writing its own.
 */
function openGraphOf(site: CurrentSite, locale: string): NonNullable<Metadata['openGraph']> {
  return {
    siteName: site.name,
    locale,
    images: [{ url: siteAsset('gallery', SITE_ASSETS.ogImage) }],
  }
}

/** The root layout's metadata: the title template, the origin, the icons and Open Graph's floor. */
export async function galleryMetadata(params: LocaleParams): Promise<Metadata> {
  const site = await currentSite('gallery')
  const locale = siteLocale('gallery', (await params).locale)
  if (locale === null) return {}
  return {
    title: { default: site.name, template: `%s · ${site.name}` },
    ...(site.origin === null ? {} : { metadataBase: new URL(site.origin) }),
    icons: { icon: `/${SITE_ASSETS.favicon}`, apple: `/${SITE_ASSETS.touchIcon}` },
    manifest: `/${SITE_ASSETS.manifest}`,
    openGraph: openGraphOf(site, locale),
  }
}

/** The home's canonical and its alternates, one per locale, `x-default` English. */
export async function homeMetadata(params: LocaleParams): Promise<Metadata> {
  const site = await currentSite('gallery')
  const locale = siteLocale('gallery', (await params).locale)
  if (locale === null) return {}
  const href = siteHref('gallery')
  const languages = Object.fromEntries(
    site.locales.supported.map((each) => [each, href('home', {}, each)]),
  )
  return {
    alternates: {
      canonical: href('home', {}, locale),
      languages: { ...languages, 'x-default': href('home', {}, site.locales.default) },
    },
    openGraph: { ...openGraphOf(site, locale), url: href('home', {}, locale) },
  }
}
