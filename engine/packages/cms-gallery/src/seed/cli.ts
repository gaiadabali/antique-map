/**
 * The gallery's seed CLI (DATA.md §2, PLAN-V2 §4.4; TASKS.md 25.5), against the gallery's own
 * database:
 *
 *   pnpm data:seed --app gallery [--layer <vocabulary|gallery-sample|gallery-full|pictures>]
 *                                [--dry-run] [--publish] [--rows]
 *
 * With no `--layer` it runs the whole seed a workstation and CI want, published: the sample (its
 * vocabulary first, its masters after) and the pictures' web sizes. `--dry-run` applies the
 * imports in transactions it rolls back. `--rows` prints every row's line.
 *
 * The database is the process's `DATABASE_URL`, else `indies_gallery_<DB_SUFFIX>`
 * (`@engine/cms-core/seed/env`: the worktree's `.env.local` names today's database and is never
 * taken), and a database holding the shop's products is refused before any write (`./guard`).
 * Media go where the config's storage says: the gallery's bucket (`S3_*`), else local disk; the
 * masters into `MASTERS_BUCKET` (`archive-masters`), skipped without it.
 */
import { ImportError } from '@engine/cms-core/import/csv'
import { seedEnv } from '@engine/cms-core/seed/env'

import { renderGallerySeedRun } from './render'
import { GALLERY_SEED_ALL, GALLERY_SEED_LAYERS, type GallerySeedLayer } from './run'

const USAGE =
  'Usage: pnpm data:seed --app gallery [--layer <vocabulary|gallery-sample|gallery-full|pictures>] ' +
  '[--dry-run] [--publish] [--rows]'

type Args = { layer: GallerySeedLayer | null; dryRun: boolean; publish: boolean; rows: boolean }

function args(argv: readonly string[]): Args {
  const out = { layer: '', dryRun: false, publish: false, rows: false }
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]!
    if (arg === '--dry-run') out.dryRun = true
    else if (arg === '--publish') out.publish = true
    else if (arg === '--rows') out.rows = true
    else if (arg === '--layer') out.layer = argv[++i] ?? ''
    else if (arg === '--') continue
    else throw new ImportError(`I do not know the option '${arg}'.`, USAGE)
  }
  if (out.layer !== '' && !(GALLERY_SEED_LAYERS as readonly string[]).includes(out.layer)) {
    throw new ImportError(
      `Name a layer: ${GALLERY_SEED_LAYERS.join(', ')} (got '${out.layer}').`,
      USAGE,
    )
  }
  return { ...out, layer: out.layer === '' ? null : (out.layer as GallerySeedLayer) }
}

async function main(): Promise<number> {
  const parsed = args(process.argv.slice(2))
  seedEnv(process.env, 'gallery')
  // Imported after the environment is filled: the config reads it at load time.
  const { galleryCms } = await import('../instance')
  const { galleryDatabaseRefusal } = await import('./guard')
  const { seedGalleryLayer } = await import('./run')
  const { cliInvalidation, postCliTags } = await import('@engine/cms-core/import/cli-cache')
  const payload = await galleryCms()
  const refusal = await galleryDatabaseRefusal(payload)
  if (refusal !== null) throw new ImportError(refusal, USAGE)
  const batch = cliInvalidation()
  const steps = parsed.layer === null ? GALLERY_SEED_ALL : [parsed.layer]
  for (const layer of steps) {
    const run = await seedGalleryLayer(layer, {
      payload,
      dryRun: parsed.dryRun,
      // The whole seed publishes what the gallery shows; one layer publishes on `--publish`.
      publish: parsed.layer === null ? true : parsed.publish,
      context: batch.context(),
    })
    console.log(renderGallerySeedRun(run, { brief: !parsed.rows }))
  }
  console.log(await postCliTags(batch))
  return 0
}

// Top-level await: `payload run` imports the script and exits — an un-awaited promise dies with it.
try {
  process.exit(await main())
} catch (error: unknown) {
  if (error instanceof ImportError) {
    console.error(`${error.message}${error.fix ? `\n${error.fix}` : ''}`)
  } else {
    console.error(error)
  }
  process.exit(1)
}
