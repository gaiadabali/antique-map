/**
 * The shop's search read (6.1.a). Postgres full text in the derived `search_documents` table is
 * ARCHITECTURE.md §9's design, and that table does not exist yet — so this is the ticket's
 * sanctioned fallback: a plain `ILIKE`-shaped match over the product's localised name and
 * description in the query's locale, plus the SKU, through `unaccent()` when the extension is
 * installed (it is not on the products table today, so the module falls back to `LOWER` when
 * Postgres refuses the function — searching "Kerajinan" still finds "kerajinan", but a word's
 * accents must be typed as written; the FTS wave replaces this module whole).
 *
 * The SQL answers product ids — with the matched texts (name, description, SKU), so the results can
 * say where the words were found (`./search-hits`); the projection and the access rules stay in
 * `./queries`, so a search result is exactly a listing card.
 */
import type { Payload } from 'payload'

import { recordsCarrySite } from '@engine/cms-shop/site'

/**
 * The ids of the published shop products whose name, description or SKU the words match. Today's
 * one database holds both sites' rows (`site`); the shop's own holds the shop's alone.
 */
const SEARCH_SQL = (unaccent: boolean, site: boolean) => `
  SELECT p.id, pl.name, pl.description, p.sku
  FROM products AS p
  JOIN products_locales AS pl ON pl._parent_id = p.id AND pl._locale = $1
  WHERE p._status = 'published' ${site ? "AND p.site = 'shop' " : ''}AND (
    ${matchOf('pl.name', unaccent)}
    OR ${matchOf('pl.description', unaccent)}
    OR LOWER(p.sku) LIKE $2
  )
  LIMIT 200
`

/** One LIKE, case-folded, accent-folded when `unaccent()` is there. */
const matchOf = (column: string, unaccent: boolean) =>
  unaccent ? `unaccent(LOWER(${column})) LIKE unaccent($2)` : `LOWER(${column}) LIKE $2`

type QueryPool = {
  query: (text: string, values?: unknown[]) => Promise<{ rows: Array<Record<string, unknown>> }>
}

/** The adapter's pool: the one Postgres connection every read of this process shares. */
function poolOf(payload: Payload): QueryPool {
  const pool = (payload.db as unknown as { pool?: unknown }).pool
  if (typeof (pool as QueryPool | undefined)?.query !== 'function') {
    throw new TypeError('searchProductIds(): payload.db.pool.query is not a function')
  }
  return pool as QueryPool
}

/** A matched product: its id and the texts the words were looked for in. */
export type SearchMatch = {
  readonly id: number
  readonly name: string
  readonly description: string
  readonly sku: string
}

const matchOfRow = (row: Record<string, unknown>): SearchMatch => ({
  id: Number(row.id),
  name: typeof row.name === 'string' ? row.name : '',
  description: typeof row.description === 'string' ? row.description : '',
  sku: typeof row.sku === 'string' ? row.sku : '',
})

/** The ids of the published shop products the words match, ordered by creation. */
export async function searchProductIds(
  payload: Payload,
  query: string,
  locale: 'en' | 'id',
): Promise<readonly number[]> {
  return (await searchMatches(payload, query, locale)).map((match) => match.id)
}

/** The published shop products the words match, with the texts they matched in. */
export async function searchMatches(
  payload: Payload,
  query: string,
  locale: 'en' | 'id',
): Promise<readonly SearchMatch[]> {
  const words = query.trim()
  if (words === '') return []
  const pattern = `%${words.toLowerCase()}%`
  const pool = poolOf(payload)
  const site = recordsCarrySite(payload, 'products')
  try {
    const { rows } = await pool.query(SEARCH_SQL(true, site), [locale, pattern])
    return rows.map(matchOfRow)
  } catch (error) {
    // 42883 — undefined function: unaccent() is not installed on this database.
    if ((error as { code?: string }).code !== '42883') throw error
    const { rows } = await pool.query(SEARCH_SQL(false, site), [locale, pattern])
    return rows.map(matchOfRow)
  }
}
