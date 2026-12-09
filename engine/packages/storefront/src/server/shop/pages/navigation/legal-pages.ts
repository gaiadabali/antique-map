/**
 * The footer's Privacy Policy and Terms & Conditions while the owner lists no legal links of their
 * own in `shop-footer` (the UI/UX revision of 2026-12-07): the shop's own pages at `/privacy` and
 * `/terms`, each only while it is published — a page not made yet draws no link, never a dead one.
 *
 * Read the public way: `overrideAccess: false`, published only, the slug alone. Cached like the
 * navigation (`'use cache'`, tagged `pages:shop`, so a publish or unpublish expires it;
 * `cacheLife('hours')` as the backstop); a failed read draws no link, held for seconds only.
 * Called only inside a request (the shell's footer), so the build never reads it.
 */
import 'server-only'

import { cacheLife } from 'next/cache'

import { cacheTags, pagesTag } from '@engine/cache'
import { cms } from '@engine/cms/instance'
import { createHref, SITES, type SiteLocale } from '@engine/config/sites'
import { shopOnly } from '@engine/cms-shop/site'

/** The built-in legal pages, in the order the footer shows them. */
export const LEGAL_PAGES = ['privacy', 'terms'] as const

export type LegalPage = (typeof LEGAL_PAGES)[number]

/** The legal pages that are published, with their address in `locale`. */
export async function loadLegalPages(
  locale: SiteLocale,
): Promise<readonly { readonly page: LegalPage; readonly href: string }[]> {
  'use cache'
  cacheLife('hours')
  cacheTags([pagesTag('shop')])
  try {
    const payload = await cms()
    const found = await payload.find({
      collection: 'pages',
      overrideAccess: false,
      where: {
        and: [
          { _status: { equals: 'published' } },
          ...[shopOnly(payload, 'pages') ?? []].flat(),
          { slug: { in: [...LEGAL_PAGES] } },
        ],
      },
      select: { slug: true },
      depth: 0,
      limit: LEGAL_PAGES.length,
      pagination: false,
      locale,
    })
    const published = new Set(found.docs.map((doc) => (doc as { slug?: unknown }).slug))
    const href = createHref(SITES.shop) as (
      surface: string,
      params: object,
      at: SiteLocale,
    ) => string
    return LEGAL_PAGES.filter((page) => published.has(page)).map((page) => ({
      page,
      href: href('page', { slug: page }, locale),
    }))
  } catch {
    cacheLife('seconds')
    return []
  }
}
