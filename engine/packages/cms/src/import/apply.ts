/**
 * Today's one importer (DATA.md §3–§5): the shared engine (`@engine/cms-core/import`) bound to every
 * kind this CMS holds — the gallery's antiques (`@engine/cms-gallery/import`) and the shop's
 * products, stores, stock and discounts (`@engine/cms-shop/import`). The seed, the CLI and the
 * tests call these as they always have.
 */
import {
  runImportFile as runWith,
  runImportPath as runPathWith,
  type ImportHandlers,
  type RunOptions as EngineRunOptions,
} from '@engine/cms-core/import/apply'
import type { ImportKind, ImportReport } from '@engine/cms-core/import/types'
import { GALLERY_IMPORT_HANDLERS } from '@engine/cms-gallery/import'
import { SHOP_IMPORT_HANDLERS } from '@engine/cms-shop/import'

export { freshReq, type UpsertContext, type UpsertResult } from '@engine/cms-core/import/apply'

export const IMPORT_HANDLERS: ImportHandlers = {
  ...GALLERY_IMPORT_HANDLERS,
  ...SHOP_IMPORT_HANDLERS,
}

export type RunOptions = Omit<EngineRunOptions, 'handlers'>

export function runImportFile(
  kind: ImportKind,
  fileName: string,
  bytes: Uint8Array,
  options: RunOptions,
): Promise<ImportReport> {
  return runWith(kind, fileName, bytes, { ...options, handlers: IMPORT_HANDLERS })
}

export function runImportPath(
  kind: ImportKind,
  path: string,
  options: RunOptions,
): Promise<ImportReport> {
  return runPathWith(kind, path, { ...options, handlers: IMPORT_HANDLERS })
}
