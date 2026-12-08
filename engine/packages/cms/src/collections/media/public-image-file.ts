/**
 * Which `media` images the public may fetch whole, as they were uploaded (the owner's choice,
 * 2026-12-08: the shop shows the very file its CMS holds, under its own name): a **shop image** —
 * an image whose subject is not a work — looked up by its file name. Read by the one public route
 * that serves it (`@engine/http/image`), from its `payload-*` port.
 *
 * - **Never a work's image.** A gallery work's upload is the full-resolution capture, which the
 *   public zoom cap protects; the gallery keeps its derivatives (`@engine/site/media/public-image`).
 *   A record without a subject is no file here either: the subject decides who reads it.
 * - **One rule** (`@engine/media/contract` `isOriginalImagePublic()`), the loaders' too.
 * - **Its stored type, from the allowlist.** JPEG, PNG, WebP or AVIF, as Payload sniffed it at
 *   upload (`refuseMislabelledUpload`), with `nosniff` — never a type read back from storage.
 * - **The owner's trade-off.** The file is served as uploaded: its metadata (camera, perhaps a
 *   location) and its full size go with it, and a draft product's image answers to its name too.
 */
import { isOriginalImagePublic, mimeTypeOf } from '@engine/media/contract'
import {
  mediaStorageTarget,
  readUploadRange,
  UPLOADS_PREFIX,
  type ByteRange,
  type UploadRange,
} from '@engine/media/storage'
import type { Payload } from 'payload'

export type PublicImageFile = {
  readonly mimeType: string
  readonly filename: string
  /** The file's content address: the `?v=` that makes its URL immutable. */
  readonly assetId: string
  /** The file's size in bytes, as Payload stored it. */
  readonly size: number
  /** A byte range of the file, or `null` when storage no longer holds it. */
  read(range: ByteRange): Promise<UploadRange | null>
}

type Doc = Record<string, unknown>
const str = (value: unknown) => (typeof value === 'string' ? value : '')

/** Where this process stores uploads: the media bucket, or the collection's folder on disk. */
function uploadSource(payload: Payload) {
  const target = mediaStorageTarget(process.env)
  if (target) return { target }
  const upload = payload.collections.media?.config.upload
  const dir = typeof upload === 'object' && upload.staticDir ? upload.staticDir : 'media'
  return { dir }
}

/** The shop image stored as `filename`, when the public may fetch it; else `null`. */
export async function publicImageFile(
  payload: Payload,
  filename: string,
): Promise<PublicImageFile | null> {
  if (filename === '' || filename.includes('/') || filename.includes('\\')) return null
  const { docs } = await payload.find({
    collection: 'media',
    where: { filename: { equals: filename } },
    depth: 0,
    limit: 1,
    pagination: false,
    overrideAccess: true,
    select: {
      kind: true,
      subject: true,
      mimeType: true,
      filename: true,
      filesize: true,
      prefix: true,
      assetId: true,
    },
  })
  const doc = docs[0] as Doc | undefined
  if (!doc || str(doc.filename) !== filename) return null
  const size = Number(doc.filesize)
  if (!isOriginalImagePublic(doc)) return null
  if (!Number.isSafeInteger(size) || size < 1) return null
  const source = uploadSource(payload)
  const prefix = str(doc.prefix) || UPLOADS_PREFIX
  return {
    mimeType: mimeTypeOf(doc.mimeType),
    filename,
    assetId: str(doc.assetId),
    size,
    read: (range) => readUploadRange(source, prefix, filename, range),
  }
}
