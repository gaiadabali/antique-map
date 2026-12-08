/**
 * A product's search-engine and sharing words (the plan's §3.2): its own title, description and
 * sharing picture, each optional — left empty, the product's name, description and first photo are
 * used. Under them, the share preview (`@engine/cms-core/admin/share-preview`) shows the card a
 * link to the product makes on WhatsApp, Facebook or X, as the fields stand (the owner's request,
 * 2026-12-08).
 */
import { IMAGES_ONLY } from '@engine/cms-core/collections/media/kinds'
import type { Field } from 'payload'

import { adminComponent } from './admin'

export const productSeo: Field = {
  name: 'seo',
  type: 'group',
  label: { en: 'Search engines', id: 'Mesin pencari' },
  admin: {
    description: {
      en: 'Optional. Left empty, the product’s name, description and first photo are used.',
      id: 'Opsional. Bila kosong, nama, deskripsi dan foto pertama produk yang dipakai.',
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
      label: { en: 'Title', id: 'Judul' },
      localized: true,
      maxLength: 70,
    },
    {
      name: 'description',
      type: 'textarea',
      label: { en: 'Description', id: 'Deskripsi' },
      localized: true,
      maxLength: 160,
    },
    {
      name: 'image',
      type: 'upload',
      relationTo: 'media',
      filterOptions: IMAGES_ONLY,
      label: { en: 'Social sharing picture', id: 'Gambar media sosial' },
      admin: {
        description: {
          en: 'Shown when the product is shared on WhatsApp, Facebook or X; best 1200 × 630. Left empty, the first photo is used.',
          id: 'Tampil saat produk dibagikan di WhatsApp, Facebook atau X; ideal 1200 × 630. Bila kosong, foto pertama yang dipakai.',
        },
      },
    },
    {
      name: 'sharePreview',
      type: 'ui',
      label: { en: 'Share preview', id: 'Pratinjau saat dibagikan' },
      admin: {
        disableListColumn: true,
        components: {
          Field: {
            path: adminComponent('SharePreview'),
            clientProps: {
              title: 'seo.title',
              description: 'seo.description',
              image: 'seo.image',
              fallbackTitle: 'name',
              fallbackDescription: 'description',
              fallbackImage: 'images.0.image',
              keyword: 'seo.focusKeyword',
              slug: 'slug',
            },
          },
        },
      },
    },
  ],
}
