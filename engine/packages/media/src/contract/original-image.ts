/**
 * A shop image's own file, served whole (the owner's choice, 2026-12-08): the shop shows the very
 * file its CMS holds, under its own name, at `/api/x/image/<filename>` on the site's
 * own origin (`@engine/http/image`), revalidated by its ETag (the asset id). One rule for the route and the loaders that link it: an image
 * of a product, a store or anything else, never of a gallery work (whose upload is the
 * full-resolution capture the public zoom cap protects), of a type the route answers with.
 */

/** The image types served whole. */
export const ORIGINAL_IMAGE_MIME_TYPES: readonly string[] = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
]

/** The subjects whose upload is public: everything the shop shows, never a gallery work. */
export const ORIGINAL_IMAGE_SUBJECTS: readonly string[] = ['product', 'store', 'other']

/** A file name the route serves: letters, digits, dot, dash and underscore, an image extension. */
export const ORIGINAL_IMAGE_FILENAME =
  /^[A-Za-z0-9][A-Za-z0-9._-]{0,250}\.(?:jpe?g|png|webp|avif)$/i

const str = (value: unknown) => (typeof value === 'string' ? value : '')

/** The record's stored type without parameters, lower-cased. */
export function mimeTypeOf(value: unknown): string {
  return str(value).split(';')[0]!.trim().toLowerCase()
}

/** Whether a `media` record's upload is public under its own name. */
export function isOriginalImagePublic(media: Readonly<Record<string, unknown>>): boolean {
  return (
    media.kind === 'image' &&
    ORIGINAL_IMAGE_SUBJECTS.includes(str(media.subject)) &&
    ORIGINAL_IMAGE_MIME_TYPES.includes(mimeTypeOf(media.mimeType)) &&
    ORIGINAL_IMAGE_FILENAME.test(str(media.filename))
  )
}

/** The path of a record's own file, `/api/x/image/<filename>`, when it is public; else `null`. */
export function originalImagePath(media: Readonly<Record<string, unknown>>): string | null {
  if (!isOriginalImagePublic(media)) return null
  return `/api/x/image/${encodeURIComponent(str(media.filename))}`
}
