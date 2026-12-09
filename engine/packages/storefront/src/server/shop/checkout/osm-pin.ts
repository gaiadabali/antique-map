/**
 * The checkout's address search without a Google key (the owner, 2026-12-09): OpenStreetMap's
 * public Nominatim, in Indonesia only (`countrycodes=id`). Its usage policy is kept here:
 *
 * - at most one request a second from this process (`gap`, queued, never in parallel);
 * - an identifying User-Agent (`OSM_USER_AGENT`, else a neutral default) — nothing about the buyer;
 * - answers cached (in memory, a few hundred addresses), so the same address is asked once;
 * - the credit "© OpenStreetMap contributors" shown with the result (`source: 'osm'`, the form).
 *
 * OSM in Bali knows streets, villages and districts well but few house numbers, so a typed address
 * is asked as written, then without its house number, then without its first part (the street):
 * the pin falls on the street or the village — enough for the fee's distance bands, while the
 * courier reads the full address the buyer typed. Only the address is sent, never the buyer.
 */
import { isInIndonesia } from '@engine/cms-shop/orders'

import { fetchGeocodeJson } from './geocode'

export type OsmPlace = { readonly lat: number; readonly lng: number; readonly label: string }

export type OsmDeps = {
  /** Injectable for the tests: the URL and headers in, the status and parsed body out. */
  readonly fetchJson?: (
    url: string,
    headers: Record<string, string>,
  ) => Promise<{ status: number; body: unknown }>
  /** Injectable for the tests: waits `ms`. */
  readonly sleep?: (ms: number) => Promise<void>
}

const ENDPOINT = 'https://nominatim.openstreetmap.org/search'
const GAP_MS = 1100
const CACHE_SIZE = 300

const cache = new Map<string, OsmPlace | null>()
let queue: Promise<unknown> = Promise.resolve()
let lastCall = 0

const realSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

/** The ways one address is asked, most precise first, without repeats. */
export function osmQueries(text: string): string[] {
  const asTyped = text.replace(/\s+/g, ' ').trim()
  const noNumber = asTyped
    .replace(/\b(no|nomor|nomer)\.?\s*\d+[a-z]?\b/gi, '')
    .replace(/\s+,/g, ',')
    .replace(/,\s*,/g, ',')
    .replace(/\s+/g, ' ')
    .trim()
  const parts = noNumber.split(',').map((part) => part.trim())
  const noStreet = parts.length > 2 ? parts.slice(1).join(', ') : ''
  return [...new Set([asTyped, noNumber, noStreet].filter((each) => each.length >= 3))]
}

/** Nominatim's answer as places inside Indonesia. */
export function osmPlacesOf(body: unknown): OsmPlace[] {
  if (!Array.isArray(body)) return []
  const out: OsmPlace[] = []
  for (const each of body as { lat?: unknown; lon?: unknown; display_name?: unknown }[]) {
    const lat = Number(each?.lat)
    const lng = Number(each?.lon)
    const label = each?.display_name
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || typeof label !== 'string') continue
    if (!isInIndonesia(lat, lng)) continue
    out.push({ lat, lng, label: label.slice(0, 300) })
  }
  return out
}

/** One request, after the previous one and at least `GAP_MS` after it began. */
function paced<T>(call: () => Promise<T>, sleep: (ms: number) => Promise<void>): Promise<T> {
  const run = queue.then(async () => {
    const wait = lastCall + GAP_MS - Date.now()
    if (wait > 0) await sleep(wait)
    lastCall = Date.now()
    return call()
  })
  queue = run.catch(() => undefined)
  return run
}

/** The first place OSM finds for the address, or `null`. Throws only if every call failed. */
export async function osmPin(text: string, deps: OsmDeps = {}): Promise<OsmPlace | null> {
  const key = text.replace(/\s+/g, ' ').trim().toLowerCase()
  if (cache.has(key)) return cache.get(key) ?? null
  const headers = {
    'user-agent': process.env.OSM_USER_AGENT || 'storefront-checkout/1.0',
    'accept-language': 'id,en',
  }
  const fetchJson =
    deps.fetchJson ?? ((url: string, h: Record<string, string>) => fetchGeocodeJson(url, fetch, h))
  let failures = 0
  const queries = osmQueries(text)
  for (const query of queries) {
    const url = `${ENDPOINT}?q=${encodeURIComponent(query)}&format=jsonv2&countrycodes=id&limit=3`
    try {
      const { status, body } = await paced(() => fetchJson(url, headers), deps.sleep ?? realSleep)
      const [found] = status === 200 ? osmPlacesOf(body) : []
      if (found) return remember(key, found)
    } catch {
      failures += 1
    }
  }
  if (failures === queries.length) throw new Error('OpenStreetMap did not answer')
  return remember(key, null)
}

function remember(key: string, place: OsmPlace | null): OsmPlace | null {
  if (cache.size >= CACHE_SIZE) cache.delete(cache.keys().next().value as string)
  cache.set(key, place)
  return place
}

/** For the tests: forget the cache and the pace. */
export function resetOsm(): void {
  cache.clear()
  queue = Promise.resolve()
  lastCall = 0
}
