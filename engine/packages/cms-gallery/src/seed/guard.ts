/**
 * The gallery seed's database check (PLAN-V2 §4.4: one app, one database): it refuses a database
 * that holds today's one CMS or the shop's — one with a `products` table — so a seed pointed at the
 * wrong `DATABASE_URL` (a worktree's `.env.local` names today's) stops before its first write,
 * instead of mixing the gallery's rows into another schema. Its message names the database, never
 * the address (which carries the password).
 */
import { sql } from '@payloadcms/db-postgres/drizzle'
import type { Payload } from 'payload'

type Execute = (args: { db: unknown; sql: ReturnType<typeof sql> }) => Promise<{
  rows?: Array<Record<string, unknown>>
}>

export async function galleryDatabaseRefusal(payload: Payload): Promise<string | null> {
  const db = payload.db as unknown as { drizzle: unknown; execute: Execute }
  const result = await db.execute({
    db: db.drizzle,
    sql: sql`select current_database() as name, to_regclass('public.products') is not null as products`,
  })
  const row = result.rows?.[0] ?? {}
  if (row.products !== true) return null
  return (
    `The database '${String(row.name)}' holds the shop's products: it is not the gallery's. ` +
    'Point DATABASE_URL at the gallery database (indies_gallery_<suffix>) and run again.'
  )
}
