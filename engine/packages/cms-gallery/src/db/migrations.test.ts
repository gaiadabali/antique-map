/**
 * The gallery's migration set, read as source (TASKS.md 25.1.b): bundled in order with its
 * snapshots; the initial migration makes `unaccent` and `pg_trgm` before any table and carries the
 * last-owner backstop under the users hooks' own advisory lock and the truncate refusal; every
 * `up()` opens with the lock timeout. What they do on a database is `./migrated.db.test.ts`'s.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { ADMINS_LOCK_KEY } from '@engine/cms-core/collections/users'
import { describe, expect, it } from 'vitest'

import { migrations } from '../migrations'

const migrationDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../migrations')
const source = (name: string) => fs.readFileSync(path.join(migrationDir, `${name}.ts`), 'utf8')

describe('the gallery’s migration set', () => {
  it('is bundled in name order, each with its snapshot beside it', () => {
    const names = migrations.map((migration) => migration.name)
    expect(names).toEqual([...names].sort())
    for (const name of names) {
      expect(fs.existsSync(path.join(migrationDir, `${name}.json`))).toBe(true)
    }
  })

  it('opens with the initial migration: the extensions before any table, and no site', () => {
    const [initial] = migrations
    expect(initial?.name).toMatch(/_initial$/)
    const text = source(initial!.name)
    const unaccent = text.indexOf('CREATE EXTENSION IF NOT EXISTS "unaccent" WITH SCHEMA public')
    const trigram = text.indexOf('CREATE EXTENSION IF NOT EXISTS "pg_trgm" WITH SCHEMA public')
    expect(unaccent).toBeGreaterThan(-1)
    expect(trigram).toBeGreaterThan(-1)
    expect(Math.max(unaccent, trigram)).toBeLessThan(text.indexOf('CREATE TABLE'))
    expect(text).not.toMatch(/"site"/)
  })

  it('opens every up() with a lock timeout, its argument types imported as types', () => {
    for (const { name } of migrations) {
      const text = source(name)
      expect(text).not.toMatch(/import \{ MigrateUpArgs/)
      const up = text.indexOf('export async function up(')
      const firstStatement = up + text.slice(up).search(/\b(CREATE|ALTER|DROP)\s/)
      expect(text.indexOf("SET LOCAL lock_timeout = '5s'")).toBeGreaterThan(up)
      expect(text.indexOf("SET LOCAL lock_timeout = '5s'")).toBeLessThan(firstStatement)
    }
  })

  it('keeps an owner under the users hooks’ lock, and refuses a truncate of users', () => {
    const text = source(migrations[0]!.name)
    expect(text).toContain(`pg_catalog.pg_advisory_xact_lock(${ADMINS_LOCK_KEY})`)
    for (const event of ['INSERT', 'UPDATE OF "role"', 'DELETE']) {
      expect(text).toContain(`AFTER ${event} ON "public"."users"`)
    }
    expect(text).toContain('BEFORE TRUNCATE ON "public"."users"')
    expect(text).not.toContain('"stores"')
  })
})
