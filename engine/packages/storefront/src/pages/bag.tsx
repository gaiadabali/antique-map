/** The bag page (6.2.b; EXPERIENCE-SHOP.md §5): the cookie bag, priced by the server. */
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'

import { readBag } from '../server/shop/bag'
import { BagView } from '../sites/shop/bag/bag-view'
import { bagText } from '../sites/shop/bag/copy'
import { currentSite } from '../shell/site'
import { siteLocale } from '../shell/messages'
import type { LocaleProps } from './props'

/**
 * The route directory is `cart`, the internal route the shop's surface map names
 * (`SURFACE_ROUTES.cart`); the public addresses are `/cart` (en) and `/keranjang` (id), which the
 * proxy rewrites here — the bag is never reached at `/shop/cart`.
 */
/** A private page: titled for the tab, never indexed, never given a sharing card. */
export async function generateMetadata({ params }: LocaleProps): Promise<Metadata> {
  const locale = siteLocale('shop', (await params).locale)
  return {
    ...(locale === null ? {} : { title: bagText(locale).shared('cart.title') }),
    robots: { index: false, follow: false },
  }
}

export default async function BagPage({ params }: LocaleProps) {
  const locale = siteLocale('shop', (await params).locale)
  if (locale === null) notFound()

  const [bag, site] = await Promise.all([readBag(), currentSite('shop')])
  void site
  return <BagView bag={bag} locale={locale} />
}
