/**
 * The checkout's address search (the owner's feedback of 2026-12-08): no key, no call; a short or
 * long query refused before the limiter; Google's first place inside Indonesia becomes the pin;
 * nothing in Indonesia, a bad answer or a failed call is "not found".
 */
import { afterEach, describe, expect, it, vi } from 'vitest'

import { limiters } from '@engine/site/limits'

import { addressPin } from './address-pin'

afterEach(() => {
  limiters.geocode.reset()
})

const place = (label: string, lat: number, lng: number) => ({
  formatted_address: label,
  geometry: { location: { lat, lng } },
})

const deps = (fetchJson?: (url: string) => Promise<{ status: number; body: unknown }>) => ({
  address: '203.0.113.9',
  serverKey: 'k',
  ...(fetchJson ? { fetchJson } : {}),
})

describe('addressPin', () => {
  it('without a key says so, and calls nothing', async () => {
    const fetchJson = vi.fn()
    const answer = await addressPin('Jl. Gambuh 17, Denpasar', {
      address: null,
      serverKey: null,
      fetchJson,
    })
    expect(answer).toEqual({ ok: false, status: 400, reason: 'keyless' })
    expect(fetchJson).not.toHaveBeenCalled()
  })

  it('refuses an empty, a one-letter or an overlong address without calling out', async () => {
    const fetchJson = vi.fn()
    for (const query of ['', '  a ', 'x'.repeat(201), 42]) {
      expect(await addressPin(query, deps(fetchJson))).toMatchObject({ reason: 'invalid' })
    }
    expect(fetchJson).not.toHaveBeenCalled()
  })

  it('asks Google in Indonesia only, and takes the first place inside Indonesia', async () => {
    const fetchJson = vi.fn(async () => ({
      status: 200,
      body: {
        results: [
          place('Somewhere abroad', -33.86, 151.21),
          place('Jl. Gambuh No.17, Denpasar, Bali', -8.6346, 115.2005),
        ],
      },
    }))
    const answer = await addressPin('Jl. Gambuh 17', deps(fetchJson))
    expect(answer).toEqual({
      ok: true,
      lat: -8.6346,
      lng: 115.2005,
      address: 'Jl. Gambuh No.17, Denpasar, Bali',
    })
    const url = String((fetchJson.mock.calls as unknown as string[][])[0]?.[0])
    expect(url).toContain('components=country:ID')
    expect(url).toContain(`address=${encodeURIComponent('Jl. Gambuh 17')}`)
  })

  it('reads nothing found, a refused answer and a failed call as not found', async () => {
    const empty = vi.fn(async () => ({ status: 200, body: { results: [] } }))
    expect(await addressPin('Nowhere road', deps(empty))).toMatchObject({ reason: 'not-found' })
    const refused = vi.fn(async () => ({ status: 403, body: {} }))
    expect(await addressPin('Nowhere road', deps(refused))).toMatchObject({ reason: 'not-found' })
    const failed = vi.fn(async () => {
      throw new Error('timeout')
    })
    expect(await addressPin('Nowhere road', deps(failed))).toMatchObject({ reason: 'not-found' })
  })

  it('shares the checkout geocoder’s limiter', async () => {
    const fetchJson = vi.fn(async () => ({ status: 200, body: { results: [] } }))
    let last = await addressPin('Ubud', deps(fetchJson))
    for (let i = 0; i < 40; i += 1) last = await addressPin('Ubud', deps(fetchJson))
    expect(last).toEqual({ ok: false, status: 429, reason: 'limited' })
  })
})
