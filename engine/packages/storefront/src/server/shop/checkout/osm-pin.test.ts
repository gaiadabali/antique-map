/**
 * The OpenStreetMap address search (the owner, 2026-12-09): the address as typed, then without its
 * house number, then without its street; places outside Indonesia ignored; one request a second;
 * an identifying User-Agent; the same address asked once.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'

import { osmPin, osmPlacesOf, osmQueries, resetOsm } from './osm-pin'

afterEach(() => resetOsm())

const UBUD = { lat: '-8.5069', lon: '115.2625', display_name: 'Ubud, Gianyar, Bali, Indonesia' }

describe('osmQueries', () => {
  it('tries as typed, without the house number, then without the street', () => {
    expect(osmQueries('Jl. Raya Mas No.111, Ubud, Gianyar, Bali')).toEqual([
      'Jl. Raya Mas No.111, Ubud, Gianyar, Bali',
      'Jl. Raya Mas, Ubud, Gianyar, Bali',
      'Ubud, Gianyar, Bali',
    ])
  })

  it('does not repeat itself for a short address', () => {
    expect(osmQueries('Ubud, Bali')).toEqual(['Ubud, Bali'])
  })
})

describe('osmPlacesOf', () => {
  it('keeps places inside Indonesia with a pin and a name', () => {
    const sydney = { lat: '-33.86', lon: '151.21', display_name: 'Sydney' }
    expect(osmPlacesOf([sydney, UBUD, { lat: 'x' }])).toEqual([
      { lat: -8.5069, lng: 115.2625, label: 'Ubud, Gianyar, Bali, Indonesia' },
    ])
    expect(osmPlacesOf({ error: 'nope' })).toEqual([])
  })
})

describe('osmPin', () => {
  it('falls back until a place is found, paced a second apart, with a User-Agent', async () => {
    const urls: string[] = []
    const fetchJson = vi.fn(async (url: string, headers: Record<string, string>) => {
      urls.push(url)
      expect(headers['user-agent']).toMatch(/\S/)
      return { status: 200, body: urls.length < 2 ? [] : [UBUD] }
    })
    const waits: number[] = []
    const sleep = async (ms: number) => void waits.push(ms)
    const found = await osmPin('Jl. Raya Mas No.111, Ubud, Gianyar, Bali', { fetchJson, sleep })
    expect(found).toMatchObject({ lat: -8.5069, lng: 115.2625 })
    expect(urls).toHaveLength(2)
    expect(urls[0]).toContain('countrycodes=id')
    expect(decodeURIComponent(urls[1]!)).toContain('q=Jl. Raya Mas, Ubud, Gianyar, Bali')
    expect(waits.length).toBeGreaterThan(0)
  })

  it('asks the same address once', async () => {
    const fetchJson = vi.fn(async () => ({ status: 200, body: [UBUD] }))
    const sleep = async () => undefined
    await osmPin('Ubud, Bali', { fetchJson, sleep })
    await osmPin('  ubud,   bali ', { fetchJson, sleep })
    expect(fetchJson).toHaveBeenCalledTimes(1)
  })

  it('finds nothing as null, and every call failing as an error', async () => {
    const sleep = async () => undefined
    const none = vi.fn(async () => ({ status: 200, body: [] }))
    expect(await osmPin('Nowhere road, Bali', { fetchJson: none, sleep })).toBeNull()
    const down = vi.fn(async () => {
      throw new Error('timeout')
    })
    await expect(osmPin('Elsewhere road, Bali', { fetchJson: down, sleep })).rejects.toThrow()
  })
})
