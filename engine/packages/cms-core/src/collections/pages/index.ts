/**
 * The `pages` collection factory — a site's information and editorial pages (CONTENT-MODEL.md §6).
 * What every CMS's pages have: a localised title, the SEO group, an address (`slug`), drafts, and
 * the rule that a page publishes only with an English title (`./publish-guard`). What a page is
 * made of is the CMS's (`contentFields`): the shop's blocks, the gallery's intro, hero, body and
 * curated works.
 *
 * Drafts enabled, so public reads see published only (`publishedOrStaff`, `PAGES_ACCESS`). Owner
 * and editor write; the public reads published. A CMS that has store staff passes its own access
 * that refuses them. The address is unique — per site, while the one CMS keeps both sites' pages
 * (`site`). A change to a published page expires the site's cache through the CMS's own hooks.
 */
import { IMAGES_ONLY } from '../media/kinds'
import type { Access, CollectionConfig, Field } from 'payload'

import { hiddenFromAllButCatalogueStaff } from '../../access/hidden'
import { DRAFTED_ACCESS } from '../../access/published'
import { hasRole } from '../../access/user-roles'
import type { Bilingual } from '../../i18n'
import { insertedAt, siteKeyed, withSiteColumn, type SharedCollectionOptions } from '../options'
import { pagePublishGuard } from './publish-guard'

export { englishTitle, pagePublishGuard } from './publish-guard'

/** Who writes pages: the owner and the editors. */
export const pagesPublishers: Access = ({ req }) => hasRole(req.user, 'owner', 'editor')

/** Read published (drafts for the owner and editors); write, the owner and editors. */
export const PAGES_ACCESS = {
  ...DRAFTED_ACCESS,
  create: pagesPublishers,
  update: pagesPublishers,
  delete: pagesPublishers,
} as const

export const PAGES_VERSIONS = {
  drafts: { validate: true },
} as const

export type PagesOptions = SharedCollectionOptions & {
  /** What a page is made of, after its title on the Content tab. */
  readonly contentFields: readonly Field[]
  /** The CMS's own sidebar fields, before the address (after `site`) — the gallery's `kind`. */
  readonly sidebarFields?: readonly Field[]
  /** In place of `PAGES_ACCESS` — the one CMS's refuses store staff. */
  readonly access?: CollectionConfig['access']
  /** The list's description in the admin. */
  readonly description: Bilingual
  /** The address field's note. */
  readonly slugDescription: Bilingual
  /** Cache expiry after a change and a delete (the CMS knows its cache tags). */
  readonly hooks?: Pick<NonNullable<CollectionConfig['hooks']>, 'afterChange' | 'afterDelete'>
  /** The share preview's component path in this CMS's import map (`admin/share-preview`). */
  readonly sharePreview?: string
}

const seo = (sharePreview: string | undefined): Field => ({
  name: 'seo',
  type: 'group',
  label: { en: 'SEO', id: 'SEO' },
  admin: {
    description: {
      en: 'Optional. Left empty, the page’s title and first words are used.',
      id: 'Opsional. Bila kosong, judul dan kalimat pertama halaman yang dipakai.',
    },
  },
  fields: [
    {
      name: 'focusKeyword',
      type: 'text',
      label: { en: 'Focus keyword', id: 'Kata kunci utama' },
      localized: true,
      maxLength: 60,
      admin: {
        description: {
          en: 'The words people search to find this, e.g. “Bali map print”. The preview below checks it appears in the title, the description and the address. Not shown on the site.',
          id: 'Kata yang dicari orang untuk menemukan ini, mis. “cetakan peta Bali”. Pratinjau di bawah memeriksa kata ini ada di judul, deskripsi dan alamat. Tidak tampil di situs.',
        },
      },
    },
    {
      name: 'title',
      type: 'text',
      localized: true,
      maxLength: 70,
      label: { en: 'Title', id: 'Judul' },
    },
    {
      name: 'description',
      type: 'textarea',
      localized: true,
      maxLength: 200,
      label: { en: 'Description', id: 'Deskripsi' },
    },
    {
      name: 'image',
      type: 'upload',
      relationTo: 'media',
      filterOptions: IMAGES_ONLY,
      label: { en: 'Social sharing picture', id: 'Gambar media sosial' },
      admin: {
        description: {
          en: 'Shown when the page is shared on WhatsApp, Facebook or X; best 1200 × 630. Left empty, the page’s first picture or the site’s own card is used.',
          id: 'Tampil saat halaman dibagikan di WhatsApp, Facebook atau X; ideal 1200 × 630. Bila kosong, gambar pertama halaman atau kartu situs yang dipakai.',
        },
      },
    },
    ...(sharePreview ? [sharePreviewField(sharePreview)] : []),
  ],
})

/** The card a link to the page makes, read live from the form (the owner's request, 2026-12-08). */
const sharePreviewField = (path: string): Field => ({
  name: 'sharePreview',
  type: 'ui',
  label: { en: 'Share preview', id: 'Pratinjau saat dibagikan' },
  admin: {
    disableListColumn: true,
    components: {
      Field: {
        path,
        clientProps: {
          title: 'seo.title',
          description: 'seo.description',
          image: 'seo.image',
          fallbackTitle: 'title',
          keyword: 'seo.focusKeyword',
          slug: 'slug',
        },
      },
    },
  },
})

/** Lower-case letters, digits and single hyphens, at most 96 characters. */
export const validatePageSlug = (value: unknown) => {
  if (!value) return true
  const slug = String(value)
  if (slug.length > 96) return 'Keep the address to 96 characters.'
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug))
    return 'Use lower-case letters, digits and single hyphens only.'
  return true
}

export function pagesCollection(options: PagesOptions): CollectionConfig & { slug: 'pages' } {
  const { site } = options
  return {
    slug: 'pages',
    labels: {
      singular: { en: 'Page', id: 'Halaman' },
      plural: { en: 'Pages', id: 'Halaman' },
    },
    admin: {
      group: options.group,
      hidden: hiddenFromAllButCatalogueStaff,
      useAsTitle: 'title',
      defaultColumns: withSiteColumn(['title', 'slug', '_status', 'updatedAt'], 1, site),
      description: options.description,
    },
    access: options.access ?? PAGES_ACCESS,
    versions: PAGES_VERSIONS,
    hooks: {
      beforeChange: [pagePublishGuard],
      ...(options.hooks?.afterChange ? { afterChange: options.hooks.afterChange } : {}),
      ...(options.hooks?.afterDelete ? { afterDelete: options.hooks.afterDelete } : {}),
    },
    indexes: [{ fields: siteKeyed(site, ['slug']), unique: true }],
    fields: [
      {
        type: 'tabs',
        tabs: [
          {
            label: { en: 'Content', id: 'Konten' },
            fields: [
              {
                name: 'title',
                type: 'text',
                required: true,
                localized: true,
                maxLength: 200,
                label: { en: 'Title', id: 'Judul' },
              },
              ...options.contentFields,
            ],
          },
          {
            label: { en: 'Search engines', id: 'Mesin pencari' },
            fields: [seo(options.sharePreview)],
          },
        ],
      },
      ...insertedAt(options.sidebarFields ?? [], 0, site),
      {
        name: 'slug',
        type: 'text',
        required: true,
        maxLength: 96,
        admin: { position: 'sidebar', description: options.slugDescription },
        validate: validatePageSlug,
      },
    ],
  }
}
