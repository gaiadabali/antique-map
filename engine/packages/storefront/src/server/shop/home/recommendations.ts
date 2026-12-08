/**
 * A product page's recommendations (the owner's feedback of 2026-12-08: the band that held "About
 * this product" becomes recommendations): the newest of the product's own category, then the
 * shop's newest to fill the rail, never the product itself and never twice. Built from the home
 * rail's own reads (`./load-featured-products`: public, published-only, projected, cached and
 * tagged), so a product published or changed reaches it as it reaches the home.
 *
 * Build safety: only called inside the product page's render, under a root layout that awaits
 * `connection()` first, so `cms()` never runs at `next build`.
 */
import 'server-only'

import { cacheTags, catalogueTag } from '@engine/cache'
import type { SiteLocale } from '@engine/config/sites'
import { cms } from '@engine/cms/instance'
import { cacheLife } from 'next/cache'

import { getCategoryId } from '../catalogue/queries'
import { loadFeaturedProducts, type FeaturedProduct } from './load-featured-products'

/** The most a product page recommends. */
export const RECOMMENDATIONS = 6

/** The picks, pure (for the tests): the category's first, then the newest, without `slug`. */
export function pickRecommendations(
  slug: string,
  sameCategory: readonly FeaturedProduct[],
  newest: readonly FeaturedProduct[],
): readonly FeaturedProduct[] {
  const seen = new Set([slug])
  const picks: FeaturedProduct[] = []
  for (const product of [...sameCategory, ...newest]) {
    if (seen.has(product.slug)) continue
    seen.add(product.slug)
    picks.push(product)
    if (picks.length === RECOMMENDATIONS) break
  }
  return picks
}

export async function loadRecommendations(
  locale: SiteLocale,
  slug: string,
  categorySlug: string | null,
): Promise<readonly FeaturedProduct[]> {
  'use cache'
  cacheLife('hours')
  cacheTags([catalogueTag('shop')])
  const categoryId = categorySlug === null ? null : await getCategoryId(await cms(), categorySlug)
  const [sameCategory, newest] = await Promise.all([
    categoryId === null ? [] : loadFeaturedProducts(locale, { source: 'category', categoryId }),
    loadFeaturedProducts(locale),
  ])
  return pickRecommendations(slug, sameCategory, newest)
}
