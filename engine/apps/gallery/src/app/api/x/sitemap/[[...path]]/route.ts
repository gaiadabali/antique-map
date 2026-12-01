/**
 * `/sitemap.xml` on the gallery's hosts (`ROOT_REWRITES`): `@engine/site/seo/routes` with the
 * gallery's published works, makers, places, pages and stories (`@engine/gallery-site`'s sources,
 * read from `indies_gallery`).
 */
import { gallerySitemapEntries } from '@engine/gallery-site/server/seo/sitemap-sources'
import { appSeoSite, sitemapRoute } from '@engine/site/seo/routes'

export const GET = sitemapRoute(appSeoSite('gallery'), () => gallerySitemapEntries())
