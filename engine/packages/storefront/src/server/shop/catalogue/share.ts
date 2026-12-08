/**
 * A product's own sharing words and picture (`seo` in the CMS, the owner's request of 2026-12-08):
 * the title, description and picture a link to the product shares, each `null` when left empty —
 * the product page's metadata then takes the product's name, description and first photo.
 */
import { imageOf } from './images'
import type { ProductShareVM } from './view-models'

const words = (value: unknown): string | null =>
  typeof value === 'string' && value.trim() !== '' ? value.trim() : null

export function shareOf(seo: unknown): ProductShareVM {
  const own = typeof seo === 'object' && seo !== null ? (seo as Record<string, unknown>) : {}
  return {
    title: words(own.title),
    description: words(own.description),
    image: imageOf(own.image),
  }
}
