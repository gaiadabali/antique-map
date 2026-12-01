/**
 * The gallery's spreadsheet kind (DATA.md §3–§5) on the shared engine (`@engine/cms-core/import`):
 * antiques, one row one `works` record keyed by stock number, planned by `./plan-antiques` and
 * applied by `./apply-works` (moved from today's one CMS, TASKS.md 25.5). `runGalleryImportFile` is
 * the engine bound to it — the gallery's seed uses it; today's one CMS binds the same handlers
 * beside the shop's.
 */
import {
  runImportFile,
  runImportPath,
  type ImportHandlers,
  type RunOptions,
} from '@engine/cms-core/import/apply'
import type { WritableRow } from '@engine/cms-core/import/plan'
import type { ImportKind, ImportReport } from '@engine/cms-core/import/types'

import { applyWork } from './apply-works'
import { planAntiqueRow } from './plan-antiques'

export const GALLERY_IMPORT_HANDLERS = {
  antiques: {
    plan: planAntiqueRow,
    apply: (ctx, planned) => applyWork(ctx, planned as WritableRow & { collection: 'works' }),
  },
} as const satisfies ImportHandlers

export type GalleryRunOptions = Omit<RunOptions, 'handlers'>

/** One file of the gallery's kind, as bytes: the report, the rows applied unless it is a dry run. */
export function runGalleryImportFile(
  kind: ImportKind,
  fileName: string,
  bytes: Uint8Array,
  options: GalleryRunOptions,
): Promise<ImportReport> {
  return runImportFile(kind, fileName, bytes, { ...options, handlers: GALLERY_IMPORT_HANDLERS })
}

/** One file of the gallery's kind, by its path. */
export function runGalleryImportPath(
  kind: ImportKind,
  path: string,
  options: GalleryRunOptions,
): Promise<ImportReport> {
  return runImportPath(kind, path, { ...options, handlers: GALLERY_IMPORT_HANDLERS })
}
