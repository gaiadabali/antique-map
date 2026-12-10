/**
 * A listing page — the Shop page, the collections, the articles — drawn from its CMS page (the
 * owner's request, 2026-12-10): the editor's blocks around the listing, each with its colour, the
 * listing itself (`children`, drawn by the route) at its block's place. Without a published page
 * the listing is drawn alone, as before; a page that has lost the listing's block draws it first.
 */
import type { ReactNode } from 'react'

import type { SiteLocale } from '@engine/config/sites'

import type { ListingType, ShopBlockVM } from '../../../server/shop/pages/blocks'
import { readShopPage } from './page-blocks'
import styles from './listing-page.module.css'
import { ShopBlocks } from './shop-blocks'

type Props = {
  /** The CMS page's address: `shop`, `collections`, `articles`. */
  readonly slug: string
  readonly type: ListingType
  readonly locale: SiteLocale
  readonly children: ReactNode
}

/** The page's blocks, with the listing's own first when the editor removed it. */
export function withListing(blocks: readonly ShopBlockVM[], type: ListingType) {
  return blocks.some((block) => block.type === type)
    ? blocks
    : [{ type, id: type } as ShopBlockVM, ...blocks]
}

export async function ListingPage({ slug, type, locale, children }: Props) {
  let page = null
  try {
    page = (await readShopPage(slug, locale)).page
  } catch {
    page = null
  }
  if (page === null) return <>{children}</>
  return (
    <ShopBlocks
      blocks={withListing(page.blocks, type)}
      locale={locale}
      frame="page"
      slots={{ [type]: <div className={styles.listing}>{children}</div> }}
    />
  )
}
