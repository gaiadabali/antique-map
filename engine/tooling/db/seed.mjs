// The `db:fresh` seed step: a no-op — `db:fresh` makes and migrates a database, and seeding is its
// own command, `pnpm data:seed [--app web|shop|gallery]` (engine/packages/cms-shop/src/seed/app.mjs),
// run after it. Kept as a hook so `db:fresh` never changes shape if it ever seeds itself.

/** The seed command for `app`'s database: today's app takes no `--app` (naming.mjs's `web`). */
export function seedCommand(app = 'web') {
  return app === 'web' ? 'pnpm data:seed' : `pnpm data:seed --app ${app}`
}

export async function runSeed({ database, app = 'web', log = console.log } = {}) {
  log(`[db] seed ${database}: not part of db:fresh — run \`${seedCommand(app)}\``)
}
