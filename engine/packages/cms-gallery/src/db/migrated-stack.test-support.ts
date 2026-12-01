/**
 * Test support only — a database of the gallery's own, built by its **migrations** (cloned from the
 * migrated template, `./test-templates.global-setup`), so what only the migration's hand-written
 * steps give — the extensions, the last-owner backstop, the truncate refusal — is there. Payload is
 * booted on the config every process runs (`buildGalleryConfig`), and REST is answered by Payload's
 * own handler. Nobody is signed in yet: the test makes its first user the way the create-first-user
 * screen does.
 */
import { realpathSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { createTestDatabase } from '@engine/cms-core/db/test-database'
import { handleEndpoints, type Payload, type SanitizedConfig } from 'payload'

import { migrations } from '../migrations'
import { buildGalleryConfig, galleryConfig } from '../payload.config'

export const server = process.env.CMS_TEST_POSTGRES_URL

export type Pool = {
  on?: (event: 'error', listener: () => void) => unknown
  query: (text: string) => Promise<{ rows: Array<Record<string, unknown>> }>
  end: () => Promise<void>
}
export type Answer = { status: number; body: Record<string, unknown> | null }

export type GalleryStack = {
  payload: Payload
  pool: Pool
  /** A REST request through Payload's handler, with `token` as the session when given. */
  rest(method: string, route: string, init?: { token?: string; json?: unknown }): Promise<Answer>
  stop(): Promise<void>
}

/** db-postgres's own `pg` (a dependency of it, not of this package), for creating and dropping. */
function adminPool(): Pool {
  const here = path.dirname(fileURLToPath(import.meta.url))
  const dbPostgres = realpathSync(path.join(here, '../../node_modules/@payloadcms/db-postgres'))
  const pg = createRequire(path.join(dbPostgres, 'x.js'))('pg') as {
    Pool: new (o: object) => Pool
  }
  return new pg.Pool({ connectionString: server })
}

export type Connect = (config: SanitizedConfig, key: string) => Promise<Payload>

export async function startGalleryStack(prefix: string, connect: Connect): Promise<GalleryStack> {
  const database = `indies_gallery_${prefix}_${process.pid}_${Date.now()}`
  const url = new URL(server!)
  url.pathname = `/${database}`
  const config = await buildGalleryConfig(
    galleryConfig({ DATABASE_URL: url.toString(), PAYLOAD_SECRET: 'g'.repeat(48) }),
  )
  const admin = adminPool()
  await createTestDatabase(admin, database, 'migrated')
  await admin.end()
  const payload = await connect(config, database)
  await payload.db.migrate({ migrations: [...migrations] } as never)
  const pool = (payload.db as unknown as { pool: Pool }).pool

  const rest: GalleryStack['rest'] = async (method, route, init = {}) => {
    const headers = new Headers()
    if (init.token) headers.set('authorization', `JWT ${init.token}`)
    let body: string | undefined
    if (init.json !== undefined) {
      headers.set('content-type', 'application/json')
      body = JSON.stringify(init.json)
    }
    const response = await handleEndpoints({
      config,
      payloadInstanceCacheKey: database,
      request: new Request(`http://localhost${route}`, { method, headers, body }),
    })
    const text = await response.text()
    return {
      status: response.status,
      body: text ? (JSON.parse(text) as Record<string, unknown>) : null,
    }
  }

  return {
    payload,
    pool,
    rest,
    async stop() {
      // Dropping the database ends whatever connection the pool is still closing: expected.
      pool.on?.('error', () => {})
      await payload.destroy()
      const dropper = adminPool()
      await dropper.query(`DROP DATABASE IF EXISTS "${database}" WITH (FORCE)`)
      await dropper.end()
    },
  }
}
