/**
 * Today's one admin's sidebar plan (TASKS.md 27.6.b): the shop's sections
 * (`@engine/cms-shop/admin/nav-plan`), with the leads' own list in Orders and its seed screen
 * at the foot of the technical records. The gallery's antiques are off this admin's menu (the
 * owner's call, 2026-12-07: the Old East Indies admin shows the shop alone); their records and
 * routes stay, serving the gallery's staging site, until the apps split (phase 26). The mechanism is `@engine/cms-core/admin/nav/plan`.
 */
import { collection, link, OWNER, type NavSection } from '@engine/cms-core/admin/nav/plan'
import { shopNavSections, TODAY } from '@engine/cms-shop/admin/nav-plan'

export {
  isCurrent,
  navSections,
  resolveEntry,
  type NavEntry,
  type NavSection,
} from '@engine/cms-core/admin/nav/plan'
export { TODAY }

export const NAV_PLAN: readonly NavSection[] = [
  ...shopNavSections({
    leads: collection('leads', OWNER),
    technical: [link('seeds', '/admin/seeds', OWNER)],
  }),
]

/**
 * Collections with a better door than their raw list, kept out of the menu (routes intact): the
 * orders inbox, the stock matrix, and the owner's dashboard for the visitors'
 * events (the owner's call, 2026-12-07: read through the dashboard, not as a raw list); and the
 * gallery's antiques, which this shop admin no longer shows.
 */
export const OFF_MENU: readonly string[] = [
  'orders',
  'stock-levels',
  'events',
  // The gallery's antiques: off the shop's admin, kept for the gallery's site until phase 26.
  'works',
  'makers',
  'places',
  'terms',
  'masters',
]
