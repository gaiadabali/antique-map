/** Clean media file names: the random import token goes, a word stays, a work is never touched. */
import { describe, expect, it } from 'vitest'

import { cleanName, planCleanNames } from './clean-names'

describe('cleanName', () => {
  it('drops the random token before the extension', () => {
    expect(cleanName('balinese-dancer-photograph-c-1927-close-view.2jk-k80ad4jae.webp')).toBe(
      'balinese-dancer-photograph-c-1927-close-view.webp',
    )
    expect(cleanName('balinese-dancer-photograph-c-1927-mounted.1--63wpacpgrl.webp')).toBe(
      'balinese-dancer-photograph-c-1927-mounted.webp',
    )
    expect(cleanName('world-map-in-french-1752.187ymfsyqpsoq.webp')).toBe(
      'world-map-in-french-1752.webp',
    )
    expect(cleanName('star-fruit-1863.3yakq6tbcgh9a.webp')).toBe('star-fruit-1863.webp')
    expect(cleanName('exotic-bali-1930s-close-view.1amdu__p6nwmr.webp')).toBe(
      'exotic-bali-1930s-close-view.webp',
    )
  })

  it('leaves a clean name, or a word before the extension, alone', () => {
    expect(cleanName('golden-banana-fruit-1863.webp')).toBeNull()
    expect(cleanName('oei-bali-food-offerings-1940.png')).toBeNull()
    expect(cleanName('batik.close-view.webp')).toBeNull()
    expect(cleanName('map.1724-1725.jpg')).toBeNull()
    expect(cleanName('2-5.jpg')).toBeNull()
  })
})

describe('planCleanNames', () => {
  it('merges into the readable twin holding the same bytes', () => {
    const plan = planCleanNames([
      { id: 1, filename: 'star-fruit-1863.webp', subject: 'product', assetId: 'a' },
      { id: 2, filename: 'star-fruit-1863.3yakq6tbcgh9a.webp', subject: 'product', assetId: 'a' },
      { id: 3, filename: 'dancer-framed.webp', subject: 'product', assetId: 'b' },
      { id: 4, filename: 'dancer-framed.39o3cbcdri6yb.webp', subject: 'product', assetId: 'c' },
    ])
    expect(plan).toEqual([
      {
        id: 2,
        from: 'star-fruit-1863.3yakq6tbcgh9a.webp',
        to: 'star-fruit-1863.webp',
        mergeInto: 1,
      },
      { id: 4, from: 'dancer-framed.39o3cbcdri6yb.webp', to: 'dancer-framed-2.webp' },
    ])
  })

  it('renames without a clash, and never a work', () => {
    const plan = planCleanNames([
      { id: 1, filename: 'dancer-close-view.2jk-k80ad4jae.webp', subject: 'product' },
      { id: 2, filename: 'dancer-close-view.3s5lf8te20si5.webp', subject: 'product' },
      { id: 3, filename: 'dancer-framed.webp', subject: 'product' },
      { id: 4, filename: 'dancer-framed.39o3cbcdri6yb.webp', subject: 'product' },
      { id: 5, filename: 'old-map.187ymfsyqpsoq.webp', subject: 'work' },
    ])
    expect(plan).toEqual([
      { id: 1, from: 'dancer-close-view.2jk-k80ad4jae.webp', to: 'dancer-close-view.webp' },
      { id: 2, from: 'dancer-close-view.3s5lf8te20si5.webp', to: 'dancer-close-view-2.webp' },
      { id: 4, from: 'dancer-framed.39o3cbcdri6yb.webp', to: 'dancer-framed-2.webp' },
    ])
  })
})
