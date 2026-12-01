/**
 * Every collection in the gallery's CMS (PLAN-V2 §4.1; CONTENT-MODEL.md §2): the gallery's own —
 * works, makers, places, terms, masters and its pages — and the shared ones from `@engine/cms-core`
 * (`./shared`). The sidebar's order is the plan's (`../admin/nav-plan.ts`), not this one.
 *
 * Today's one CMS (`@engine/cms`) lists the same works, makers, places, terms and masters from
 * these modules, and builds its pages from `./pages`'s fields.
 */
import type { CollectionConfig } from 'payload'

import { Makers } from './makers'
import { Masters } from './masters'
import { Pages } from './pages'
import { Places } from './places'
import { ChatSessions, Events, Leads, Media, Redirects, Users } from './shared'
import { Terms } from './terms'
import { Works } from './works'

export const GALLERY_COLLECTIONS: readonly CollectionConfig[] = [
  Works,
  Makers,
  Places,
  Terms,
  Masters,
  Media,
  Pages,
  Leads,
  ChatSessions,
  Redirects,
  Users,
  Events,
]

export { Makers } from './makers'
export { Masters } from './masters'
export { Pages } from './pages'
export { Places } from './places'
export { GALLERY_ROLES } from './shared'
export { Terms } from './terms'
export { Works } from './works'
