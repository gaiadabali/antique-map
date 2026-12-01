/**
 * The gallery's reads for its public originals API, cached (TASKS.md 23.5.a; ARCHITECTURE.md
 * §Rendering): each answer is a `'use cache'` entry for hours under the gallery catalogue's tag and
 * the work's own, so a publish or an unpublish expires it as it expires the gallery's own pages.
 * Only ever called from a request (`@engine/site/originals/route` reads the request first), so the
 * build never touches the database. The gallery's own hosts answer, every other is a 404: the gallery
 * app's `SITE_HOSTS` (`appHostOf`) when the process has them, else today's two-site list (`siteFromHost`).
 */
import 'server-only'

import { cacheLife } from 'next/cache'

import { cacheTags, catalogueTag, workTag } from '@engine/cache'
import { cms } from '@engine/cms/instance'
import { appHostOf, siteFromHost } from '@engine/config/sites'
import type { FeaturedOriginal, OriginalsLocale, OriginalWork } from '@engine/site/originals'
import type { OriginalsReads } from '@engine/site/originals/route'

import { galleryOrigin } from '../../../shell/site'
import { loadOriginals } from './load-originals'
import { featuredOf, findOriginal } from './find'

async function byStockNumber(
  stockNumber: string,
  locale: OriginalsLocale,
): Promise<OriginalWork | null> {
  'use cache'
  cacheLife('hours')
  const origin = galleryOrigin()
  if (origin === null) return null
  const found = await findOriginal(await cms(), stockNumber, locale, origin)
  cacheTags([catalogueTag('gallery'), ...(found?.workUid ? [workTag(found.workUid)] : [])])
  return found?.work ?? null
}

async function featured(locale: OriginalsLocale): Promise<readonly FeaturedOriginal[]> {
  const origin = galleryOrigin()
  if (origin === null) return []
  // `loadOriginals` is the shop home's own choice of two pictured works, cached for hours.
  return featuredOf(await loadOriginals(locale), locale, origin)
}

export const galleryOriginals: OriginalsReads = {
  servesHost: (host) =>
    process.env.SITE_HOSTS?.trim()
      ? appHostOf('gallery', host) !== null
      : siteFromHost(host)?.site === 'gallery',
  byStockNumber,
  featured,
}
