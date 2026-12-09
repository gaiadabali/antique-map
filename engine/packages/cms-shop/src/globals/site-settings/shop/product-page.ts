/**
 * The product page's fixed words (the plan's §3.4; TASKS.md 27.1.b, 27.5.c): the delivery line and
 * the help for the finishes — until now in the shop's lexicon (`product.delivery`,
 * `product.finishHelpLabel`, `product.finishHelp`), whose words are the defaults here. A field read
 * empty (a database from before these fields) means the lexicon's words.
 *
 * `{freeOver}` in the delivery line stands for the free-delivery amount of the delivery settings,
 * so the figure is set once. The delivery line has no default (the owner's feedback of 2026-12-08):
 * the page shows none until the owner writes one.
 */
import type { Field } from 'payload'

type Bilingual = { en: string; id: string }

export const PRODUCT_PAGE_COPY = {
  finishHelpLabel: {
    en: 'What do mounted and framed mean?',
    id: 'Apa arti mounted dan framed?',
  },
  finishHelp: {
    en: 'Mounted: the print on a thick white mount board, ready to frame. Framed: the same, in a frame, ready to hang.',
    id: 'Mounted: cetakan di atas papan mount putih tebal, siap dibingkai. Framed: sama, sudah dalam bingkai, siap digantung.',
  },
} as const satisfies Record<string, Bilingual>

const inLocale =
  (copy: Bilingual) =>
  ({ locale }: { locale?: unknown }) =>
    locale === 'id' ? copy.id : copy.en

/** A line, or a paragraph past 100 characters, translated, defaulting to today's words. */
const words = (
  name: keyof typeof PRODUCT_PAGE_COPY | 'deliveryLine',
  label: Bilingual,
  maxLength: number,
  note?: Bilingual,
): Field =>
  ({
    name,
    type: maxLength > 100 ? 'textarea' : 'text',
    localized: true,
    maxLength,
    label,
    ...(name === 'deliveryLine' ? {} : { defaultValue: inLocale(PRODUCT_PAGE_COPY[name]) }),
    ...(note ? { admin: { description: note } } : {}),
  }) as Field

export const productPageFields: Field[] = [
  {
    name: 'productPage',
    type: 'group',
    label: { en: 'Product page', id: 'Halaman produk' },
    admin: {
      description: {
        en: 'The words every product page shows beside the product’s own.',
        id: 'Teks yang tampil di setiap halaman produk, di samping teks produknya sendiri.',
      },
    },
    fields: [
      words('deliveryLine', { en: 'Delivery line', id: 'Baris pengiriman' }, 300, {
        en: 'Under the button. Empty by default: the page shows no line. {freeOver} becomes the free-delivery amount set under Checkout and delivery — the delivery banner above already names it.',
        id: 'Di bawah tombol. Kosong secara bawaan: halaman tidak menampilkan baris ini. {freeOver} menjadi batas gratis ongkir yang diatur di Checkout dan pengiriman — banner pengiriman di atas sudah menyebutnya.',
      }),
      words(
        'finishHelpLabel',
        { en: 'Finishes: the question', id: 'Finishing: pertanyaannya' },
        80,
        {
          en: 'Shown beside the options when a product comes mounted or framed.',
          id: 'Tampil di samping pilihan saat produk tersedia mounted atau framed.',
        },
      ),
      words('finishHelp', { en: 'Finishes: the answer', id: 'Finishing: jawabannya' }, 400),
    ],
  },
]
