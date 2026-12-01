/**
 * Any internal route of the gallery with no page answers the designed 404 inside the gallery's
 * layout, never Next's unbranded one. A route that exists always wins over this catch-all.
 */
import { notFound } from 'next/navigation'

export default function GalleryMissingRoute(): never {
  notFound()
}
