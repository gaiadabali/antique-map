/**
 * Which leads the spreadsheet holds (`./export`; the owner's request, 2026-12-10: "from which date
 * to which, which kinds of enquiry, and so on"): the export form's choices, read from the address
 * and checked — a range of days, any of the kinds, a status, a source, a site. Anything unknown is
 * no choice at all, so a bad address exports more, never something else.
 *
 * A day is the owner's: midnight to midnight at UTC+08:00, Bali's time (WITA) and Singapore's, with
 * no daylight saving. "To" counts its whole day.
 */
import type { Where } from 'payload'

import { LEAD_KINDS, LEAD_STATUSES, SOURCES } from './kinds'

type Query = Readonly<Record<string, unknown>>

/** The owners' clock: Bali (WITA) and Singapore alike. */
export const EXPORT_UTC_OFFSET = '+08:00'

const DAY = /^\d{4}-\d{2}-\d{2}$/

const one = (value: unknown) => (Array.isArray(value) ? value[0] : value)

/** Every string a field was given: once, many times (`kind=a&kind=b`) or comma-joined. */
function many(value: unknown): string[] {
  const list = Array.isArray(value) ? value : [value]
  return list
    .filter((item): item is string => typeof item === 'string')
    .flatMap((item) => item.split(','))
    .map((item) => item.trim())
    .filter((item) => item !== '')
}

/** A real calendar day (`YYYY-MM-DD`), else `null`. */
export function exportDay(value: unknown): string | null {
  const day = one(value)
  if (typeof day !== 'string' || !DAY.test(day)) return null
  const at = new Date(`${day}T00:00:00${EXPORT_UTC_OFFSET}`)
  if (Number.isNaN(at.getTime())) return null
  // 2026-02-31 parses as 3 March: refuse it.
  const shifted = new Date(at.getTime() + 8 * 60 * 60 * 1000).toISOString().slice(0, 10)
  return shifted === day ? day : null
}

/** The instant a day begins on the owners' clock. */
const startOf = (day: string) => new Date(`${day}T00:00:00${EXPORT_UTC_OFFSET}`)

/** The known values among `values`, in the order `known` lists them. */
const known = (values: readonly string[], list: readonly string[]) =>
  list.filter((value) => values.includes(value))

const oneOrMany = (field: string, values: readonly string[]): Where =>
  values.length === 1 ? { [field]: { equals: values[0] } } : { [field]: { in: values } }

/** The days chosen, earliest first (a range typed backwards is turned round). */
export function exportRange(query: Query): { from: string | null; to: string | null } {
  const from = exportDay(query.from)
  const to = exportDay(query.to)
  return from && to && from > to ? { from: to, to: from } : { from, to }
}

/** The leads' filter for the export's choices; none at all exports every lead. */
export function exportWhere(query: Query): Where | undefined {
  const site = one(query.site)
  const kinds = known(many(query.kind), LEAD_KINDS)
  const statuses = known(many(query.status), LEAD_STATUSES)
  const sources = known(many(query.source), SOURCES)
  const { from, to } = exportRange(query)
  const and: Where[] = []
  if (site === 'shop' || site === 'gallery') and.push({ site: { equals: site } })
  if (kinds.length > 0) and.push(oneOrMany('kind', kinds))
  if (statuses.length > 0) and.push(oneOrMany('status', statuses))
  if (sources.length > 0) and.push(oneOrMany('source', sources))
  if (from) and.push({ createdAt: { greater_than_equal: startOf(from).toISOString() } })
  if (to) {
    const next = new Date(startOf(to).getTime() + 24 * 60 * 60 * 1000)
    and.push({ createdAt: { less_than: next.toISOString() } })
  }
  return and.length > 0 ? { and } : undefined
}

/** The file's name: what it holds and when it was made — `leads-newsletter-2026-12-01_2026-12-10.csv`. */
export function exportFileName(query: Query, today: string): string {
  const kinds = known(many(query.kind), LEAD_KINDS)
  const label = kinds.length === 1 ? kinds[0] : kinds.length > 1 ? 'selected' : 'all'
  const { from, to } = exportRange(query)
  const range = from || to ? `-${from ?? 'start'}_${to ?? today}` : `-${today}`
  return `leads-${label}${range}.csv`
}
