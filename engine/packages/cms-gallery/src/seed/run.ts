/**
 * The gallery's seed layers (DATA.md §2, §5; PLAN-V2 §4.4; TASKS.md 25.5), one call each —
 * `seedGalleryLayer`, against the gallery's own database:
 *
 * - `vocabulary` — places, grades, subjects, makers and the gallery's settings (`./vocabulary/seed`);
 * - `gallery-sample` / `gallery-full` — the crawl (`./gallery/layer`): the vocabulary first (the
 *   import matches against it), then the antiques file through the gallery's import
 *   (`../import`), its photographs uploaded to the media storage the config names (the gallery's
 *   bucket, or local disk without one), the review marks carried into `legacy.categories`, and the
 *   same photographs filed as `legacy` masters in the private bucket (`./gallery/masters`);
 * - `pictures` — the web sizes of every picture not yet `ready` (`@engine/cms-core/seed/derivatives`).
 *
 * Every write is the importer's or a key-matched upsert, so seeding twice is a no-op. Today's one
 * CMS runs the same crawl and vocabulary rows from here (`@engine/cms/seed`) until phase 26.
 */
import type { ImportKind, ImportReport } from '@engine/cms-core/import/types'
import { derivePending, type DerivativesReport } from '@engine/cms-core/seed/derivatives'
import type { Payload, RequestContext } from 'payload'

import { runGalleryImportFile } from '../import'
import { carryMarks, fullLayer, sampleLayer } from './gallery/layer'
import { seedMasters, type MastersReport } from './gallery/masters'
import { seedGalleryVocabulary, type GalleryVocabularyReport } from './vocabulary/seed'

export const GALLERY_SEED_LAYERS = [
  'vocabulary',
  'gallery-sample',
  'gallery-full',
  'pictures',
] as const
export type GallerySeedLayer = (typeof GALLERY_SEED_LAYERS)[number]

/** The whole seed, as a workstation and CI want it: the sample (vocabulary first), then its sizes. */
export const GALLERY_SEED_ALL: readonly GallerySeedLayer[] = ['gallery-sample', 'pictures']

export type GallerySeedOptions = {
  readonly payload: Payload
  readonly dryRun?: boolean
  readonly publish?: boolean
  /** The CLI's cache collector context (`@engine/cms-core/import/cli-cache`). */
  readonly context?: RequestContext
}

export type GallerySeedRun = {
  readonly layer: GallerySeedLayer
  readonly vocabulary?: GalleryVocabularyReport
  readonly imports: readonly ImportReport[]
  /** The works whose `legacy.categories` now carry the review marks and old categories. */
  readonly marked?: number
  readonly masters?: MastersReport
  readonly pictures?: DerivativesReport
}

export async function seedGalleryLayer(
  layer: GallerySeedLayer,
  options: GallerySeedOptions,
): Promise<GallerySeedRun> {
  const { payload, dryRun = false, publish = false, context } = options
  if (layer === 'pictures') {
    if (dryRun) return { layer, imports: [] }
    return { layer, imports: [], pictures: await derivePending(payload, context) }
  }

  // A dry run publishes nothing; the gallery reads published vocabulary only.
  const vocabulary = await seedGalleryVocabulary(payload, context, { publish: publish && !dryRun })
  if (layer === 'vocabulary') return { layer, vocabulary, imports: [] }

  const crawl = layer === 'gallery-sample' ? sampleLayer() : fullLayer()
  const report = await runGalleryImportFile('antiques' as ImportKind, crawl.name, crawl.bytes, {
    payload,
    runner: 'seed',
    dryRun,
    publish,
    context,
  })
  if (dryRun) return { layer, vocabulary, imports: [report] }
  const marked = await carryMarks(payload, crawl.rows, context)
  const masters = await seedMasters(payload, crawl.rows, {
    batch: layer === 'gallery-sample' ? 'legacy-sample' : 'legacy-full',
    context,
  })
  return { layer, vocabulary, imports: [report], marked, masters }
}
