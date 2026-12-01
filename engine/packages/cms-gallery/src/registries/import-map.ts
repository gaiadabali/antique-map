/**
 * `pnpm --filter @engine/cms-gallery generate:importmap [app…]` — the gallery app's
 * `src/app/(payload)/admin/importMap.js`, generated from the gallery's config
 * (`@engine/cms-core/registries/import-map`; checked by `pnpm check:generated`).
 */
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { runImportMapCli } from '@engine/cms-core/registries/import-map'

await runImportMapCli({
  appsDir: path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../../apps'),
  apps: ['gallery'],
  loadConfig: async () => (await import('../payload.config')).default,
})
