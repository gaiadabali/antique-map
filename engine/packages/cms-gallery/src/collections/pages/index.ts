/**
 * The gallery's `pages` (CONTENT-MODEL.md §6; PLAN-V2 §4.1), from the shared factory
 * (`@engine/cms-core/collections/pages`): each page its intro, hero picture, plain-text body and
 * curated works, and its kind (`./fields`). No `site`: every page here is the gallery's, and a
 * change to a published page expires the gallery's pages tag. Owner and editor write; the public
 * reads published (`PAGES_ACCESS`).
 *
 * Today's one CMS builds its gallery pages from the same fields, shown only on a page whose site is
 * the gallery (`@engine/cms`'s `collections/pages`).
 */
import { ADMIN_GROUPS } from '@engine/cms-core/admin/groups'
import { pagesCollection } from '@engine/cms-core/collections/pages'
import { pagesInvalidation } from '@engine/cms-core/hooks'

import { galleryPageFields, galleryPageKind } from './fields'

export { galleryPageFields, galleryPageKind } from './fields'
export { PAGE_KIND_LABELS, PAGE_KINDS, type PageKind } from './kinds'

const invalidation = pagesInvalidation('gallery')

export const Pages = pagesCollection({
  group: ADMIN_GROUPS.content,
  description: {
    en: 'The gallery’s pages: information pages, stories and curated collections.',
    id: 'Halaman galeri: halaman informasi, cerita, dan koleksi pilihan.',
  },
  slugDescription: {
    en: 'The page address, such as "about-us" or "selling-to-us".',
    id: 'Alamat halaman, mis. "about-us" atau "selling-to-us".',
  },
  hooks: { afterChange: [invalidation.afterChange], afterDelete: [invalidation.afterDelete] },
  contentFields: galleryPageFields(),
  sidebarFields: [galleryPageKind()],
}) satisfies { slug: 'pages' }
