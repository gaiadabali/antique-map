/**
 * Staging's rehearsal products removed on a real, pushed Postgres (`./rehearsal`): a `REH-` product
 * with stock rows is deleted with them; one an order was sold with stays, retired; any other
 * product is not touched. A second run finds nothing more to do.
 */
import { getPayload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { makeOrder, makeProduct } from '../../collections/stock-levels/shop.test-support'
import { server, startStaffStack, type StaffStack } from '../../db/staff-stack.test-support'
import { removeRehearsalProducts } from './rehearsal'

describe.skipIf(!server)('removing the rehearsal products, on a real database', () => {
  let stack: StaffStack

  beforeAll(async () => {
    stack = await startStaffStack('cms_rehearsal_test', (config, key) =>
      getPayload({ config, key }),
    )
  }, 180_000)
  afterAll(() => stack?.stop(), 60_000)

  const exists = async (id: number) =>
    (
      await stack.payload.find({
        collection: 'products',
        where: { id: { equals: id } },
        depth: 0,
        draft: true,
      })
    ).totalDocs === 1

  it('deletes an unsold rehearsal product with its stock, keeps a sold one and every other', async () => {
    const [store] = stack.stores
    const unsold = await makeProduct(stack.payload, 'REH-104-A', ['REH-104-A-1'])
    const sold = await makeProduct(stack.payload, 'REH-104-B', ['REH-104-B-1'])
    const real = await makeProduct(stack.payload, 'OEI-REAL', ['OEI-REAL-1'])
    for (const [product, variantSku] of [
      [unsold, 'REH-104-A-1'],
      [real, 'OEI-REAL-1'],
    ] as const) {
      await stack.payload.create({
        collection: 'stock-levels',
        data: { store: store.id, product: product.id, variantSku, quantity: 2 },
      })
    }
    await makeOrder(stack.payload, { store: store.id, product: sold.id, qty: 1 })

    const report = await removeRehearsalProducts(stack.payload, undefined)
    expect(report.removed).toBe(1)
    expect(report.kept.retired + report.kept.alreadyRetired).toBe(1)
    expect(await exists(unsold.id)).toBe(false)
    expect(await exists(sold.id)).toBe(true)
    expect(await exists(real.id)).toBe(true)
    const stock = await stack.payload.find({ collection: 'stock-levels', depth: 0, limit: 10 })
    expect(stock.docs.map((row) => (row as { variantSku?: string }).variantSku)).toEqual([
      'OEI-REAL-1',
    ])
    const kept = (await stack.payload.findByID({
      collection: 'products',
      id: sold.id,
      depth: 0,
      draft: true,
    })) as { _status?: string; variants?: { active?: boolean }[] }
    expect(kept._status).toBe('draft')
    expect(kept.variants?.every((variant) => variant.active === false)).toBe(true)

    const again = await removeRehearsalProducts(stack.payload, undefined)
    expect(again).toEqual({ removed: 0, kept: { retired: 0, alreadyRetired: 1 } })
  }, 120_000)
})
