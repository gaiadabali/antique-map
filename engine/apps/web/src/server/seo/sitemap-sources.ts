/**
 * Sitemap sources (9.3fix), each site's from its own package so both apps mount the same: the
 * gallery's from `@engine/gallery-site` (TASKS.md 25.4), the shop's from `@engine/storefront`
 * (TASKS.md 23.5). Today's app serves both sites' sitemaps until phase 26.
 */
export {
  gallerySitemapEntries,
  queryGallerySitemap,
} from '@engine/gallery-site/server/seo/sitemap-sources'
export { queryShopSitemap, shopSitemapEntries } from '@engine/storefront/server/seo/sitemap-sources'
