/**
 * The image route's Payload-backed port: loaded by `./route` with `import()` once it has read its
 * path, so nothing else evaluates the Payload config (ARCHITECTURE.md §15). The rule — a shop
 * image, never a work's — is `@engine/cms`'s (`collections/media/public-image-file`).
 */
import { cms } from '@engine/cms/instance'
import { publicImageFile, type PublicImageFile } from '@engine/cms/media/public-image-file'

export type { PublicImageFile }

export async function publicImageFileFor(filename: string): Promise<PublicImageFile | null> {
  return publicImageFile(await cms(), filename)
}
