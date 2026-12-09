/**
 * A listing card (the redesign of 2026-10-20): the shop's `ShopCard` — the print framed on its
 * well, the name and the price ("From Rp …" when variants are priced apart) on the first row, and a
 * badge on the well for Sold out or a synthetic image's label (no "Reproduction" line: every print
 * in the shop is one, the GM's review of 2026-11-24).
 * Everything it says comes from the loader view model and the lexicon; a storefront link is a plain
 * <a>, because prefetching a listing page costs a database read (ARCHITECTURE.md §6).
 */
import type { SiteLocale } from '@engine/config/sites'

import type { SearchHitVM } from '../../../server/shop/catalogue/search-hits'
import type { ProductCardVM } from '../../../server/shop/catalogue/view-models'
import { Price } from '@engine/ui/price'
import { printAspectOf, printRatioOf } from '@engine/ui/print-tile'
import { ResponsiveImage } from '@engine/ui/responsive-image'
import { formatRupiah } from '@engine/ui/format-rupiah'
import { productText } from '../product/copy'
import { imageAlt, syntheticLabelText } from '../product/synthetic'
import { Excerpt, Highlight } from '../ui/highlight'
import { ShopCard } from '../ui/shop-card'
import { browseText } from './copy'

export function ProductCard({
  product,
  locale,
  href,
  lead = false,
  query,
  hit,
}: {
  readonly product: ProductCardVM
  readonly locale: SiteLocale
  readonly href: string
  /** A card of the first row, above the fold: its image is fetched eagerly, at high priority. */
  readonly lead?: boolean
  /** A search's words: marked in the name, or in the excerpt or SKU the search found them in. */
  readonly query?: string
  readonly hit?: SearchHitVM
}): React.ReactElement {
  const text = browseText(locale)
  const words = productText(locale)
  const from = product.fromPrice !== null && product.fromPrice !== product.price
  const ratio = printRatioOf(product.image)
  const synthetic = product.image ? syntheticLabelText(words, product.image) : null
  // A search result says where its words were: in the name (marked), else an excerpt or the SKU.
  const found =
    query && hit?.excerpt ? (
      <Excerpt text={hit.excerpt} query={query} />
    ) : query && hit?.sku ? (
      <span>
        {text('search.sku')} <Highlight text={hit.sku} query={query} />
      </span>
    ) : null
  return (
    <ShopCard
      href={href}
      ratio={ratio}
      title={product.name}
      heading={query ? <Highlight text={product.name} query={query} /> : undefined}
      badge={!product.available ? text('listing.soldOut') : synthetic}
      aside={
        from ? (
          text.shared('price.from', { price: formatRupiah(product.fromPrice) })
        ) : product.price !== null ? (
          <Price amount={product.price} />
        ) : undefined
      }
      meta={
        found ?? (synthetic !== null && !product.available ? <span>{synthetic}</span> : undefined)
      }
      picture={
        product.image ? (
          <ResponsiveImage
            variant="fill"
            aspectRatio={printAspectOf(ratio)}
            src={product.image.url}
            srcSet={product.image.srcSet}
            alt={imageAlt(words, product.image)}
            sizes="(max-width: 56.25rem) 47vw, 24vw"
            priority={lead}
            unoptimized
          />
        ) : null
      }
    />
  )
}
