/**
 * The gallery's crawl layers as the import takes them (DATA.md §2, §4; moved from today's one CMS,
 * TASKS.md 25.5): the committed sample (`./data`, 50 antiques with their 640-px photographs) or
 * the full set generated in memory from `LEGACY_DATA_DIR`, each as one antiques file — and, after
 * the import, the review marks and old categories carried into `works.legacy.categories`. Both
 * seeds use these: the gallery's own (`../run`) and today's one CMS's (`@engine/cms/seed`).
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { ImportError, parseCsv } from '@engine/cms-core/import/csv'
import { ANTIQUE_COLUMNS } from '@engine/cms-core/import/kinds'
import type { Payload, RequestContext } from 'payload'

import { legacyDataDir, loadImages, loadRecords, type LegacyImage } from './records'
import { antiqueCsv, antiqueRows, type AntiqueRow } from './rows'

/** One crawl layer: the antiques file's name and bytes, and the rows it was made of. */
export type CrawlLayer = {
  readonly bytes: Uint8Array
  readonly name: string
  readonly rows: readonly AntiqueRow[]
}

const utf8 = (text: string): Uint8Array => new TextEncoder().encode(text)

/**
 * The committed sample's rows, read back from the files the generator wrote (DATA.md §2): the
 * CSV, with the marks sidecar attached by stock number. `withImages` resolves the image cells to
 * the committed 640-px copies' paths; without it the cells are cleared (a test that cannot
 * upload, whose rows then carry the `review:images` mark, which is the truth of it).
 */
export function sampleRows(options?: { withImages?: boolean }): readonly AntiqueRow[] {
  const withImages = options?.withImages ?? true
  let csvText: string
  try {
    csvText = new TextDecoder().decode(
      readFileSync(new URL('./data/gallery-sample.csv', import.meta.url)),
    )
  } catch {
    throw new ImportError(
      'The gallery-sample CSV is not in the repo (seed/gallery/data/gallery-sample.csv).',
      'Regenerate it with `pnpm --filter @engine/cms-gallery gallery:sample` where the legacy data lives.',
    )
  }
  const sheet = parseCsv('gallery-sample.csv', utf8(csvText), 'antiques', ANTIQUE_COLUMNS)
  // The marks sidecar: what the generator carried beside the CSV, keyed by stock number (§4).
  const marks = JSON.parse(
    new TextDecoder().decode(
      readFileSync(new URL('./data/gallery-sample-marks.json', import.meta.url)),
    ),
  ) as Record<string, { categories: readonly string[]; review: readonly string[] }>
  return sheet.rows.map((sheetRow) => {
    const cells: Record<string, string> = {}
    ANTIQUE_COLUMNS.forEach((column, index) => {
      cells[column] = sheetRow.cells[index] ?? ''
    })
    if (withImages) {
      // The committed cells name files beside the CSV; the import reads paths from disk.
      cells.image_files = cells
        .image_files!.split(';')
        .filter((file) => file !== '')
        .map((file) => fileURLToPath(new URL(`./data/${file}`, import.meta.url)))
        .join(';')
    } else {
      cells.image_files = ''
    }
    const carried = marks[cells.stock_number ?? ''] ?? { categories: [], review: [] }
    return {
      cells,
      legacyCategories: [...carried.categories],
      reviewMarks: [...carried.review],
    }
  })
}

/** The committed sample as the import takes it: file name and bytes. */
export function sampleLayer(): CrawlLayer {
  const rows = sampleRows()
  return { bytes: utf8(antiqueCsv(rows)), name: 'gallery-sample.csv', rows }
}

/**
 * The full layer: every normalised record in LEGACY_DATA_DIR, generated in memory (§2). It alone
 * carries the old price into the owner-only asking price (owner decision 2026-10-08).
 */
export function fullLayer(): CrawlLayer {
  const dir = legacyDataDir()
  const records = loadRecords(dir)
  const images = loadImages(dir)
  const legacyPathOf = (image: LegacyImage) =>
    join(dir, 'indies-gallery', 'public-read', image.file)
  const rows = antiqueRows(records, images, legacyPathOf, true)
  return { bytes: utf8(antiqueCsv(rows)), name: 'gallery-full.csv', rows }
}

/**
 * Writes each work's `legacy.categories` = its old category names + the row's `review:` marks
 * (DATA.md §4) — the antiques template has no column for them, so the run carries them here, and
 * the review queue reads them. A work already carrying the same list is left alone.
 */
export async function carryMarks(
  payload: Payload,
  rows: readonly AntiqueRow[],
  context: RequestContext | undefined = undefined,
): Promise<number> {
  const wanted = rows
    .filter((row) => row.reviewMarks.length > 0 || row.legacyCategories.length > 0)
    .map((row) => ({
      stockNumber: row.cells.stock_number ?? '',
      categories: [...row.legacyCategories, ...row.reviewMarks],
    }))
  let marked = 0
  for (let start = 0; start < wanted.length; start += 200) {
    const chunk = wanted.slice(start, start + 200)
    const stockNumbers = chunk.map((entry) => entry.stockNumber)
    const { docs } = await payload.find({
      collection: 'works',
      overrideAccess: true,
      depth: 0,
      limit: 200,
      where: { stockNumber: { in: stockNumbers } },
    })
    const byStock = new Map(
      docs.map((doc) => [String((doc as { stockNumber?: string }).stockNumber), doc]),
    )
    for (const entry of chunk) {
      const doc = byStock.get(entry.stockNumber) as
        | {
            id: number
            legacy?: { productId?: number; sku?: string; url?: string; categories?: string[] }
          }
        | undefined
      if (!doc) continue
      const current = doc.legacy?.categories ?? []
      if (
        current.length === entry.categories.length &&
        current.every((value, index) => value === entry.categories[index])
      ) {
        continue
      }
      await payload.update({
        collection: 'works',
        id: doc.id,
        overrideAccess: true,
        ...(context ? { context } : {}),
        data: {
          legacy: {
            ...(doc.legacy?.productId !== undefined ? { productId: doc.legacy.productId } : {}),
            ...(doc.legacy?.sku ? { sku: doc.legacy.sku } : {}),
            ...(doc.legacy?.url ? { url: doc.legacy.url } : {}),
            categories: entry.categories,
          },
        },
      } as never)
      marked += 1
    }
  }
  return marked
}
