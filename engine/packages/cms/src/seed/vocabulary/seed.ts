/**
 * The vocabulary layer on today's one CMS (DATA.md §2): the gallery's places, grades, subject terms
 * and makers (`@engine/cms-gallery/seed`'s rows, TASKS.md 25.5), the shop's product categories and
 * storefront (`@engine/cms-shop/seed`), and `site-settings`' safe defaults for both groups. It runs
 * on every environment, production included, and is **seeded once**: a second run creates nothing
 * and overwrites nothing — a vocabulary a person has edited in the admin is theirs.
 *
 * With `publish` (the CLI's `--publish`), the rows it names that are still drafts are published
 * once seeded, and nothing else about them changes (`publishVocabulary`): the gallery reads
 * published vocabulary only, so the search's historical names (Batavia → Jakarta) need it.
 *
 * It runs outside any Next request, so every write's request carries a cache collector for the
 * cache hooks: the caller's (the CLI's, posted once the run returns), or with none a batch of its
 * own that posts nothing — a fresh install has nothing cached, and a live site re-reads on its
 * next deploy or edit.
 */
import { invalidationBatch } from '@engine/cache'
import { reqOf } from '@engine/cms-core/seed/req'
import {
  seedGalleryVocabularyRows,
  seedSettingsOnce,
  type SubjectSeed,
  type Tally,
} from '@engine/cms-gallery/seed'
import {
  categorySeeds as shopCategorySeeds,
  ensureCategory,
  publishVocabulary,
  seedStorefront,
  type StorefrontReport,
  type PublishReport,
} from '@engine/cms-shop/seed'
import type { Payload, RequestContext } from 'payload'

import { SETTINGS_DEFAULTS, SETTINGS_DEFAULTS_ID } from './settings'

export {
  gradeSeeds,
  makerSeeds,
  sortNameOf,
  subjectSeeds,
  vocabularyPlaces,
} from '@engine/cms-gallery/seed'

export type VocabularyReport = {
  places: Tally
  terms: Tally
  categories: Tally
  makers: Tally
  siteSettings: 'seeded' | 'present'
  storefront?: StorefrontReport
  /** With `publish`: the seeded rows this run moved from draft to published. */
  published?: PublishReport
}

/** The shop's categories (DATA.md §1): the shop seed's own file (`@engine/cms-shop/seed`). */
export function categorySeeds(): readonly SubjectSeed[] {
  return shopCategorySeeds()
}

export async function seedVocabulary(
  payload: Payload,
  context?: RequestContext,
  options: { publish?: boolean } = {},
): Promise<VocabularyReport> {
  const req = reqOf(payload, 'en', context ?? invalidationBatch().context())
  const rows = await seedGalleryVocabularyRows(payload, req)
  const categories: Tally = { created: 0, present: 0 }
  const categoryIds: number[] = []
  for (const [position, seed] of categorySeeds().entries()) {
    const category = await ensureCategory(payload, req, seed, position)
    if (category.created) categories.created += 1
    else categories.present += 1
    categoryIds.push(category.id)
  }
  const report: VocabularyReport = {
    places: rows.places,
    terms: rows.terms,
    categories,
    makers: rows.makers,
    // The settings hook's tags go to the collector `req` carries (the header says whose).
    siteSettings: await seedSettingsOnce(payload, req, SETTINGS_DEFAULTS, SETTINGS_DEFAULTS_ID),
  }
  report.storefront = await seedStorefront(payload, req, options)
  if (options.publish) {
    report.published = await publishVocabulary(payload, req, {
      ...rows.ids,
      categories: categoryIds,
    })
  }
  return report
}
