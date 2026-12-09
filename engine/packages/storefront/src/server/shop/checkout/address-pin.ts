/**
 * The checkout's address search (the owner's feedback of 2026-12-08: the buyer gives an address or
 * a Google Maps link, never coordinates). The typed address is asked of Google's geocoder, in
 * Indonesia only (`components=country:ID`), with `GOOGLE_MAPS_SERVER_KEY` — the store editor's
 * search's call (`./geocode-search`), on the checkout geocoder's own 30-a-minute limiter, so a
 * visitor cannot run up the bill. The first place inside Indonesia becomes the delivery pin and
 * its formatted address is shown back; the pin is validated again by the order (`createOrder`).
 *
 * Without the key the address is asked of OpenStreetMap instead (`./osm-pin`, the owner,
 * 2026-12-09), on the same limiter; the answer names its `source`, so the form can credit OSM.
 */
import { isInIndonesia } from '@engine/cms-shop/orders'
import { limiters } from '@engine/site/limits'

import { fetchGeocodeJson } from './geocode'
import { candidatesOf, MAX_QUERY_LENGTH } from './geocode-search'
import { osmPin, type OsmDeps } from './osm-pin'

export type AddressPinAnswer =
  | {
      readonly ok: true
      readonly lat: number
      readonly lng: number
      readonly address: string
      readonly source: 'google' | 'osm'
    }
  | {
      readonly ok: false
      readonly status: 400 | 429
      readonly reason: 'invalid' | 'not-found' | 'limited'
    }

export type AddressPinDeps = {
  /** The caller's address, for the rate limit. */
  readonly address: string | null
  /** `GOOGLE_MAPS_SERVER_KEY`; absent in dev and CI, where OpenStreetMap is asked. */
  readonly serverKey: string | null
  /** Injectable for the tests; the real one is `fetchGeocodeJson`. */
  readonly fetchJson?: (url: string) => Promise<{ status: number; body: unknown }>
  /** Injectable for the tests: the OpenStreetMap search. */
  readonly osm?: OsmDeps
}

/** The pin for a typed address, or why there is none. Never throws on visitor input. */
export async function addressPin(query: unknown, deps: AddressPinDeps): Promise<AddressPinAnswer> {
  const text = typeof query === 'string' ? query.trim() : ''
  if (text.length < 3 || text.length > MAX_QUERY_LENGTH) {
    return { ok: false, status: 400, reason: 'invalid' }
  }
  if (limiters.geocode.hit(deps.address ?? 'unknown') > 0) {
    return { ok: false, status: 429, reason: 'limited' }
  }
  if (deps.serverKey === null) {
    try {
      const found = await osmPin(text, deps.osm)
      if (!found) return { ok: false, status: 400, reason: 'not-found' }
      return { ok: true, lat: found.lat, lng: found.lng, address: found.label, source: 'osm' }
    } catch {
      return { ok: false, status: 400, reason: 'not-found' }
    }
  }
  const url =
    'https://maps.googleapis.com/maps/api/geocode/json' +
    `?address=${encodeURIComponent(text)}&components=country:ID&region=id` +
    `&key=${encodeURIComponent(deps.serverKey)}`
  try {
    const { status, body } = await (deps.fetchJson ?? fetchGeocodeJson)(url)
    const found =
      status === 200 ? candidatesOf(body).find((each) => isInIndonesia(each.lat, each.lng)) : null
    if (!found) return { ok: false, status: 400, reason: 'not-found' }
    return { ok: true, lat: found.lat, lng: found.lng, address: found.label, source: 'google' }
  } catch {
    // A timeout or a refused upstream reads as "not found": the buyer can still paste a link.
    return { ok: false, status: 400, reason: 'not-found' }
  }
}
