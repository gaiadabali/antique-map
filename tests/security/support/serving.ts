/**
 * Which code serves a request, for the static checks (`../static-code.test.ts`,
 * `../static-apps.test.ts`). Since PLAN-V2 (DR-17) the apps are thin: `engine/apps/{web,shop,gallery}`
 * mount route handlers and pages that live in the packages they import, so a rule about "the code
 * a request runs" covers those packages as well as the apps. The CMS packages (`cms`, `cms-core`,
 * `cms-shop`, `cms-gallery`) are held to the stricter rule that every Local API call outside an
 * importer or a seed says whether access applies at all.
 */

/** The apps and the packages whose code runs for a request (pages, loaders, route handlers). */
export const SERVING =
  /^engine\/(?:apps\/[^/]+|packages\/(?:http|site|storefront|gallery-site|chat|cms-core\/src\/admin))\//

/** An importer's or a seed's folder — run by a person from a workstation, never by a request. */
export const IMPORTERS_AND_SEEDS =
  /^(engine\/packages\/(?:cms|cms-core|cms-shop|cms-gallery)\/src\/(?:import|seed)|engine\/packages\/storefront\/src\/server\/shop\/pages\/seed)\/.*$/

/**
 * The request-serving files that skip access on purpose (`overrideAccess: true`), each a
 * server-written record or a token-gated read whose header says why (SECURITY.md §2.2, R4). A new
 * entry is a decision, made in review — never added to make the test pass.
 */
export const SKIPS_ACCESS: readonly string[] = [
  // The signed-in person's own sidebar preference, matched by the session's user id.
  'engine/packages/cms-core/src/admin/nav/view.jsx',
  'engine/packages/http/src/health/payload-ports.ts',
  'engine/packages/http/src/legacy/redirect-map.ts',
  'engine/packages/http/src/track/driver-image/payload-driver-image.ts',
  // Moved from today's app (TASKS.md 23.3–23.4): the beacon, the chat, leads, the settings read.
  'engine/packages/site/src/analytics/collect.ts',
  'engine/packages/site/src/chat/catalogue.ts',
  'engine/packages/site/src/chat/store.ts',
  'engine/packages/site/src/leads/adapters.ts',
  'engine/packages/site/src/site-settings.ts',
  // The shop's owner-only globals and partners, each read with a select of the public parts.
  'engine/packages/storefront/src/server/shop/pages/navigation/load.ts',
  'engine/packages/storefront/src/server/shop/partners/store.ts',
  'engine/packages/storefront/src/server/shop/settings/storefront.ts',
  'engine/packages/storefront/src/server/shop/tracking/tracking-query.ts',
]

/** A file whose code runs for a request: an app's or a serving package's, never a seed's. */
export const serving = (file: string): boolean =>
  SERVING.test(file) && !IMPORTERS_AND_SEEDS.test(file)
