/**
 * The share preview's card (the owner's request, 2026-12-08): the record's own sharing words and
 * picture where set, else what the storefront's metadata takes in their place.
 */
import { describe, expect, it } from 'vitest'

import { clip, keywordChecks, shareCardOf, type FormValues } from './share-preview-model'

const PRODUCT = {
  title: 'seo.title',
  description: 'seo.description',
  image: 'seo.image',
  fallbackTitle: 'name',
  fallbackDescription: 'description',
  fallbackImage: 'images.0.image',
}
const PAGE = {
  title: 'seo.title',
  description: 'seo.description',
  image: 'seo.image',
  fallbackTitle: 'title',
}

const form = (values: Record<string, unknown>): FormValues =>
  Object.fromEntries(Object.entries(values).map(([path, value]) => [path, { value }]))

describe('a product’s share card', () => {
  it('takes the sharing fields where set', () => {
    const card = shareCardOf(
      form({
        name: 'Balinese Dancer',
        description: 'A portrait.',
        'images.0.image': 7,
        'seo.title': 'Dancer print',
        'seo.description': 'Museum-grade print.',
        'seo.image': 12,
      }),
      PRODUCT,
    )
    expect(card).toEqual({
      title: 'Dancer print',
      description: 'Museum-grade print.',
      imageId: 12,
      fallback: { title: false, description: false, image: false },
    })
  })

  it('stands in the name, description and first photo when they are empty', () => {
    const card = shareCardOf(
      form({ name: 'Balinese Dancer', description: ' A portrait. ', 'images.0.image': { id: 7 } }),
      PRODUCT,
    )
    expect(card).toEqual({
      title: 'Balinese Dancer',
      description: 'A portrait.',
      imageId: 7,
      fallback: { title: true, description: true, image: true },
    })
  })

  it('has no picture — the site’s card — without a photo', () => {
    expect(shareCardOf(form({ name: 'X' }), PRODUCT).imageId).toBeNull()
  })
})

describe('a page’s share card', () => {
  it('stands in the first section’s first paragraph and picture', () => {
    const card = shareCardOf(
      form({
        title: 'About us',
        'layout.1.body': 'Second section.',
        'layout.0.lede': 'First words.\n\nMore words.',
        'layout.2.image': 30,
        'layout.0.title': 'Hero',
      }),
      PAGE,
    )
    expect(card.title).toBe('About us')
    expect(card.description).toBe('First words.')
    expect(card.imageId).toBe(30)
  })
})

describe('clip', () => {
  it('cuts at the last space before the limit, with an ellipsis', () => {
    expect(clip('short', 10)).toBe('short')
    expect(clip('one two three four', 10)).toBe('one two…')
  })
})

describe('the focus keyword', () => {
  const state = form({
    'seo.focusKeyword': 'Bali Map',
    slug: 'old-bali-map-print',
  })

  it('is checked in the shared title, description and address, case and accents aside', () => {
    expect(
      keywordChecks(
        state,
        { title: 'An old BALI map', description: 'A print.' },
        'seo.focusKeyword',
        'slug',
      ),
    ).toEqual([
      { part: 'title', found: true },
      { part: 'description', found: false },
      { part: 'address', found: true },
    ])
    expect(
      keywordChecks(
        form({ 'seo.focusKeyword': 'café' }),
        { title: 'Cafe prints', description: '' },
        'seo.focusKeyword',
        'slug',
      )[0],
    ).toEqual({ part: 'title', found: true })
  })

  it('checks nothing without a keyword', () => {
    expect(
      keywordChecks(form({}), { title: 'x', description: 'y' }, 'seo.focusKeyword', 'slug'),
    ).toEqual([])
  })
})
