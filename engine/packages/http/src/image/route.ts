/**
 * `GET /api/x/image/{filename}` — `@engine/http/image` (the owner's choice, 2026-12-08): a shop
 * image served from the site's own origin as its CMS holds it, under its own file name. The rule of
 * which file is public is `@engine/cms`'s (`collections/media/public-image-file`), loaded with
 * `import()` after the path is read (`./payload-image`), so `next build`, route parity and this
 * route's tests never evaluate the Payload config. Every miss — no such file, a work's image, a
 * file storage no longer holds — is the same plain 404.
 *
 * - **The type is the record's**, from the allowlist, with `nosniff`.
 * - **A clean URL, revalidated.** The URL is the file name alone (`@engine/media/contract`
 *   `originalImagePath()`); the answer carries the file's content address (its asset id) as its
 *   ETag, is fresh for a day and then revalidated — a `304` while the file is unchanged.
 *
 * Nothing here logs the file name: a failure logs its error's name alone.
 */
import { atRequestTime, notFound, plain } from '../shared/respond'
import type { PublicImageFile } from './payload-image'

/** Loads the Payload-backed port: `./payload-image` in the process, a fake in a test. */
export type ImageFileLoader = () => Promise<{
  publicImageFileFor: (filename: string) => Promise<PublicImageFile | null>
}>

const loadSource: ImageFileLoader = () => import('./payload-image')

type Context = { readonly params: Promise<{ readonly filename: string }> }

/** A file name the route may look up: `@engine/media/contract` `ORIGINAL_IMAGE_FILENAME`. */
const FILENAME = /^[A-Za-z0-9][A-Za-z0-9._-]{0,250}\.(?:jpe?g|png|webp|avif)$/i
const UNAVAILABLE = 'The image is unavailable.'
export const IMAGE_CACHE_CONTROL = 'public, max-age=86400, stale-while-revalidate=604800'

function errorName(error: unknown): string {
  return error instanceof Error ? error.name : 'error'
}

/** The file's ETag: its content address, which changes with its bytes. */
const etagOf = (file: PublicImageFile): string | null =>
  /^[0-9a-f]{32}$/.test(file.assetId) ? `"${file.assetId}"` : null

/** Whether the client's `If-None-Match` names this ETag. */
function unchanged(request: Request, etag: string | null): boolean {
  const asked = request.headers.get('if-none-match')
  if (etag === null || asked === null) return false
  return asked.split(',').some((each) => each.trim().replace(/^W\//, '') === etag)
}

export function imageRoute(
  load: ImageFileLoader = loadSource,
): (request: Request, context: Context) => Promise<Response> {
  return async function GET(request: Request, { params }: Context): Promise<Response> {
    atRequestTime(request)
    const { filename } = await params
    const name = safeDecode(filename)
    if (name === null || !FILENAME.test(name)) return notFound()

    let file: PublicImageFile | null
    try {
      const { publicImageFileFor } = await load()
      file = await publicImageFileFor(name)
    } catch (error) {
      console.error(`[image] the record lookup failed: ${errorName(error)}`)
      return plain(500, UNAVAILABLE)
    }
    if (file === null) return notFound()
    const etag = etagOf(file)
    const cache = {
      'Cache-Control': IMAGE_CACHE_CONTROL,
      ...(etag !== null ? { ETag: etag } : {}),
    }
    if (unchanged(request, etag)) return new Response(null, { status: 304, headers: cache })

    let read: Awaited<ReturnType<PublicImageFile['read']>>
    try {
      read = await file.read({ start: 0, end: file.size - 1 })
    } catch (error) {
      console.error(`[image] the storage read failed: ${errorName(error)}`)
      return plain(502, UNAVAILABLE)
    }
    if (read === null) return notFound()
    return new Response(read.body, {
      status: 200,
      headers: {
        'Content-Type': file.mimeType,
        'Content-Length': String(read.length),
        'X-Content-Type-Options': 'nosniff',
        ...cache,
        'Cross-Origin-Resource-Policy': 'same-site',
      },
    })
  }
}

function safeDecode(segment: string): string | null {
  try {
    return decodeURIComponent(segment)
  } catch {
    return null
  }
}

export const GET = imageRoute()
