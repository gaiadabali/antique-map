/**
 * The gallery's `site-settings` (CONTENT-MODEL.md §6; AI.md §1), from the shared factory
 * (`@engine/cms-core/globals/site-settings`): one group, `gallery` (`./gallery`). A save expires
 * the gallery's settings tag. Owner-only read and update.
 *
 * Today's one CMS holds this group as one tab beside the shop's (`@engine/cms`).
 */
import { settingsTag } from '@engine/cache'
import { ADMIN_GROUPS } from '@engine/cms-core/admin/groups'
import { siteSettingsGlobal } from '@engine/cms-core/globals/site-settings'

import { galleryTab } from './gallery'

export { SITE_SETTINGS_ACCESS } from '@engine/cms-core/globals/site-settings'

export const SiteSettings = siteSettingsGlobal({
  group: ADMIN_GROUPS.settings,
  invalidates: [settingsTag('gallery')],
  fields: [...galleryTab.fields],
})
