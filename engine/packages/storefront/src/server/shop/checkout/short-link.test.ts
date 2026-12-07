/**
 * A phone's Google Maps short link (`./short-link`) followed to its long link, Google's hosts only,
 * and the long link read into a pin (`./geocode`'s `parseMapsLink`, the place's own `!3d…!4d…`
 * first).
 */
import { describe, expect, it } from 'vitest'

import { parseMapsLink } from './geocode'
import { resolveShortLink, shortLinkOf, type Hop } from './short-link'

const LONG =
  'https://www.google.com/maps/place/Villa+Example/@-8.6500000,115.1300000,17z/data=!3m1!4b1!4m6!3m5!1s0x0:0x0!8m2!3d-8.6512345!4d115.1323456'

/** A hop that answers from a table of redirects, recording what it was asked. */
function hops(table: Record<string, string | null>): { hop: Hop; asked: string[] } {
  const asked: string[] = []
  return {
    asked,
    hop: async (url) => {
      asked.push(url)
      return table[url] ?? null
    },
  }
}

describe('shortLinkOf', () => {
  it('knows the Maps app’s short links and nothing else', () => {
    expect(shortLinkOf('https://maps.app.goo.gl/AbC123')?.hostname).toBe('maps.app.goo.gl')
    expect(shortLinkOf(' https://goo.gl/maps/XyZ ')?.hostname).toBe('goo.gl')
    for (const other of [
      'https://goo.gl/other',
      'http://maps.app.goo.gl/AbC123',
      'https://evil.example/maps',
      'not a link',
    ]) {
      expect(shortLinkOf(other), other).toBeNull()
    }
  })
})

describe('resolveShortLink', () => {
  it('follows a short link to Google’s long link, which reads as the place’s own pin', async () => {
    const { hop } = hops({ 'https://maps.app.goo.gl/AbC123': LONG })
    const long = await resolveShortLink('https://maps.app.goo.gl/AbC123', hop)
    expect(long).toBe(LONG)
    expect(parseMapsLink(long as string)).toEqual({ lat: -8.6512345, lng: 115.1323456 })
  })

  it('follows a short link through another short link, at most three hops', async () => {
    const { hop } = hops({
      'https://goo.gl/maps/XyZ': 'https://maps.app.goo.gl/AbC123',
      'https://maps.app.goo.gl/AbC123': LONG,
    })
    expect(await resolveShortLink('https://goo.gl/maps/XyZ', hop)).toBe(LONG)
    const loop = hops({
      'https://maps.app.goo.gl/A': 'https://maps.app.goo.gl/B',
      'https://maps.app.goo.gl/B': 'https://maps.app.goo.gl/A',
    })
    expect(await resolveShortLink('https://maps.app.goo.gl/A', loop.hop)).toBeNull()
    expect(loop.asked.length).toBe(3)
  })

  it('never follows a redirect off Google, and never fetches a link that is not a short one', async () => {
    const off = hops({ 'https://maps.app.goo.gl/AbC123': 'https://evil.example/?q=-8.6,115.2' })
    expect(await resolveShortLink('https://maps.app.goo.gl/AbC123', off.hop)).toBeNull()
    const none = hops({})
    expect(await resolveShortLink('https://evil.example/maps', none.hop)).toBeNull()
    expect(none.asked).toEqual([])
  })

  it('answers null when a hop fails or answers no redirect', async () => {
    const failing: Hop = async () => {
      throw new Error('timeout')
    }
    expect(await resolveShortLink('https://maps.app.goo.gl/AbC123', failing)).toBeNull()
    expect(await resolveShortLink('https://maps.app.goo.gl/AbC123', hops({}).hop)).toBeNull()
  })
})

describe('parseMapsLink', () => {
  it('takes the place’s own pin over where the map was centred', () => {
    expect(parseMapsLink(LONG)).toEqual({ lat: -8.6512345, lng: 115.1323456 })
    expect(parseMapsLink('https://www.google.com/maps/@-8.65,115.22,15z')).toEqual({
      lat: -8.65,
      lng: 115.22,
    })
  })
})
