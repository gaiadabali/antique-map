/**
 * The gallery's root layout and its metadata (`app/[locale]/layout.tsx` renders `GalleryRoot`):
 * `<html>` in the page's locale with the gallery's palette (`data-site="gallery"`, the tokens'
 * `:root` default) and faces, and the gallery's shell (`GalleryShell`, `@engine/gallery-site/shell`)
 * — the one today's app draws for the gallery, so the two render the same page. The origin is read
 * at request time, after `connection()`, so nothing under the root layout prerenders at `next build`.
 *
 * Absolute URLs — `metadataBase`, Open Graph's image — are built on the canonical origin from the
 * host list (`SITE_HOSTS`), never on the request's `Host`. Icons and the manifest are linked at their
 * root URLs, which the proxy answers from the gallery's own files (`public/gallery/`); never Next's
 * file conventions.
 */
// The page frame's stylesheets in today's app's order: the shared primitives and semantic aliases,
// the gallery's palette (the `:root` default), then the frame itself. The shop's palette and knobs
// apply under `[data-site='shop']` alone, so the gallery loads none of them.
import '@engine/ui/tokens/primitives.css'
import '@engine/ui/tokens/semantic.css'
import '@engine/ui/tokens/gallery.css'
import '@engine/site/site.css'
// The shared components' own styles before any page's: a page's module overrides one by order at
// equal specificity, as in today's app, whose shell loads the components first.
import '@engine/ui'

import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import type { ReactNode } from 'react'

import {
  currentSite,
  galleryMetadata,
  GalleryShell,
  shellOf,
  shellText,
  siteLocale,
} from '@engine/gallery-site/shell'
import { fontVariables } from '@engine/ui/fonts'

type LocaleParams = Promise<{ locale: string }>

export function rootMetadata(params: LocaleParams): Promise<Metadata> {
  return galleryMetadata(params)
}

export async function GalleryRoot(props: {
  readonly params: LocaleParams
  readonly children: ReactNode
}) {
  const site = await currentSite('gallery')
  const locale = siteLocale('gallery', (await props.params).locale)
  if (locale === null) notFound()
  // Extensions and in-browser translation write attributes onto `<html>` before hydration; the
  // suppression is one level deep, so a mismatch anywhere in the body still reports.
  return (
    <html lang={locale} data-site="gallery" className={fontVariables} suppressHydrationWarning>
      <body>
        <GalleryShell shell={shellOf(site, locale)} t={shellText('gallery', locale)}>
          {props.children}
        </GalleryShell>
      </body>
    </html>
  )
}
