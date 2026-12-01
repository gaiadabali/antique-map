/**
 * `@engine/gallery-site/shell`: the gallery's shell and what a gallery root layout needs to draw it
 * — the gallery as a request sees it (its origin, its links, its words), the `[locale]` check and
 * the root's metadata.
 */
export { siteLocale } from './messages'
export { GalleryShell, type GalleryShellFrame, type GalleryShellProps } from './gallery-shell'
export { galleryMetadata, homeMetadata, shellOf } from './metadata'
export {
  currentSite,
  galleryOrigin,
  shellText,
  siteAsset,
  siteHref,
  type CurrentSite,
  type ShellText,
} from './site'
