/**
 * The gallery admin's components, one barrel — the package export `@engine/cms-gallery/admin/views`,
 * which every component path in the gallery's config names (`@engine/cms-gallery/admin/views#…`)
 * and the import map resolves. Exports only — no logic here. Today's one CMS names the draft button
 * from here too.
 */
export { AdminIcon, AdminLogo } from './brand/marks'
export { AdminNav, HomeView } from './shell'
export { DraftFromPhotosButton } from '../ai/admin/draft-button'
