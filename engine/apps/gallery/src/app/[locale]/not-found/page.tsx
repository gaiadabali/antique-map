/**
 * `/<locale>/not-found`: where the proxy rewrites every path of the gallery's hosts that names no
 * page, with `PROXY_NOT_FOUND_STATUS` (404) on the rewrite — the status the render keeps. So this
 * page renders the designed 404 inside the gallery's layout and must NOT call `notFound()`, which
 * would abort the render into Next's recovery document (the Cache Components spike §8).
 */
import { GalleryNotFoundView } from '@engine/gallery-site/pages/not-found'

export default function GalleryNotFoundRoute() {
  return <GalleryNotFoundView />
}
