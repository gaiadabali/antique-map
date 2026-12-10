import { describe, expect, it, vi } from 'vitest'

import type { ShopBlockVM } from '../../../server/shop/pages/blocks'
import { withListing } from './listing-page'

vi.mock('./page-blocks', () => ({ readShopPage: vi.fn() }))
vi.mock('./shop-blocks', () => ({ ShopBlocks: () => null }))

const block = (type: string, id = type) => ({ type, id }) as unknown as ShopBlockVM

describe('a listing page’s blocks', () => {
  it('keeps the listing where the editor placed it', () => {
    const blocks = [block('text'), block('shopListing'), block('faq')]
    expect(withListing(blocks, 'shopListing')).toBe(blocks)
  })

  it('draws the listing first when the editor removed its block', () => {
    expect(withListing([block('text')], 'articlesList').map((each) => each.type)).toEqual([
      'articlesList',
      'text',
    ])
  })
})
