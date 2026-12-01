/**
 * The gallery's home (ticket 4.3.b), from the design team's drawing: the composition lives in
 * `../sites/gallery/home`; this page hands it the locale, the gallery's `href()` and the lexicon's
 * words. The gallery never names a price; its featured works are streamed below the fold.
 */
import type { Metadata } from 'next'
import { connection } from 'next/server'

import type { SiteLocale } from '@engine/config/sites'

import { siteLocale as resolveLocale } from '../shell/messages'
import { siteHref } from '../shell/site'
import { homeMetadata } from '../shell/metadata'
import { GalleryHome } from '../sites/gallery/home/gallery-home'
import { homeText } from '../sites/gallery/home/home-messages'
import type { LocaleProps } from './props'

export async function generateMetadata({ params }: LocaleProps): Promise<Metadata> {
  const [metadata, raw] = await Promise.all([homeMetadata(params), params])
  const locale = resolveLocale('gallery', raw.locale)
  if (locale === null) return metadata
  return { ...metadata, description: homeText(locale)('home.gallery.lede') }
}

export default async function GalleryHomePage({ params }: LocaleProps) {
  // Dynamic at request time: the home's cached loaders read the CMS, never at build — and the
  // layout's own `connection()` does not hold this page back (shell/site.ts).
  await connection()
  const { locale } = await params
  const href = siteHref('gallery')
  return (
    <GalleryHome
      locale={locale as 'en' | 'id'}
      href={(surface, linkParams, linkLocale) =>
        href(surface, linkParams, linkLocale as SiteLocale)
      }
      t={homeText(locale as SiteLocale)}
    />
  )
}
