/**
 * `/robots.txt` on the gallery's hosts (`ROOT_REWRITES`): `@engine/site/seo/routes` on the
 * gallery's own allow-list. `Disallow: /` unless `SEO_ALLOW_INDEXING=1`, as today's app answers.
 */
import { appSeoSite, robotsRoute } from '@engine/site/seo/routes'

export const GET = robotsRoute(appSeoSite('gallery'))
