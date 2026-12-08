/**
 * More prints, under the product page (the UI/UX revision of 2026-12-07, in the place "About this
 * product" had): the other published products of the same collection as a rail of the shop's
 * cards — "More Mounted Art Prints" — with "See all Mounted Art Prints" under it; a product with no
 * collection shows the shop's first prints, "More prints". The read is the listing's, published-only
 * and projected (`server/shop/catalogue`), streamed inside `<Suspense>` so the build never touches a
 * database; with nothing else to show, or a failed read, the rail is left out. On a phone it shows one
 * card at a time, with arrows beside it; on every screen nodes under it (`paged`, the UI/UX revisions
 * of 2026-12-08).
 */
import { Suspense } from 'react'

import { createHref, SITES, type SiteLocale } from '@engine/config/sites'

import { categoryId, listing } from '../../../server/shop/catalogue'
import type { ProductVM } from '../../../server/shop/catalogue/view-models'
import { ProductCard } from '../browse/product-card'
import { homeText } from '../home/home-messages'
import { CapsLink } from '../ui/caps-link'
import { Rail } from '../ui/rail'
import { RailSkeleton } from '../ui/rail-skeleton'
import { productText } from './copy'

/** How many cards the rail shows: two views of four on a desktop. */
const RAIL_SIZE = 8

type Props = {
  readonly product: ProductVM
  readonly locale: SiteLocale
  /** The collection's page, reached from the link under the rail; `null` draws no link. */
  readonly categoryHref: string | null
}

export function SuggestedProducts(props: Props) {
  return (
    <Suspense fallback={<RailSkeleton title={titleOf(props)} paged />}>
      <SuggestedRail {...props} />
    </Suspense>
  )
}

function titleOf({ product, locale }: Props): string {
  const text = productText(locale)
  return product.category
    ? text('product.more', { category: product.category.label })
    : text('product.moreAny')
}

async function SuggestedRail(props: Props) {
  const { product, locale, categoryHref } = props
  let items
  try {
    const id = product.category ? await categoryId(product.category.slug) : null
    // One more than the rail holds, so the product itself can be left out.
    const list = await listing({
      ...(id === null ? {} : { categoryId: id }),
      pageSize: RAIL_SIZE + 1,
    })
    items = list.items.filter((item) => item.id !== product.id).slice(0, RAIL_SIZE)
  } catch {
    return null
  }
  if (items.length === 0) return null
  const text = productText(locale)
  const t = homeText(locale)
  const href = createHref(SITES.shop)
  return (
    <Rail
      id="product-more"
      paged
      title={titleOf(props)}
      previousLabel={t('home.shop.railPrevious')}
      nextLabel={t('home.shop.railNext')}
      more={
        product.category && categoryHref ? (
          <CapsLink href={categoryHref}>
            {text('product.moreAll', { category: product.category.label })}
          </CapsLink>
        ) : undefined
      }
    >
      {items.map((item) => (
        <ProductCard
          key={item.id}
          product={item}
          locale={locale}
          href={href('product', { slug: item.slug }, locale)}
        />
      ))}
    </Rail>
  )
}
