/**
 * The quick filters over every admin list (`./view.jsx`; the owner's request, 2026-12-07), each
 * collection with the ones it needs (`./specs`): its status (live, draft), a select's options (an
 * order's status, a lead's kind), a yes-or-no (a best seller, an open store), and a time (changed
 * or made today, in the last 7 or 30 days). Pure: the view hands it the page's search parameters
 * and the time, and gets back which choices are on, the `where` they mean, and the address that
 * turns one on — the list's own `where`, so Payload filters the table itself and a filtered list
 * is a link to share. "Today" is Bali's day (UTC+8), as the admin shows its dates.
 */
type Where = Record<string, unknown>
type Params = Readonly<Record<string, string | string[] | undefined>>
type Bilingual = { readonly en: string; readonly id: string }

/** One row of chips. */
export type QuickFilter =
  | { readonly type: 'status' }
  | { readonly type: 'select'; readonly field: string; readonly label?: Bilingual }
  | { readonly type: 'boolean'; readonly field: string; readonly label?: Bilingual }
  | {
      readonly type: 'time'
      readonly field: 'updatedAt' | 'createdAt'
      readonly label?: Bilingual
    }

export const TIME_CHOICES = ['any', 'today', '7d', '30d'] as const
export type TimeChoice = (typeof TIME_CHOICES)[number]

/** What a row's chips are keyed by in the page's `where`: the field it filters. */
export const fieldOf = (filter: QuickFilter): string =>
  filter.type === 'status' ? '_status' : filter.field

/** Every row's choice: `all` (or `any` for a time) when it filters nothing. */
export type Selection = Readonly<Record<string, string>>

const HOUR = 3_600_000
const DAY = 24 * HOUR
/** Bali: the admin's dates are Asia/Makassar, UTC+8 all year. */
const BALI_OFFSET = 8 * HOUR

/** The first instant of Bali's day that `now` falls in. */
export function startOfBaliDay(now: Date): Date {
  const local = new Date(now.getTime() + BALI_OFFSET)
  local.setUTCHours(0, 0, 0, 0)
  return new Date(local.getTime() - BALI_OFFSET)
}

/** The first instant a time choice keeps, or `null` for any time. */
export function sinceOf(choice: string, now: Date): Date | null {
  if (choice === 'today') return startOfBaliDay(now)
  if (choice === '7d') return new Date(now.getTime() - 7 * DAY)
  if (choice === '30d') return new Date(now.getTime() - 30 * DAY)
  return null
}

/** The `where` the page's address carries (`where[and][0][_status][equals]=draft`), as an object. */
export function whereOf(params: Params | null | undefined): Where | null {
  if (!params) return null
  const root: Where = {}
  let found = false
  for (const [key, raw] of Object.entries(params)) {
    if (!key.startsWith('where[')) continue
    const value = Array.isArray(raw) ? raw[0] : raw
    if (typeof value !== 'string') continue
    const path = key
      .slice('where'.length)
      .match(/\[([^\]]*)\]/g)
      ?.map((part) => part.slice(1, -1))
    if (!path || path.length === 0) continue
    let node: Record<string, unknown> = root
    path.forEach((part, i) => {
      if (i === path.length - 1) {
        node[part] = value
        return
      }
      const next = node[part]
      node[part] = next !== null && typeof next === 'object' ? next : {}
      node = node[part] as Record<string, unknown>
    })
    found = true
  }
  return found ? root : null
}

/** The `and`/`or`-free constraints of a `where`: its `and` list's members, or itself. */
function constraintsOf(where: Where | null): Where[] {
  if (!where) return []
  const and = where.and
  if (and && typeof and === 'object') return Object.values(and as Record<string, Where>)
  return [where]
}

const unset = (filter: QuickFilter) => (filter.type === 'time' ? 'any' : 'all')

/** Which choice each row has on in the page's `where`; anything else in it is left alone. */
export function currentSelection(
  where: Where | null,
  filters: readonly QuickFilter[],
  now: Date,
): Selection {
  const selection: Record<string, string> = {}
  for (const filter of filters) selection[fieldOf(filter)] = unset(filter)
  for (const constraint of constraintsOf(where)) {
    for (const filter of filters) {
      const field = fieldOf(filter)
      const operators = constraint[field] as Record<string, unknown> | undefined
      if (!operators || typeof operators !== 'object') continue
      if (filter.type === 'time') {
        const since = operators.greater_than_equal
        if (typeof since !== 'string' || Number.isNaN(Date.parse(since))) continue
        // By the cut-off's age, so an address made yesterday still reads as the choice it was.
        const age = now.getTime() - Date.parse(since)
        selection[field] = age <= 2 * DAY ? 'today' : age <= 10 * DAY ? '7d' : '30d'
      } else if (operators.equals !== undefined) {
        selection[field] = String(operators.equals)
      }
    }
  }
  return selection
}

/** The constraints a selection means, in the rows' order. */
export function constraintsFor(
  selection: Selection,
  filters: readonly QuickFilter[],
  now: Date,
): Where[] {
  const and: Where[] = []
  for (const filter of filters) {
    const field = fieldOf(filter)
    const choice = selection[field] ?? unset(filter)
    if (choice === unset(filter)) continue
    if (filter.type === 'time') {
      const since = sinceOf(choice, now)
      if (since) and.push({ [field]: { greater_than_equal: since.toISOString() } })
    } else {
      and.push({ [field]: { equals: choice } })
    }
  }
  return and
}

/** `value` as the address's bracketed keys: `where[and][0][_status][equals]=draft`. */
function flatten(prefix: string, value: unknown, out: [string, string][]) {
  if (value !== null && typeof value === 'object') {
    for (const [key, inner] of Object.entries(value)) flatten(`${prefix}[${key}]`, inner, out)
  } else if (value !== undefined && value !== null) {
    out.push([prefix, String(value)])
  }
}

/**
 * The list's address with this selection on: the page's other parameters kept (the search, the
 * sort, the columns, the page size), back to the first page, any other filter replaced.
 */
export function hrefFor(
  path: string,
  params: Params | null | undefined,
  selection: Selection,
  filters: readonly QuickFilter[],
  now: Date,
): string {
  const pairs: [string, string][] = []
  for (const [key, raw] of Object.entries(params ?? {})) {
    if (key.startsWith('where[') || key === 'page') continue
    for (const value of Array.isArray(raw) ? raw : [raw]) {
      if (typeof value === 'string') pairs.push([key, value])
    }
  }
  const and = constraintsFor(selection, filters, now)
  if (and.length > 0) flatten('where', { and }, pairs)
  const query = pairs.map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
  return query.length > 0 ? `${path}?${query.join('&')}` : path
}
