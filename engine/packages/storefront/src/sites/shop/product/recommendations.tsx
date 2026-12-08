/**
 * A product page's recommendations (the owner's feedback of 2026-12-08: the band that held "About
 * this product" becomes recommendations): the shop's rail of framed cards — the product's own
 * category first, then the newest (`server/shop/home/recommendations`) — under the picture and the
 * buy block. Streamed inside `<Suspense>`, so the build never touches a database; with nothing to
 * show, or a failed read, the band is left out.
 */
import { Suspense } from 'react'

import type { SiteLocale } from '@engine/config/sites'

import { loadRecommendations } from '../../../server/shop/home/recommendations'
import type { FeaturedProduct } from '../../../server/shop/home/load-featured-products'
import { FeaturedCard } from '../home/featured-card'
import { homeText } from '../home/home-messages'
import { Rail } from '../ui/rail'
import { RailSkeleton } from '../ui/rail-skeleton'
import { productText } from './copy'
import styles from './product.module.css'

type Props = {
  readonly locale: SiteLocale
  readonly slug: string
  readonly categorySlug: string | null
}

export function Recommendations(props: Props) {
  const title = productText(props.locale)('product.recommendTitle')
  return (
    <Suspense
      fallback={
        <div className={styles.recommend}>
          <RailSkeleton title={title} flush />
        </div>
      }
    >
      <RecommendationsRail {...props} title={title} />
    </Suspense>
  )
}

async function RecommendationsRail({
  locale,
  slug,
  categorySlug,
  title,
}: Props & { title: string }) {
  let products: readonly FeaturedProduct[] = []
  try {
    products = await loadRecommendations(locale, slug, categorySlug)
  } catch {
    products = []
  }
  if (products.length === 0) return null
  const lang = locale === 'id' ? 'id' : 'en'
  const t = homeText(locale)
  return (
    <div className={styles.recommend}>
      <Rail
        id="product-recommendations"
        title={title}
        previousLabel={t('home.shop.railPrevious')}
        nextLabel={t('home.shop.railNext')}
        flush
      >
        {products.map((product) => (
          <FeaturedCard
            key={product.slug}
            product={product}
            locale={lang}
            pricePrefix={t('home.shop.pricePrefix')}
          />
        ))}
      </Rail>
    </div>
  )
}
