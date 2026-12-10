/**
 * The home's sections that fill themselves (the owner's request, 2026-12-10): the same-day promise,
 * the Wall Decor rail, the latest articles and the stores. Their content comes from the site's
 * settings, the catalogue, the articles and the stores, so a block holds nothing of its own but
 * its place on the page and its background colour (`./index` adds it to every block).
 *
 * A home without one of these blocks still draws the section, where it always stood
 * (`@engine/storefront` `sites/shop/sections/home-order`); adding the block moves it to the
 * block's place and lets its colour be set.
 */
import type { Block } from 'payload'

type Label = { en: string; id: string }

function section(slug: string, singular: Label, plural: Label): Block {
  return { slug, labels: { singular, plural }, fields: [] }
}

export const HOME_SECTION_BLOCKS: readonly Block[] = [
  section(
    'sameDayPromo',
    { en: 'Same-day promise (automatic)', id: 'Janji kirim hari ini (otomatis)' },
    { en: 'Same-day promises (automatic)', id: 'Janji kirim hari ini (otomatis)' },
  ),
  section(
    'wallDecorRail',
    { en: 'Wall Decor rail (automatic)', id: 'Deretan Wall Decor (otomatis)' },
    { en: 'Wall Decor rails (automatic)', id: 'Deretan Wall Decor (otomatis)' },
  ),
  section(
    'latestArticles',
    { en: 'Latest articles (automatic)', id: 'Artikel terbaru (otomatis)' },
    { en: 'Latest articles (automatic)', id: 'Artikel terbaru (otomatis)' },
  ),
  section(
    'homeStores',
    { en: 'Stores (automatic)', id: 'Toko (otomatis)' },
    { en: 'Stores (automatic)', id: 'Toko (otomatis)' },
  ),
]
