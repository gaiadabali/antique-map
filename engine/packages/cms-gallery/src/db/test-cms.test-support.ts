/**
 * Test support only — registers the gallery's CMS for the shared real-database stacks
 * (`@engine/cms-core/db/test-cms`): every support path of this package imports this first, so a
 * gallery test runs on the gallery's own schema (`indies_gallery_<suffix>` databases, no `site`).
 */
import { useTestCms } from '@engine/cms-core/db/test-cms'

import { migrations } from '../migrations'
import { buildGalleryConfig, galleryConfig } from '../payload.config'

useTestCms({
  config: galleryConfig,
  build: buildGalleryConfig,
  migrations,
  databasePrefix: 'indies_gallery_',
})
