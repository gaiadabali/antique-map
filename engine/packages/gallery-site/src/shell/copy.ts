/**
 * The gallery's copy: its lexicon's values per locale (`../sites/gallery/lexicon/<locale>.json`,
 * CONVENTIONS.md §6), keyed as today's app keys every site's (`SITE_COPY.gallery`), so the gallery's
 * code reads its words the same way in either app. Imported, so they are bundled into the server
 * build and never read from disk at request time.
 */
import type { SiteLocale } from '@engine/config/sites'
import type { CopyValues } from '@engine/i18n'

import galleryEn from '../sites/gallery/lexicon/en.json'
import galleryId from '../sites/gallery/lexicon/id.json'

export const SITE_COPY = {
  gallery: { en: galleryEn, id: galleryId },
} as const satisfies { gallery: Record<SiteLocale, CopyValues> }
