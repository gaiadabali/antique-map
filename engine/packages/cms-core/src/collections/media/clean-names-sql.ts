/**
 * Moving a duplicate image's references to its twin (`./clean-names`): every column the database
 * ties to `media.id` by a foreign key — an upload field, a relation's `_rels` row, a version's copy
 * — that names `from` is set to `into`, all in one transaction. The columns are read from the
 * database's own catalogue, so a field added later is moved too. Identifiers are quoted by drizzle
 * and the ids are bound, never spelled into the statement.
 */
import { sql, type SQL } from '@payloadcms/db-postgres/drizzle'
import type { Payload } from 'payload'

type Db = Payload['db'] & {
  drizzle: unknown
  sessions?: Record<string, { db: unknown }>
}
type Executed = { rows?: Array<Record<string, unknown>> }

/** Every (table, column) in the current schema that references `media`'s key. */
const REFERENCES = sql`
  SELECT kcu.table_name AS "table", kcu.column_name AS "column"
  FROM information_schema.referential_constraints rc
  JOIN information_schema.key_column_usage kcu
    ON kcu.constraint_name = rc.constraint_name AND kcu.constraint_schema = rc.constraint_schema
  JOIN information_schema.key_column_usage pk
    ON pk.constraint_name = rc.unique_constraint_name
   AND pk.constraint_schema = rc.unique_constraint_schema
  WHERE pk.table_name = 'media' AND pk.column_name = 'id'
    AND kcu.table_schema = current_schema()
    -- The record's own rows (its locales, its relations) belong to it: they are not references.
    AND kcu.table_name <> 'media' AND kcu.table_name NOT LIKE 'media\_%'
  ORDER BY 1, 2`

export type MediaReference = { readonly table: string; readonly column: string }

/** Every (table, column) that references `media`, read once per run. */
export async function mediaReferences(payload: Payload): Promise<MediaReference[]> {
  const db = payload.db as Db
  const result = (await db.execute({ drizzle: db.drizzle as never, sql: REFERENCES })) as Executed
  return (result.rows ?? []).map((row) => ({
    table: String(row.table),
    column: String(row.column),
  }))
}

/** Points every reference to media `from` at media `into`; returns how many rows moved. */
export async function moveReferences(
  payload: Payload,
  references: readonly MediaReference[],
  from: number,
  into: number,
): Promise<number> {
  const db = payload.db as Db
  const transactionID = (await db.beginTransaction()) ?? undefined
  const handle =
    (transactionID !== undefined ? db.sessions?.[String(transactionID)]?.db : undefined) ??
    db.drizzle
  const run = async (statement: SQL) =>
    ((await db.execute({ drizzle: handle as never, sql: statement })) as Executed).rows ?? []
  try {
    let moved = 0
    for (const reference of references) {
      const table = sql.identifier(reference.table)
      const column = sql.identifier(reference.column)
      const changed = await run(
        sql`UPDATE ${table} SET ${column} = ${into} WHERE ${column} = ${from} RETURNING 1`,
      )
      moved += changed.length
    }
    if (transactionID !== undefined) await db.commitTransaction(transactionID)
    return moved
  } catch (error) {
    if (transactionID !== undefined) await db.rollbackTransaction(transactionID)
    throw error
  }
}
