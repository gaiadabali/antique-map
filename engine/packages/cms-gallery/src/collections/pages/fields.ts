/**
 * A gallery page's own fields (CONTENT-MODEL.md §6): its intro, hero picture, plain-text body and
 * curated works, and its kind — a page, a story or a collection (`./kinds`). The gallery's own CMS
 * shows them on every page (`./index`); today's one CMS shows them only on a gallery page, so it
 * passes the `condition` that says so (`@engine/cms`'s `collections/pages`).
 */
import { IMAGES_ONLY } from '@engine/cms-core/collections/media/kinds'
import type { Condition, Field } from 'payload'

import { PAGE_KIND_LABELS, PAGE_KINDS } from './kinds'

const when = (condition?: Condition) => (condition ? { condition } : {})

/** The intro, hero, body and works, after the title on the Content tab. */
export function galleryPageFields(condition?: Condition): Field[] {
  return [
    {
      name: 'intro',
      type: 'textarea',
      localized: true,
      maxLength: 800,
      label: { en: 'Intro', id: 'Pengantar' },
      admin: { ...when(condition) },
    },
    {
      name: 'hero',
      type: 'upload',
      relationTo: 'media',
      filterOptions: IMAGES_ONLY,
      label: { en: 'Hero image', id: 'Gambar utama' },
      admin: { ...when(condition) },
    },
    {
      name: 'body',
      type: 'textarea',
      localized: true,
      maxLength: 12_000,
      label: { en: 'Body', id: 'Isi' },
      admin: {
        ...when(condition),
        description: {
          en: 'Plain text for now. Rich-text blocks come with task 9.3.',
          id: 'Teks polos untuk saat ini. Blok teks kaya datang bersama tugas 9.3.',
        },
      },
    },
    {
      name: 'works',
      type: 'relationship',
      relationTo: 'works',
      hasMany: true,
      label: { en: 'Works', id: 'Karya' },
      admin: {
        ...when(condition),
        description: { en: 'For a curated collection page.', id: 'Untuk halaman koleksi pilihan.' },
      },
    },
  ]
}

/** The page's kind, in the sidebar. */
export function galleryPageKind(condition?: Condition): Field {
  return {
    name: 'kind',
    type: 'select',
    required: true,
    defaultValue: 'page',
    options: PAGE_KINDS.map((value) => ({ value, label: PAGE_KIND_LABELS[value] })),
    admin: { position: 'sidebar', ...when(condition) },
  }
}
