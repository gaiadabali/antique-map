/**
 * `pages` — information and editorial pages for both sites (CONTENT-MODEL.md §6).
 *
 * A **shop** page is built from blocks (`./blocks`): the home (address `home`), the partnership
 * page (`partnership`), the stores page (`stores`) and any other page at `/{address}`. The site
 * draws only what is published here (TASKS.md 27.5.b): an unpublished home is the bare shell, any
 * other unpublished page a 404. A shop page previews beside its editor (`../../admin/preview`). A
 * **gallery** page keeps its intro, hero picture, plain-text body and curated works, and its kind
 * (`@engine/cms-gallery/collections/pages`), shown only on a gallery page.
 *
 * The rest — the title, SEO, the address, drafts and the publish rule — is the shared factory's
 * (`@engine/cms-core/collections/pages`). Drafts enabled, so public reads see published only
 * (`publishedOrStaff`). Owner and editor write; the public reads published; store staff read none.
 * Unique `(site, slug)`. A change to a published page expires its site's `pages:<site>` cache tag
 * (`../../hooks/pages-invalidate`).
 */
import { pagesCollection } from '@engine/cms-core/collections/pages'

import { ADMIN_GROUPS } from '@engine/cms-core/admin/groups'
import { galleryPageFields, galleryPageKind } from '@engine/cms-gallery/collections/pages'
import { withShopPagePreview } from '@engine/cms-shop/admin/preview'
import { recordSiteField } from '../../fields/site'
import { invalidatePagesOnChange, invalidatePagesOnDelete } from '../../hooks/pages-invalidate'
import { PAGES_ACCESS, shopPageLayout } from '@engine/cms-shop/collections/pages'

export { PAGES_VERSIONS } from '@engine/cms-core/collections/pages'
export { PAGES_ACCESS }

const isShop = (data: unknown) => (data as { site?: unknown } | undefined)?.site === 'shop'
const isGallery = (data: unknown) => !isShop(data)

const layout = shopPageLayout(isShop)

// A shop page previews beside its editor at 390 and 1280 (`../../admin/preview`; TASKS.md 27.5.a).
export const Pages = withShopPagePreview(
  pagesCollection({
    group: ADMIN_GROUPS.content,
    // Hidden (the owner's request, 2026-12-08): the admin is the shop's, so a new page is a shop page;
    // a gallery page keeps its stored site.
    site: {
      ...recordSiteField(),
      defaultValue: 'shop',
      admin: { position: 'sidebar', hidden: true },
    },
    description: {
      en: 'Pages of either site. A shop page is built from sections: its home is the page with the address “home”, the partnership page “partnership”, the stores page “stores”.',
      id: 'Halaman kedua situs. Halaman toko disusun dari bagian-bagian: berandanya adalah halaman dengan alamat “home”, halaman kemitraan “partnership”, halaman toko “stores”.',
    },
    slugDescription: {
      en: 'The page address, such as "about-us" or "delivery". A shop’s home is "home".',
      id: 'Alamat halaman, mis. "about-us" atau "delivery". Beranda toko adalah "home".',
    },
    access: PAGES_ACCESS,
    hooks: {
      afterChange: [invalidatePagesOnChange],
      afterDelete: [invalidatePagesOnDelete],
    },
    contentFields: [layout, ...galleryPageFields(isGallery)],
    sidebarFields: [galleryPageKind(isGallery)],
    sharePreview: '@engine/cms/admin/views#SharePreview',
  }),
) satisfies { slug: 'pages' }
