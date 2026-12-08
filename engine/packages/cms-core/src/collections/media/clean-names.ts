/**
 * Clean media file names (the owner's request, 2026-12-08): an imported upload's name carries a
 * random token before its extension (`…-close-view.2jk-k80ad4jae.webp`), and the shop now shows
 * every image under its own name (`/api/x/image/<filename>`). This renames such a file to its
 * readable stem (`…-close-view.webp`), then the cache of every page placing it expires.
 *
 * - **A duplicate gives way.** An import that re-uploaded a file the CMS already held made a
 *   second record with the same bytes (the same asset id) under a tokened name. Every reference to
 *   it — every relation column the database ties to `media` — moves to the readable twin, in one
 *   transaction (`./clean-names-sql`); the tokened record is left unplaced. Nothing is copied, and
 *   a rerun moves nothing.
 * - **Otherwise a copy.** The object is copied to the new key, then the record's name is written.
 *
 * - **Never a work's image**: the gallery shows derivatives, never the upload's name.
 * - **Never a clash**: a name a different file holds gets `-2`, `-3`… before its extension.
 * - **Reversible**: the old object stays in the bucket; nothing is deleted.
 * - **Dry by default**: the CLI prints the plan and writes only with `--apply`.
 */
import { catalogueTag, invalidate, type CacheTag, type RequestContext } from '@engine/cache'
import { mediaStorageTarget, s3BucketObjects, type BucketObjects } from '@engine/media/storage'
import { UPLOADS_PREFIX } from '@engine/media/storage'
import type { Payload } from 'payload'

import { mediaReferences, moveReferences, type MediaReference } from './clean-names-sql'
import { placingTags } from './pipeline'

const SUFFIXED = /^(.+)\.([0-9a-z_-]{6,16})\.([0-9a-z]{2,5})$/i

/** The file name without its random token, or `null` when it carries none. */
export function cleanName(filename: string): string | null {
  const match = SUFFIXED.exec(filename)
  if (!match) return null
  const [, stem, token, ext] = match as unknown as [string, string, string, string]
  // A token is random: it mixes digits and letters. A word (`.close-view.`) is part of the name.
  if (!/\d/.test(token) || !/[a-z]/i.test(token)) return null
  if (!/[0-9a-z]/i.test(stem)) return null
  return `${stem}.${ext}`
}

export type NameRecord = {
  readonly id: number
  readonly filename: string
  readonly subject?: unknown
  readonly assetId?: unknown
}
export type Rename = {
  readonly id: number
  readonly from: string
  readonly to: string
  /** The readable twin with the same bytes, which takes this record's references instead. */
  readonly mergeInto?: number
}

const sameBytes = (a: NameRecord, b: NameRecord | undefined) =>
  b !== undefined && typeof a.assetId === 'string' && a.assetId !== '' && a.assetId === b.assetId

/**
 * The renames for `records`: a merge into the readable name's holder when it has the same bytes,
 * else a name no record holds and no other rename takes.
 */
export function planCleanNames(records: readonly NameRecord[]): Rename[] {
  const holder = new Map(records.map((record) => [record.filename.toLowerCase(), record]))
  const taken = new Set(holder.keys())
  const plan: Rename[] = []
  for (const record of records) {
    if (record.subject === 'work') continue
    const clean = cleanName(record.filename)
    if (clean === null) continue
    const twin = holder.get(clean.toLowerCase())
    if (twin && sameBytes(record, twin)) {
      plan.push({ id: record.id, from: record.filename, to: twin.filename, mergeInto: twin.id })
      continue
    }
    const dot = clean.lastIndexOf('.')
    const [stem, ext] = [clean.slice(0, dot), clean.slice(dot)]
    let to = clean
    for (let n = 2; taken.has(to.toLowerCase()); n += 1) to = `${stem}-${n}${ext}`
    taken.add(to.toLowerCase())
    plan.push({ id: record.id, from: record.filename, to })
  }
  return plan
}

export type CleanOutcome = {
  readonly plan: readonly Rename[]
  /** Records whose name or references changed. */
  readonly renamed: number
  /** Duplicates already merged: nothing left to move. */
  readonly unchanged: number
  readonly failed: readonly { readonly id: number; readonly reason: string }[]
}

type Doc = Record<string, unknown>
const str = (value: unknown) => (typeof value === 'string' ? value : '')

export type CleanDeps = {
  /** Write the renames; without it, only the plan is returned. */
  readonly apply?: boolean
  /** The media bucket; default: the process's `S3_*`. */
  readonly objects?: BucketObjects | null
  /** A caller's collector context (a CLI); none inside a Next request. */
  readonly context?: RequestContext
}

/** Plans, and with `apply` performs, the renames of every media record's file. */
export async function cleanMediaNames(
  payload: Payload,
  deps: CleanDeps = {},
): Promise<CleanOutcome> {
  const { docs } = await payload.find({
    collection: 'media',
    depth: 0,
    limit: 0,
    pagination: false,
    overrideAccess: true,
    sort: 'id',
    select: { filename: true, subject: true, prefix: true, mimeType: true, assetId: true },
  })
  const rows = (docs as Doc[]).filter((doc) => str(doc.filename) !== '')
  const plan = planCleanNames(
    rows.map((doc) => ({
      id: Number(doc.id),
      filename: str(doc.filename),
      subject: doc.subject,
      assetId: doc.assetId,
    })),
  )
  if (!deps.apply || plan.length === 0) return { plan, renamed: 0, unchanged: 0, failed: [] }

  // Only a copy needs the bucket; a duplicate's merge is the database's alone.
  const target = mediaStorageTarget(process.env)
  const objects =
    deps.objects === undefined ? (target ? s3BucketObjects(target) : null) : deps.objects
  const byId = new Map(rows.map((doc) => [Number(doc.id), doc]))
  const failed: { id: number; reason: string }[] = []
  const tags = new Set<CacheTag>()
  let renamed = 0
  let unchanged = 0
  let references: MediaReference[] | undefined
  for (const { id, from, to, mergeInto } of plan) {
    const doc = byId.get(id)!
    const prefix = str(doc.prefix) || UPLOADS_PREFIX
    try {
      if (mergeInto !== undefined) {
        for (const tag of await placingTags(payload, id)) tags.add(tag)
        references ??= await mediaReferences(payload)
        const moved = await moveReferences(payload, references, id, mergeInto)
        if (moved === 0) {
          unchanged += 1
          continue
        }
        for (const tag of await placingTags(payload, mergeInto)) tags.add(tag)
        renamed += 1
        continue
      }
      if (objects === null) {
        failed.push({ id, reason: 'no media bucket to copy the file in' })
        continue
      }
      const bytes = await objects.get(`${prefix}/${from}`)
      if (bytes === null) {
        failed.push({ id, reason: 'the bucket holds no file under the old name' })
        continue
      }
      const put = await objects.put(`${prefix}/${to}`, bytes, str(doc.mimeType) || undefined)
      if (put !== 'written') {
        failed.push({ id, reason: 'the bucket refused the copy' })
        continue
      }
      await payload.db.updateOne({ collection: 'media', id, data: { filename: to } })
      for (const tag of await placingTags(payload, id)) tags.add(tag)
      renamed += 1
    } catch (error) {
      const reason = error instanceof Error ? `${error.name}: ${error.message}` : String(error)
      failed.push({ id, reason: reason.split(from).join('<file>').slice(0, 300) })
    }
  }
  if (renamed > 0) {
    // Pages and blocks placing an image outside a product are under the catalogue's tags.
    tags.add(catalogueTag('shop'))
    tags.add(catalogueTag('gallery'))
    invalidate([...tags], deps.context)
  }
  return { plan, renamed, unchanged, failed }
}
