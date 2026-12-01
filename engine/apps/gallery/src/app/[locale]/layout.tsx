/**
 * The gallery's root layout (TASKS.md 25.2): the proxy rewrites every public page of the gallery's
 * hosts here, as `/<locale>/…`, which no public URL reaches directly. Everything is the shell's
 * (`../../shell/root`, the gallery's shell from `@engine/gallery-site`); the pages are the
 * gallery site's.
 *
 * `instant = false`, as today's site roots: the layout awaits `connection()`, so the route renders
 * per request and may block, rather than flush a 200 and a fallback before a page answers 404 or 308.
 */
import { SITE_LOCALES } from '@engine/config/sites'
import type { Metadata } from 'next'

import { GalleryRoot, rootMetadata } from '../../shell/root'

export const instant = false

/** `[locale]` is a root parameter, which Cache Components requires a build to list. */
export function generateStaticParams(): { locale: string }[] {
  return SITE_LOCALES.map((locale) => ({ locale }))
}

export function generateMetadata({ params }: LayoutProps<'/[locale]'>): Promise<Metadata> {
  return rootMetadata(params)
}

export default function GalleryLayout({ children, params }: LayoutProps<'/[locale]'>) {
  return <GalleryRoot params={params}>{children}</GalleryRoot>
}
