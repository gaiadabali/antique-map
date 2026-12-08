/** A product page's recommendations (`./recommendations`): its category first, then the newest. */
import { describe, expect, it, vi } from 'vitest'

vi.mock('server-only', () => ({}))
vi.mock('@engine/cms/instance', () => ({ cms: vi.fn() }))
vi.mock('next/cache', () => ({ cacheLife: vi.fn(), cacheTag: vi.fn() }))

const { pickRecommendations, RECOMMENDATIONS } = await import('./recommendations')

const card = (slug: string) => ({ id: slug.length, name: slug, slug, price: 1, image: null })

describe('pickRecommendations', () => {
  it('takes the category’s first, then the newest, never the product itself nor twice', () => {
    const picks = pickRecommendations(
      'this',
      [card('this'), card('same-a'), card('same-b')],
      [card('new-a'), card('same-a'), card('this'), card('new-b')],
    )
    expect(picks.map((p) => p.slug)).toEqual(['same-a', 'same-b', 'new-a', 'new-b'])
  })

  it('stops at the rail’s size', () => {
    const many = Array.from({ length: 10 }, (_, i) => card(`p${i}`))
    expect(pickRecommendations('x', many, many)).toHaveLength(RECOMMENDATIONS)
  })

  it('is empty when the shop holds nothing else', () => {
    expect(pickRecommendations('only', [card('only')], [card('only')])).toEqual([])
  })
})
