/**
 * The seed runner (DATA.md §2): one layer, one call — `seedLayer`. Every gallery layer seeds the
 * vocabulary first (the import matches makers, places, grades and subjects against it and holds
 * what nothing matches), then runs the 3.7.a importer over the layer's antiques file; the shop
 * layer runs the four shop sheets; the shop-catalogue layer loads the owner's real designs — both
 * the shop seed's own (`@engine/cms-shop/seed`, TASKS.md 24.1), run here on today's one database. Every write is the importer's own — key-matched upserts, one
 * transaction per file — so seeding twice is a no-op. The gallery's review marks and old
 * categories ride into `works.legacy.categories` after the import (§4): carried, never cleaned.
 */
import { render } from '@engine/cms-core/import/report'
import { runImportFile, type RunOptions } from '../import/apply'
import type { ImportKind, ImportReport } from '@engine/cms-core/import/types'
import type { Payload } from 'payload'

import { carryMarks, fullLayer, sampleLayer } from '@engine/cms-gallery/seed'
import {
  catalogueDir,
  renderCatalogue,
  renderStorefront,
  seedCatalogue,
  seedMockShop,
  type CatalogueRun,
} from '@engine/cms-shop/seed'
import { seedVocabulary, type VocabularyReport } from './vocabulary/seed'

// The gallery's crawl layers live with its seed (`@engine/cms-gallery/seed`, TASKS.md 25.5).
export { carryMarks, sampleRows } from '@engine/cms-gallery/seed'

export const SEED_LAYERS = [
  'vocabulary',
  'gallery-sample',
  'gallery-full',
  'shop',
  'shop-catalogue',
] as const
export type SeedLayer = (typeof SEED_LAYERS)[number]

export type SeedOptions = {
  readonly payload: Payload
  readonly dryRun?: boolean
  readonly publish?: boolean
  /** The CLI's cache collector context (`../import/cli-cache`); none inside a request. */
  readonly context?: RunOptions['context']
}

export type SeedRun = {
  readonly layer: SeedLayer
  readonly vocabulary?: VocabularyReport
  readonly imports: readonly ImportReport[]
  /** The shop-catalogue layer's own steps: pictures, publishing, the mock products' retirement. */
  readonly catalogue?: CatalogueRun
  /** The works whose `legacy.categories` now carry the review marks and old categories. */
  readonly marked: number
}

export async function seedLayer(layer: SeedLayer, options: SeedOptions): Promise<SeedRun> {
  const { payload, dryRun = false, publish = false } = options
  const { context } = options
  const runOptions: Omit<RunOptions, 'payload'> = { runner: 'seed', dryRun, publish, context }

  // Every layer seeds the vocabulary first — the imports match against it. `--publish` publishes
  // its drafts too: the gallery reads published places, makers and terms only, so a published
  // work under a draft place loses its historical names. A dry run publishes nothing.
  const vocabulary = await seedVocabulary(payload, context, { publish: publish && !dryRun })
  if (layer === 'vocabulary') return { layer, vocabulary, imports: [], marked: 0 }

  if (layer === 'shop') {
    return { layer, vocabulary, imports: await seedMockShop(payload, runOptions), marked: 0 }
  }

  if (layer === 'shop-catalogue') {
    const catalogue = await seedCatalogue(payload, catalogueDir(), {
      dryRun,
      publish,
      runOptions,
      context,
    })
    return { layer, vocabulary, imports: catalogue.imports, catalogue, marked: 0 }
  }

  const { bytes, name, rows } = layer === 'gallery-sample' ? sampleLayer() : fullLayer()
  const report = await runImportFile('antiques' as ImportKind, name, bytes, {
    payload,
    ...runOptions,
  })
  const marked = dryRun ? 0 : await carryMarks(payload, rows, context)
  return { layer, vocabulary, imports: [report], marked }
}

/** The layer's import reports as the owner reads them (DATA.md §4), for the CLI to print. */
export function renderSeedRun(run: SeedRun): string {
  const lines: string[] = []
  if (run.vocabulary) {
    const v = run.vocabulary
    lines.push(
      `vocabulary: places ${v.places.created} created / ${v.places.present} present, ` +
        `terms ${v.terms.created} / ${v.terms.present}, categories ${v.categories.created} / ` +
        `${v.categories.present}, makers ${v.makers.created} / ` +
        `${v.makers.present}, site-settings ${v.siteSettings}`,
      ...(v.storefront ? [renderStorefront(v.storefront)] : []),
    )
    if (v.published) {
      const p = v.published
      lines.push(
        `vocabulary published: places ${p.places}, terms ${p.terms}, makers ${p.makers}, ` +
          `categories ${p.categories}, ` +
          `held ${p.held.length}`,
        ...p.held.map((line) => `  held: ${line}`),
      )
    }
  }
  for (const report of run.imports) lines.push(render(report).trimEnd())
  if (run.catalogue) lines.push(...renderCatalogue(run.catalogue))
  if (run.layer.startsWith('gallery-') && !run.imports[0]?.dryRun) {
    lines.push(`review marks carried into legacy.categories: ${run.marked} work(s)`)
  }
  return lines.join('\n')
}
