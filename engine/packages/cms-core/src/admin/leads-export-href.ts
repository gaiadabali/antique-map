/**
 * The address of the leads' spreadsheet (`GET /api/leads/export`, `../collections/leads/export`)
 * for what the leads list shows: the kind and the status a list filter (`?where[…]`) picks, so the
 * file holds the rows on screen. Payload's list may hand its search params raw
 * (`where[or][0][and][0][kind][equals]`) or parsed into objects; both are read. Pure, for the list's
 * export link and its tests.
 */
type Params = Readonly<Record<string, unknown>> | null | undefined

/** Every `key[a][b]=value` a search-params object holds, raw or parsed. */
function flatten(params: unknown, prefix = ''): Array<[string, string]> {
  if (params === null || params === undefined) return []
  if (typeof params !== 'object') return [[prefix, String(params)]]
  if (Array.isArray(params)) {
    if (params.every((item) => item === null || typeof item !== 'object')) {
      return prefix === '' ? [] : [[prefix, params.map(String).join(',')]]
    }
    return params.flatMap((item, index) => flatten(item, `${prefix}[${index}]`))
  }
  return Object.entries(params as Record<string, unknown>).flatMap(([key, value]) =>
    flatten(value, prefix === '' ? key : `${prefix}[${key}]`),
  )
}

/** The value a list filter gives `field` with `equals`, if it gives one. */
function equalsOf(pairs: ReadonlyArray<[string, string]>, field: string): string | undefined {
  const pattern = new RegExp(`\\[${field}\\]\\[equals\\]$`)
  return pairs.find(
    ([key, value]) => key.startsWith('where') && pattern.test(key) && value !== '',
  )?.[1]
}

/** The kind and the status the list's filter picks, to start the export form with. */
export function listFilter(searchParams: Params): { kind?: string; status?: string } {
  const pairs = flatten(searchParams)
  const kind = equalsOf(pairs, 'kind')
  const status = equalsOf(pairs, 'status')
  return { ...(kind ? { kind } : {}), ...(status ? { status } : {}) }
}

/** The export address for a list address's search params; `site` narrows today's one CMS to its site. */
export function leadsExportHref(searchParams: Params, site?: string): string {
  const query = new globalThis.URLSearchParams()
  if (site) query.set('site', site)
  const { kind, status } = listFilter(searchParams)
  if (kind) query.set('kind', kind)
  if (status) query.set('status', status)
  const search = query.toString()
  return search === '' ? '/api/leads/export' : `/api/leads/export?${search}`
}
