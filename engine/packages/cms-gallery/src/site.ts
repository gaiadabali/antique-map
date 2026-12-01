/**
 * Whether this CMS's records carry `site` — true only in today's one CMS (`@engine/cms`), which
 * holds both sites' records in one table until phase 26; the gallery's own database holds the
 * gallery alone, with no `site` anywhere (PLAN-V2 §4.1). The gallery's code that once filtered by
 * `site: 'gallery'` asks this instead, so the same code serves both configs. The question itself is
 * cms-core's (`@engine/cms-core/site`), shared with the shop's CMS and the code both apps load.
 */
import { recordsCarrySite } from '@engine/cms-core/site'
import type { Payload, Where } from 'payload'

export { recordsCarrySite }

type WithCollections = Pick<Payload, 'collections'> | null | undefined

/** The gallery's records of `slug`: `site: gallery` where records carry a site, else every record. */
export function galleryOnly(payload: WithCollections, slug: string): Where | null {
  return recordsCarrySite(payload, slug) ? { site: { equals: 'gallery' } } : null
}
