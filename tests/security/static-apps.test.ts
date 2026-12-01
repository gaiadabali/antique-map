/**
 * The static checks the per-app split adds (PLAN-V2 §3–§4, DR-17; TASKS.md 25): what can be proven
 * by reading the source of `engine/apps/{web,shop,gallery}` and the packages they mount, beside
 * `./static-code.test.ts`'s rules, which cover the same code by area.
 *
 * - **Engine routes live under `/api/x/`** (AGENTS.md): Payload owns `/api/*` otherwise, so a route
 *   handler outside Payload's mount is an engine route under `api/x/`, or the health check.
 * - **The gallery's public reads are published-only and projected** (SECURITY.md R4): every Local
 *   API read its loaders make runs as the anonymous visitor (`overrideAccess: false`) with an
 *   explicit `select`.
 * - **One app, one site**: the gallery's app and packages import no shop code, and no app imports
 *   another app.
 */
import { readFileSync } from 'node:fs'
import path from 'node:path'

import { describe, expect, it } from 'vitest'

import { engineSource, localApiCalls, ROOT, walk } from './support/scan'

const source = engineSource()
/** Source with `//` and block comments blanked, so a rule quoted in a header is not a use. */
const code = (text: string) =>
  text
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
    .replace(/(^|[^:])\/\/.*$/gm, '$1')

const APPS = ['web', 'shop', 'gallery'] as const
/** The gallery's own code: its app, its CMS and its pages' package (PLAN-V2 §3). */
const GALLERY = /^engine\/(?:apps\/gallery|packages\/(?:cms-gallery|gallery-site))\//
/** The packages both apps load (PLAN-V2 §3): none may pull one app's CMS or pages into the other. */
const SHARED_DIRS = [
  'packages/cache',
  'packages/chat',
  'packages/cms-core',
  'packages/config',
  'packages/http',
  'packages/i18n',
  'packages/media',
  'packages/site',
  'packages/ui',
  'packages/view-models',
]
const SHARED = new RegExp(`^engine/(?:${SHARED_DIRS.join('|')})/`)
/** A static or dynamic import of the shop's CMS, its pages' package or its app. */
const SHOP_IMPORT =
  /from\s+['"]@engine\/(?:cms-shop|storefront|shop)(?:\/[^'"]*)?['"]|import\(\s*['"]@engine\/(?:cms-shop|storefront|shop)(?:\/[^'"]*)?['"]\s*\)/

describe('engine routes live under /api/x/ in the app they serve (AGENTS.md)', () => {
  for (const app of APPS) {
    it(`${app}: every route handler outside Payload's mount is /api/x/… or /api/health`, () => {
      const routes = walk(`engine/apps/${app}/src/app`, (file) =>
        /[\\/]route\.(ts|tsx|js)$/.test(file),
      ).map((file) => file.path.replace(`engine/apps/${app}/src/app/`, ''))
      expect(routes.length, app).toBeGreaterThan(3)
      const stray = routes
        .filter((route) => !route.startsWith('(payload)/'))
        .filter((route) => !route.startsWith('api/x/') && route !== 'api/health/route.ts')
      expect(stray, app).toEqual([])
      // Payload's own REST mount is the one route under (payload), at /api/[...slug].
      expect(
        routes.filter((route) => route.startsWith('(payload)/')),
        app,
      ).toEqual(['(payload)/api/[...slug]/route.ts'])
    })
  }
})

describe('the gallery’s public reads are published-only and projected (R4)', () => {
  const reads = localApiCalls(
    source.filter((file) =>
      /^engine\/(?:apps\/gallery\/src|packages\/gallery-site\/src)\//.test(file.path),
    ),
  ).filter((call) => /^(find|findByID|count|findGlobal)$/.test(call.method))

  it('finds the loaders’ reads it is meant to check', () => {
    expect(reads.length).toBeGreaterThan(10)
  })

  it('runs every read as the anonymous visitor: overrideAccess false', () => {
    const elevated = reads
      .filter((call) => call.overrideAccess !== 'false')
      .map((call) => `${call.path}:${call.line}`)
    expect(elevated).toEqual([])
  })

  it('selects the fields it shows on every read of a document', () => {
    const unprojected = reads
      .filter((call) => call.method !== 'count')
      .filter((call) => !/\bselect\s*[:,}]/.test(code(call.body)))
      .map((call) => `${call.path}:${call.line}`)
    expect(unprojected).toEqual([])
  })
})

describe('one app, one site: no app reaches another app’s code (DR-17)', () => {
  it('the gallery’s app and packages import no shop code', () => {
    const hits = source
      .filter((file) => GALLERY.test(file.path))
      .filter((file) => SHOP_IMPORT.test(code(file.text)))
      .map((file) => file.path)
    expect(hits).toEqual([])
  })

  it('the packages both apps share import no shop code (the gallery’s app loads them)', () => {
    const hits = source
      .filter((file) => SHARED.test(file.path))
      .filter((file) => SHOP_IMPORT.test(code(file.text)))
      .map((file) => file.path)
    expect(hits).toEqual([])
  })

  it('the gallery’s and the shared packages’ manifests depend on no shop package', () => {
    const dirs = ['apps/gallery', 'packages/cms-gallery', 'packages/gallery-site', ...SHARED_DIRS]
    const manifests = dirs.map((dir) => {
      const file = `engine/${dir}/package.json`
      return { path: file, text: readFileSync(path.join(ROOT, file), 'utf8') }
    })
    const shopDeps = manifests.flatMap((manifest) => {
      const json = JSON.parse(manifest.text) as Record<string, Record<string, string> | undefined>
      const names = [
        ...Object.keys(json.dependencies ?? {}),
        ...Object.keys(json.peerDependencies ?? {}),
      ]
      return names
        .filter((name) => /^@engine\/(?:cms-shop|storefront|shop)$/.test(name))
        .map((name) => `${manifest.path}: ${name}`)
    })
    expect(shopDeps).toEqual([])
  })

  it('no app imports another app', () => {
    const hits = source
      .filter((file) => file.path.startsWith('engine/'))
      .flatMap((file) => {
        const own = /^engine\/apps\/([^/]+)\//.exec(file.path)?.[1]
        return APPS.filter((app) => app !== own)
          .filter((app) =>
            new RegExp(
              `from\\s+['"](?:@engine/${app}(?:/[^'"]*)?|[./]*?apps/${app}/[^'"]*)['"]`,
            ).test(code(file.text)),
          )
          .map((app) => `${file.path} → ${app}`)
      })
    expect(hits).toEqual([])
  })
})
