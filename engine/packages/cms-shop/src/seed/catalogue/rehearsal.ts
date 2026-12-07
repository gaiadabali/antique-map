/**
 * Staging's rehearsal products (TASKS.md 10.4: SKU `REH-…`, "Not for sale"), made by the timed
 * admin runs: test records nobody should meet, in the shop or in the admin. Removed on a publishing
 * catalogue run: each one's stock rows first (a stock row points at its product with a NOT NULL
 * key, `../../collections/products/still-used`), then the product. A rehearsal product an order
 * was sold with stays as the record of that sale, retired instead — unpublished, its variants off
 * sale (`./retire`). A database without any (local, a fresh one) reports none.
 */
import type { Payload, RequestContext } from 'payload'

import { reqOf } from '../req'
import { retireMockProducts, type RetireReport } from './retire'

export type RehearsalReport = {
  /** Rehearsal products deleted by this run, with their stock rows. */
  removed: number
  /** Rehearsal products an order was sold with: kept, and retired. */
  kept: RetireReport
}

const REHEARSAL_SKU = 'REH-'

export async function removeRehearsalProducts(
  payload: Payload,
  context: RequestContext | undefined,
): Promise<RehearsalReport> {
  const req = reqOf(payload, 'en', context)
  const { docs } = await payload.find({
    collection: 'products',
    overrideAccess: true,
    req,
    depth: 0,
    limit: 1000,
    pagination: false,
    where: { sku: { like: REHEARSAL_SKU } },
    select: { sku: true },
  })
  const products = (docs as unknown as { id: number; sku?: string }[]).filter((doc) =>
    (doc.sku ?? '').startsWith(REHEARSAL_SKU),
  )
  let removed = 0
  const sold: string[] = []
  for (const product of products) {
    const orders = await payload.count({
      collection: 'orders',
      overrideAccess: true,
      req,
      where: { 'lines.product': { equals: product.id } },
    })
    if (orders.totalDocs > 0) {
      sold.push(product.sku as string)
      continue
    }
    await payload.delete({
      collection: 'stock-levels',
      overrideAccess: true,
      req,
      where: { product: { equals: product.id } },
    })
    await payload.delete({ collection: 'products', id: product.id, overrideAccess: true, req })
    removed += 1
  }
  const kept =
    sold.length === 0
      ? { retired: 0, alreadyRetired: 0 }
      : await retireMockProducts(payload, sold, context)
  return { removed, kept }
}
