/**
 * The two per-site tabs of `site-settings`. Each site's named group (`gallery`, `shop`) keeps its
 * data path; the tabs around it, and the tabs inside the shop's group, are unnamed — presentation
 * only. Each site's own CMS holds its group alone: the gallery's tab is `@engine/cms-gallery`'s,
 * the shop's `@engine/cms-shop`'s.
 */
export { galleryTab } from '@engine/cms-gallery/globals/site-settings/gallery'
export { shopTab } from '@engine/cms-shop/globals/site-settings/shop'
