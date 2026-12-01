/**
 * Whether a CMS's records carry `site` — true only in today's one CMS (`@engine/cms`), which holds
 * both sites' records in one table until phase 26; the shop's and the gallery's own databases hold
 * one site each, with no `site` anywhere (PLAN-V2 §2, §4.1). Code shared by both apps (the chat's
 * store, `@engine/site`) asks this instead of filtering by `site`, so the same code serves every
 * config — and never loads one app's CMS to ask. `@engine/cms-shop/site` and
 * `@engine/cms-gallery/site` build their site filters on it.
 */
import type { Payload } from 'payload'

type WithCollections = Pick<Payload, 'collections'> | null | undefined

/** Whether `slug`'s records carry a `site` field in this config. */
export function recordsCarrySite(payload: WithCollections, slug: string): boolean {
  const fields = payload?.collections?.[slug as never]?.config.flattenedFields ?? []
  return fields.some((field) => 'name' in field && field.name === 'site')
}
