/**
 * The gallery's `site-settings` group as a fresh environment starts on: the schema's own defaults
 * and the accounts the owner's old pages named (10.6.e), written once (`./seed`). Today's one CMS
 * writes it beside the shop's (`@engine/cms`'s vocabulary settings); the gallery's own CMS alone.
 */
const GALLERY_SOCIAL = [
  { platform: 'Instagram', url: 'https://www.instagram.com/indiesgalleryantiques/' },
  { platform: 'Facebook', url: 'https://www.facebook.com/IndiesGallery/' },
] as const

export const GALLERY_SETTINGS_DEFAULTS = {
  social: GALLERY_SOCIAL,
  ai: { chatEnabled: false, draftingEnabled: false, dailyBudgetUsd: 5, sessionTokenCap: 150000 },
} as const
