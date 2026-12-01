/**
 * The crawl's photographs into the private masters bucket (`archive-masters`; DATA.md §5, TASKS.md
 * 25.5): the legacy images enter as one intake batch with the verdict `legacy` — assessed, never
 * rejected; provenance and role as the seeded `media` row says (recto first, the rest `detail`).
 * Each file is put by presigned PUT at `intakeMasterKey(batch, checksum, ext)`, its SHA-256 stored
 * with it, unless the bucket already holds it; the manifest import makes one `masters` record per
 * file, keyed by checksum (`../../collections/masters/intake-import`); and each `media` row the
 * seed made from that file, with no master yet, is linked to it.
 *
 * Idempotent: a second run finds every object (`head`) and every record (by checksum), links
 * nothing, and says so. Without the masters bucket configured it is skipped, in words — a
 * workstation without MinIO still seeds the site.
 */
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { basename, extname } from 'node:path'

import { intakeMasterKey, type IntakeEntry } from '@engine/media/contract'
import type { MastersStore } from '@engine/media/storage'
import type { Payload, RequestContext } from 'payload'

import { importIntakeManifest } from '../../collections/masters/intake-import'
import { mastersStoreFromEnv, STORE_MISSING } from '../../collections/masters/store'
import type { AntiqueRow } from './rows'

export type MastersReport = {
  readonly batch: string
  readonly files: number
  readonly uploaded: number
  readonly created: number
  readonly existing: number
  readonly linked: number
  readonly failed: readonly string[]
  /** Images left without a master on purpose: the same bytes as an image of another role. */
  readonly unlinked: readonly string[]
  /** Why nothing was done (no bucket configured). */
  readonly skipped?: string
}

export type MastersOptions = {
  readonly batch: string
  readonly context?: RequestContext
  readonly store?: MastersStore | null
  readonly fetch?: typeof fetch
  readonly now?: () => Date
}

type MediaRow = {
  id: number
  filename?: string | null
  role?: string | null
  provenance?: string | null
  width?: number | null
  height?: number | null
  master?: unknown
}

const CONTENT_TYPES: Readonly<Record<string, string>> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  tif: 'image/tiff',
  tiff: 'image/tiff',
}

/** Each image a row names, once by file name, with the stock number it is of. */
function filesOf(rows: readonly AntiqueRow[]): Map<string, { path: string; reference: string }> {
  const files = new Map<string, { path: string; reference: string }>()
  for (const row of rows) {
    for (const path of (row.cells.image_files ?? '').split(';').filter((each) => each !== '')) {
      const name = basename(path)
      if (!files.has(name)) files.set(name, { path, reference: row.cells.stock_number ?? '' })
    }
  }
  return files
}

async function mediaByName(payload: Payload, names: readonly string[]): Promise<MediaRow[]> {
  if (names.length === 0) return []
  const found = await payload.find({
    collection: 'media',
    overrideAccess: true,
    depth: 0,
    limit: 0,
    pagination: false,
    where: { filename: { in: [...names] } },
  } as never)
  return found.docs as unknown as MediaRow[]
}

export async function seedMasters(
  payload: Payload,
  rows: readonly AntiqueRow[],
  options: MastersOptions,
): Promise<MastersReport> {
  const { batch } = options
  const empty = { batch, files: 0, uploaded: 0, created: 0, existing: 0, linked: 0 }
  const none = { failed: [], unlinked: [] }
  const store = options.store === undefined ? mastersStoreFromEnv() : options.store
  if (store === null) return { ...empty, ...none, skipped: STORE_MISSING }
  const put = options.fetch ?? fetch

  const files = filesOf(rows)
  const media = await mediaByName(payload, [...files.keys()])
  const failed: string[] = []
  const unlinked: string[] = []
  const entries: IntakeEntry[] = []
  const checksumOf = new Map<number, string>()
  /** The role each capture was recorded with: the first file of those bytes decides it. */
  const roleOf = new Map<string, string>()
  let uploaded = 0

  for (const row of media) {
    const name = row.filename ?? ''
    const file = files.get(name)
    if (file === undefined || !row.width || !row.height) continue
    const bytes = readFileSync(file.path)
    const checksum = createHash('sha256').update(bytes).digest('hex')
    const extension = extname(name).slice(1).toLowerCase()
    const contentType = CONTENT_TYPES[extension]
    if (contentType === undefined) {
      failed.push(`${name}: not an image type the masters bucket takes`)
      continue
    }
    const key = intakeMasterKey(batch, checksum, extension)
    if ((await store.head(key)) === null) {
      const signed = await store.presignPut({ key, checksum, byteSize: bytes.length, contentType })
      const response = await put(signed.url, {
        method: 'PUT',
        headers: signed.headers,
        body: bytes,
      })
      if (!response.ok) {
        failed.push(`${name}: the bucket refused the upload (${response.status})`)
        continue
      }
      uploaded += 1
    }
    checksumOf.set(row.id, checksum)
    if (roleOf.has(checksum)) continue
    roleOf.set(checksum, row.role ?? 'detail')
    entries.push({
      checksum,
      extension,
      receivedAs: name,
      reference: file.reference,
      role: (row.role ?? 'detail') as IntakeEntry['role'],
      provenance: (row.provenance ?? 'photograph') as IntakeEntry['provenance'],
      widthPx: row.width,
      heightPx: row.height,
      objectBox: null,
      objectPpi: null,
      captureTier: null,
      verdict: 'legacy',
      retouching: 'unknown',
      notes: [],
    })
  }

  const outcomes = await importIntakeManifest(payload, {
    batch,
    receivedAt: (options.now?.() ?? new Date()).toISOString(),
    entries,
  })
  const masterOf = new Map(
    outcomes.filter((o) => o.id !== undefined).map((o) => [o.checksum, o.id]),
  )
  for (const outcome of outcomes) {
    if (outcome.outcome === 'failed') failed.push(`${outcome.storageKey}: ${outcome.reason ?? ''}`)
  }

  let linked = 0
  for (const row of media) {
    const checksum = checksumOf.get(row.id)
    const master = checksum === undefined ? undefined : masterOf.get(checksum)
    if (master === undefined || (row.master !== null && row.master !== undefined)) continue
    // The same bytes under two names, one a recto and one a detail: an image's role is its
    // master's (`matchItsMaster`), so the second stays unlinked and is named for a person.
    if (roleOf.get(checksum!) !== (row.role ?? 'detail')) {
      unlinked.push(`${row.filename ?? row.id}: the same capture as an image of another role`)
      continue
    }
    await payload.update({
      collection: 'media',
      id: row.id,
      data: { master },
      overrideAccess: true,
      depth: 0,
      ...(options.context ? { context: options.context } : {}),
    } as never)
    linked += 1
  }

  return {
    batch,
    files: entries.length,
    uploaded,
    created: outcomes.filter((o) => o.outcome === 'created').length,
    existing: outcomes.filter((o) => o.outcome === 'existing').length,
    linked,
    failed,
    unlinked,
  }
}

/** One line for a run's report. */
export function renderMasters(report: MastersReport): string {
  if (report.skipped !== undefined) return `masters: skipped — ${report.skipped}`
  const line =
    `masters (${report.batch}): ${report.files} file(s), ${report.uploaded} uploaded, ` +
    `${report.created} recorded / ${report.existing} already recorded, ${report.linked} linked`
  return [
    line,
    ...report.unlinked.map((each) => `  not linked: ${each}`),
    ...report.failed.map((failure) => `  failed: ${failure}`),
  ].join('\n')
}
