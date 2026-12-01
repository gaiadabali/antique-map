/**
 * `GET /api/x/originals/{stockNumber}` — one published work, projected (TASKS.md 23.5.a), the
 * shop's "See the original": the same contract and reads as today's app (TASKS.md 25.4.b).
 */
import { originalsRoute } from '@engine/site/originals/route'

import { galleryOriginals } from '@engine/gallery-site/server/originals/reads'

const route = originalsRoute(galleryOriginals)

export async function GET(
  request: Request,
  { params }: RouteContext<'/api/x/originals/[stockNumber]'>,
): Promise<Response> {
  return route.byStockNumber(request, (await params).stockNumber)
}
