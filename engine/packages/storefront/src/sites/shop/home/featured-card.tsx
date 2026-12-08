/**
 * One product as a rail shows it (the home's "Begin with these", a product page's recommendations):
 * the shop's framed card leading to the product, its name, and its price from. One place, so the
 * rails draw the same card.
 */
import { createHref, SITES } from '@engine/config/sites'
import { Price } from '@engine/ui/price'
import { printAspectOf, printRatioOf } from '@engine/ui/print-tile'
import { ResponsiveImage } from '@engine/ui/responsive-image'

import type { FeaturedProduct } from '../../../server/shop/home/load-featured-products'
import { productText } from '../product/copy'
import { imageAlt, syntheticLabelText } from '../product/synthetic'
import { ShopCard } from '../ui/shop-card'

export function FeaturedCard({
  product,
  locale,
  pricePrefix,
}: {
  readonly product: FeaturedProduct
  readonly locale: 'en' | 'id'
  /** "From", before the price. */
  readonly pricePrefix: string
}) {
  const words = productText(locale)
  const ratio = printRatioOf(product.image)
  return (
    <ShopCard
      href={createHref(SITES.shop)('product', { slug: product.slug }, locale)}
      ratio={ratio}
      title={product.name}
      badge={product.image ? syntheticLabelText(words, product.image) : null}
      aside={
        <>
          {pricePrefix} <Price amount={product.price} />
        </>
      }
      picture={
        product.image ? (
          <ResponsiveImage
            variant="fill"
            aspectRatio={printAspectOf(ratio)}
            src={product.image.url}
            srcSet={product.image.srcSet}
            alt={imageAlt(words, product.image)}
            sizes="(max-width: 56.25rem) 45vw, 24vw"
            unoptimized
          />
        ) : null
      }
    />
  )
}
