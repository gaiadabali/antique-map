/**
 * The shop's header menu in its CMS (`shop-header`): the links the site draws today when it is
 * empty (`@engine/storefront` `shell/primary-nav`), written as the owner's own — each a part of
 * the shop picked by name, in both languages, with the lexicon's words — so every link of the
 * header is in the admin to change, reorder or remove. The footer's centre draws the same menu
 * while the footer has no columns of its own, so it follows; a column the owner adds replaces it
 * with titled columns. The site keeps its own links as the fallback for a menu emptied again.
 *
 * Written only while the menu is empty: an owner's menu is never overwritten, so a second run
 * writes nothing.
 */
import type { ShopSection } from '../../globals/shop-links'
import { writeOf, type Step } from './shared'

type Bilingual = { readonly en: string; readonly id: string }

/** The header's links as the site draws them without a menu, in its order and words. */
export const SHOP_MENU: readonly { readonly section: ShopSection; readonly label: Bilingual }[] = [
  { section: 'browse', label: { en: 'Shop', id: 'Belanja' } },
  { section: 'collection', label: { en: 'Collections', id: 'Koleksi cetak' } },
  { section: 'stores', label: { en: 'Stores', id: 'Toko' } },
  { section: 'articles', label: { en: 'Articles', id: 'Artikel' } },
  { section: 'partnership', label: { en: 'Collaboration', id: 'Kolaborasi' } },
]

type Row = Record<string, unknown> & { id?: string }

const rows = (value: unknown): Row[] => (Array.isArray(value) ? (value as Row[]) : [])

/** The menu's links in `locale`; `ids` keep the rows the English write made. */
const menuRows = (locale: 'en' | 'id', ids: readonly (string | undefined)[] = []): Row[] =>
  SHOP_MENU.map((link, i) => ({
    ...(ids[i] ? { id: ids[i] } : {}),
    label: link.label[locale],
    target: 'section',
    section: link.section,
  }))

export type ChromeReport = { readonly header: boolean }

export async function seedShopChrome(step: Step): Promise<ChromeReport> {
  const { payload } = step
  const header = (await payload.findGlobal({
    slug: 'shop-header',
    ...writeOf(step),
    depth: 0,
  })) as Row
  let headerWritten = false
  if (rows(header.mainMenu).length === 0) {
    const saved = (await payload.updateGlobal({
      slug: 'shop-header',
      ...writeOf(step),
      data: { mainMenu: menuRows('en') } as never,
    })) as Row
    const ids = rows(saved.mainMenu).map((row) => row.id)
    await payload.updateGlobal({
      slug: 'shop-header',
      ...writeOf(step, 'id'),
      data: { mainMenu: menuRows('id', ids) } as never,
    })
    headerWritten = true
  }

  return { header: headerWritten }
}
