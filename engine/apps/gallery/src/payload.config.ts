/**
 * The gallery app's Payload config: the gallery's own CMS (`@engine/cms-gallery`), so the app's
 * admin mount, REST routes and `payload` CLI run (from this folder) all build the one config.
 */
export { default, buildGalleryConfig, galleryConfig } from '@engine/cms-gallery/payload.config'
