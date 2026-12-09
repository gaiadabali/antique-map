/**
 * `site-settings` — one global holding the contact, AI, delivery and alert settings for each site
 * (CONTENT-MODEL.md §6, AI.md §1, COMMERCE.md §2, §4), from the shared factory
 * (`@engine/cms-core/globals/site-settings`). This one CMS holds both sites' groups, a tab each
 * (`./sites`), and a save expires both sites' settings tags (`../../hooks/settings-invalidate`).
 *
 * Owner-only read and update. Editors and store staff cannot read it.
 */
import { siteSettingsGlobal } from '@engine/cms-core/globals/site-settings'

import { ADMIN_GROUPS } from '@engine/cms-core/admin/groups'
import { invalidateSettingsOnChange } from '../../hooks/settings-invalidate'
import { galleryTab, shopTab } from './sites'

export { SITE_SETTINGS_ACCESS } from '@engine/cms-core/globals/site-settings'

export const SiteSettings = siteSettingsGlobal({
  group: ADMIN_GROUPS.settings,
  invalidates: invalidateSettingsOnChange,
  // The shop's tab alone is shown (the owner's call, 2026-12-07: the Old East Indies admin shows the
  // shop alone). The gallery's group keeps its data and its columns — its path is `gallery` in or
  // out of a tab — hidden, for the gallery's staging site until the apps split (phase 26).
  fields: [
    // The shop's settings straight away, with no "Old East Indies" tab around them (2026-12-08).
    ...shopTab.fields,
    ...(galleryTab.fields.map((field) => ({
      ...field,
      admin: { ...field.admin, hidden: true },
    })) as typeof galleryTab.fields),
  ],
})
