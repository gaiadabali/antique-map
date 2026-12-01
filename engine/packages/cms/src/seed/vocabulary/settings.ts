import { GALLERY_SETTINGS_DEFAULTS } from '@engine/cms-gallery/seed'
import { SHOP_SETTINGS_DEFAULTS, SHOP_SETTINGS_DEFAULTS_ID } from '@engine/cms-shop/seed'

/**
 * The settings a fresh environment starts on: the schema's own defaults, written once (`./seed`).
 * Each group is its own seed's (`@engine/cms-gallery/seed`, `@engine/cms-shop/seed`, which each
 * write theirs alone into their own database); today's one database holds both.
 */
export const SETTINGS_DEFAULTS = {
  gallery: GALLERY_SETTINGS_DEFAULTS,
  shop: SHOP_SETTINGS_DEFAULTS,
} as const

/** The same settings' Indonesian words, written once beside them in the `id` locale. */
export const SETTINGS_DEFAULTS_ID = { shop: SHOP_SETTINGS_DEFAULTS_ID }
