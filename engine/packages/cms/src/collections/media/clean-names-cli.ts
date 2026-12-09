/**
 * Clean media file names (the owner's request, 2026-12-08; `@engine/cms-core`
 * `collections/media/clean-names`): an imported file's random token before its extension goes, so
 * the shop shows `…-close-view.webp`, not `…-close-view.2jk-k80ad4jae.webp`.
 *
 *   pnpm --filter @engine/cms media:clean-names            # prints the plan, writes nothing
 *   pnpm --filter @engine/cms media:clean-names --apply    # copies, renames, expires the cache
 *
 * Runs against the worktree's database and the `S3_*` media bucket, like the seed. The old objects
 * stay in the bucket. Exits non-zero when any rename failed, so a rerun is the retry.
 */
import { seedEnv } from '../../seed/env'

const USAGE = 'Usage: pnpm --filter @engine/cms media:clean-names [--apply]'

async function main(): Promise<number> {
  const argv = process.argv.slice(2)
  const unknown = argv.find((arg) => arg !== '--apply')
  if (unknown !== undefined) throw new Error(`I do not know the option '${unknown}'.\n${USAGE}`)
  const apply = argv.includes('--apply')
  seedEnv()
  // Imported after the environment is filled: the config reads it at load time.
  const { cms } = await import('../../instance')
  const { cliInvalidation, postCliTags } = await import('@engine/cms-core/import/cli-cache')
  const { cleanMediaNames } = await import('@engine/cms-core/collections/media/clean-names')
  const payload = await cms()
  const batch = cliInvalidation()

  const outcome = await cleanMediaNames(payload, { apply, context: batch.context() })
  for (const { id, from, to } of outcome.plan) console.log(`media ${id}: ${from} -> ${to}`)
  for (const { id, reason } of outcome.failed) console.log(`media ${id}: failed — ${reason}`)
  console.log(
    apply
      ? `media:clean-names: ${outcome.renamed} renamed or merged, ${outcome.unchanged} already clean, ${outcome.failed.length} failed`
      : `media:clean-names: ${outcome.plan.length} to rename; run again with --apply to write`,
  )
  if (apply) console.log(await postCliTags(batch))
  return outcome.failed.length > 0 ? 1 : 0
}

// Top-level await: `payload run` imports the script and exits — an un-awaited promise dies with it.
try {
  process.exit(await main())
} catch (error: unknown) {
  console.error(error)
  process.exit(1)
}
