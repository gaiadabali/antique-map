/** The client preview's best sellers: seven products the shop shows, never a draft. */
import { describe, expect, it, vi } from 'vitest'

import type { Doc, Step } from './shared'

const docs: Doc[] = []
vi.mock('./shared', () => ({
  allOf: async () => docs,
  writeOf: () => ({}),
  idOf: () => null,
  sameIds: () => true,
}))

import { BEST_SELLER_COUNT, seedBestSellers } from './catalogue'

const updates: Array<{ id: number; data: Record<string, unknown> }> = []
const step = {
  payload: {
    update: async (args: { id: number; data: Record<string, unknown> }) => {
      updates.push({ id: args.id, data: args.data })
    },
  },
} as unknown as Step

const picked = () =>
  updates
    .filter((u) => u.data.bestSeller === true)
    .map((u) => u.id)
    .sort((a, b) => a - b)

describe('seedBestSellers', () => {
  it('skips drafts: the mock shop’s retired products never take a place', async () => {
    docs.length = 0
    updates.length = 0
    // Drafts first by id, named after Bali, as the mock shop's are.
    for (let id = 1; id <= 6; id += 1) {
      docs.push({ id, name: `Bali card set ${id}`, _status: 'draft' })
    }
    docs.push({
      id: 50,
      slug: 'map-of-bali-island-1724',
      name: 'Map of Bali',
      _status: 'published',
    })
    for (let id = 60; id <= 70; id += 1) {
      docs.push({ id, name: `Bali print ${id}`, _status: 'published' })
    }
    const report = await seedBestSellers(step)
    expect(report.count).toBe(BEST_SELLER_COUNT)
    expect(picked()).toEqual([50, 60, 61, 62, 63, 64, 65])
  })

  it('clears the flag a draft carries from an earlier run', async () => {
    docs.length = 0
    updates.length = 0
    docs.push(
      { id: 1, name: 'Bali card set', _status: 'draft', bestSeller: true },
      { id: 2, slug: 'map-of-bali-island-1724', name: 'Map of Bali', _status: 'published' },
    )
    await seedBestSellers(step)
    expect(updates).toContainEqual({ id: 1, data: { bestSeller: false } })
    expect(updates).toContainEqual({ id: 2, data: { bestSeller: true } })
  })
})
