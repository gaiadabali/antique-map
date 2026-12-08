/** Types for `./share-preview.jsx` — structural, see `./language-link.d.ts`'s header. */
import type { ReactNode } from 'react'

export function SharePreview(props: {
  readonly title: string
  readonly description: string
  readonly image: string
  readonly fallbackTitle?: string
  readonly fallbackDescription?: string
  readonly fallbackImage?: string
  readonly keyword?: string
  readonly slug?: string
  readonly siteField?: string
  readonly site?: 'gallery' | 'shop'
}): ReactNode
