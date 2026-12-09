import { describe, expect, it } from 'vitest'

import { excerptAround, markParts, matcherOf, searchHit } from './search-hits'

const about =
  'This autochrome portrait by Franklin Price Knott captures a nine-year-old Balinese dancer in elaborate traditional attire, crowned with an ornate gold-colored headdress.'

describe('markParts', () => {
  it('marks every match, case-folded, keeping the text as written', () => {
    expect(markParts('Bali and bali', 'BALI')).toEqual([
      { text: 'Bali', mark: true },
      { text: ' and ', mark: false },
      { text: 'bali', mark: true },
    ])
  })

  it('treats the words as a literal phrase, never a pattern', () => {
    expect(markParts('a (b) c', '(b)')).toEqual([
      { text: 'a ', mark: false },
      { text: '(b)', mark: true },
      { text: ' c', mark: false },
    ])
    expect(markParts('abc', '.*')).toEqual([{ text: 'abc', mark: false }])
  })

  it('leaves a text with no match, or no words, whole', () => {
    expect(markParts('Java', 'bali')).toEqual([{ text: 'Java', mark: false }])
    expect(markParts('Java', '  ')).toEqual([{ text: 'Java', mark: false }])
    expect(matcherOf('  ')).toBeNull()
  })
})

describe('excerptAround', () => {
  it('shows the words around the first match, cut at word ends, with … where cut', () => {
    const excerpt = excerptAround(about, 'balinese', 30)!
    expect(excerpt.startsWith('…')).toBe(true)
    expect(excerpt.endsWith('…')).toBe(true)
    expect(excerpt).toContain('Balinese dancer')
    // Never through a word.
    const inner = excerpt.slice(1, -1)
    expect(about).toContain(inner)
    expect(about.charAt(about.indexOf(inner) - 1)).toBe(' ')
  })

  it('has no … at a text’s own start or end', () => {
    expect(excerptAround('Bali at dawn', 'bali')).toBe('Bali at dawn')
  })

  it('answers null when the text does not hold the words', () => {
    expect(excerptAround(about, 'lombok')).toBeNull()
  })
})

describe('searchHit', () => {
  const match = { id: 1, name: 'Balinese Dancer Photograph', description: about, sku: 'OEI-1927' }

  it('says nothing more when the name matched', () => {
    expect(searchHit('dancer', match)).toEqual({ excerpt: null, sku: null })
  })

  it('gives an excerpt when only the description matched', () => {
    const hit = searchHit('autochrome', match)
    expect(hit.sku).toBeNull()
    expect(hit.excerpt).toContain('autochrome portrait')
  })

  it('gives the SKU when only it matched', () => {
    expect(searchHit('oei-19', match)).toEqual({ excerpt: null, sku: 'OEI-1927' })
  })
})
