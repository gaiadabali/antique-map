/**
 * Vitest `globalSetup` for the gallery's real-database tests
 * (`pnpm --filter @engine/cms-gallery test:db`): the gallery CMS's two template databases, one
 * migrated by its own migrations and one pushed from its config
 * (`@engine/cms-core/db/test-templates`), named `indies_gallery_tpl_…`.
 */
import { templatesSetup } from '@engine/cms-core/db/test-templates'

import { migrations } from '../migrations'
import { buildGalleryConfig, galleryConfig } from '../payload.config'

export default function setup() {
  return templatesSetup(
    { config: galleryConfig, build: buildGalleryConfig, migrations },
    'indies_gallery',
  )
}
