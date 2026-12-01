/**
 * The gallery's seed (DATA.md §2, §5; PLAN-V2 §4.4; TASKS.md 25.5): its layers and their runner,
 * the crawl's rows and marks, the legacy masters, the vocabulary rows and settings. Today's one
 * CMS (`@engine/cms/seed`) runs the same crawl and vocabulary rows from here until phase 26.
 */
export {
  GALLERY_SEED_ALL,
  GALLERY_SEED_LAYERS,
  seedGalleryLayer,
  type GallerySeedLayer,
  type GallerySeedOptions,
  type GallerySeedRun,
} from './run'
export { renderGallerySeedRun } from './render'
export { galleryDatabaseRefusal } from './guard'
export { carryMarks, fullLayer, sampleLayer, sampleRows, type CrawlLayer } from './gallery/layer'
export { renderMasters, seedMasters, type MastersReport } from './gallery/masters'
export { antiqueCsv, type AntiqueRow } from './gallery/rows'
export {
  gradeSeeds,
  makerSeeds,
  seedGalleryVocabularyRows,
  subjectSeeds,
  vocabularyPlaces,
  type GalleryVocabularyRows,
  type SubjectSeed,
  type Tally,
} from './vocabulary/rows'
export {
  renderGalleryVocabulary,
  seedGalleryVocabulary,
  seedSettingsOnce,
  type GalleryVocabularyReport,
} from './vocabulary/seed'
export { GALLERY_SETTINGS_DEFAULTS } from './vocabulary/settings'
export { sortNameOf } from './vocabulary/sort-name'
