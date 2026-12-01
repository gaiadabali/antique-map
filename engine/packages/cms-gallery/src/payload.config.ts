/**
 * Indies Gallery's Payload config (PLAN-V2 §3, DR-17): the gallery's own CMS on its own database
 * (`indies_gallery`), served by the gallery app alone (`engine/apps/gallery`). What every CMS
 * shares — the admin's frame, the locales, mail, CSRF/CORS, the adapter, the jobs, the generated
 * types, the upload limits — is `@engine/cms-core/config`'s; here are the gallery's collections and
 * globals, its admin components (`@engine/cms-gallery/admin/views`), the media storage and the
 * gallery's own migrations.
 *
 * Importing this never touches a database and never throws for want of a secret: the build
 * imports it with none of them (CONVENTIONS.md §12). The pool opens, and pending migrations apply
 * under the advisory lock, on the first `getPayload()` (`@engine/cms-core/db`).
 */
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { buildCmsConfig, cmsConfig, type Env } from '@engine/cms-core/config'
import type { Config, SanitizedConfig } from 'payload'

import { migrations } from './migrations'
import { galleryCollections, galleryGlobals, galleryPlugins } from './registries'

const dirname = path.dirname(fileURLToPath(import.meta.url))
const VIEWS = '@engine/cms-gallery/admin/views'

/** The config's input, before Payload sanitises it — `env` injectable so tests compare contexts. */
export function galleryConfig(env: Env = process.env): Config {
  return cmsConfig({
    env,
    titleSuffix: ' · Indies Gallery',
    // Served by the gallery app from its `public/` (same origin: the CSP holds; TASKS.md 25.3).
    icons: [{ rel: 'icon', type: 'image/x-icon', url: '/favicon.ico' }],
    components: {
      Logo: `${VIEWS}#AdminLogo`,
      Icon: `${VIEWS}#AdminIcon`,
      Nav: `${VIEWS}#AdminNav`,
      dashboard: `${VIEWS}#HomeView`,
    },
    views: {},
    collections: galleryCollections(),
    globals: galleryGlobals(),
    jobs: { tasks: [], workflows: [] },
    plugins: galleryPlugins(env),
    migrationDir: path.resolve(dirname, 'migrations'),
    migrations,
    typesOutputFile: path.resolve(dirname, '../payload-types.ts'),
  })
}

/** The config every process runs: the app, the CLI and the tests that drive REST. */
export function buildGalleryConfig(config: Config = galleryConfig()): Promise<SanitizedConfig> {
  return buildCmsConfig(config)
}

export default buildGalleryConfig()
