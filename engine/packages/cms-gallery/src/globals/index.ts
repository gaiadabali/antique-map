/** Every global in the gallery's CMS: its settings (`./site-settings`, the `gallery` group). */
import type { GlobalConfig } from 'payload'

import { SiteSettings } from './site-settings'

export const GALLERY_GLOBALS: readonly GlobalConfig[] = [SiteSettings]

export { SiteSettings }
