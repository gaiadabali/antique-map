// The one environment `check:generated` runs the generators in (TASKS.md 1.3.c): this process's,
// built on purpose rather than inherited. The child sees no DATABASE_URL (a generator never
// touches a database, CONVENTIONS.md §12), no PAYLOAD_SECRET (the scripts set a placeholder;
// `generate:types` needs none), no dev push or boot-migration switch, and no site allow-list or
// sister origin (which shape only Payload's serverURL, CSRF, CORS and links): one app, one config,
// one context.
import { withoutKeys } from '../db/pnpm.mjs'

/** Everything a parent shell may carry that could reach a database or shape the config. */
export const WITHHELD_KEYS = [
  'GALLERY_HOSTS',
  'SHOP_HOSTS',
  'ADMIN_HOST',
  // One app's own hosts and its sister site's origin (PLAN-V2 §4.5): config, never a generator's.
  'SITE_HOSTS',
  'GALLERY_ORIGIN',
  'SHOP_ORIGIN',
  'DATABASE_URL',
  'PAYLOAD_SECRET',
  'PAYLOAD_DEV_PUSH',
  'RUN_MIGRATIONS',
  'PAYLOAD_TS_OUTPUT_PATH',
  'ROOT_DIR',
  'PGHOST',
  'PGPORT',
  'PGUSER',
  'PGPASSWORD',
  'PGDATABASE',
]

/** The generators' environment: `parentEnv` minus WITHHELD_KEYS. */
export function generatorEnv(parentEnv = process.env) {
  return withoutKeys(parentEnv, WITHHELD_KEYS)
}
