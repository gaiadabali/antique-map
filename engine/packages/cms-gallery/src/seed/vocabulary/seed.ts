/**
 * The gallery's vocabulary layer (DATA.md §2, PLAN-V2 §4.4; TASKS.md 25.5): its places, grades,
 * subject terms and makers (`./rows`) and the gallery's `site-settings` defaults, against the
 * gallery's own database — no shop categories, no storefront. It runs on every environment and is
 * **seeded once**: a second run creates nothing and overwrites nothing.
 *
 * With `publish`, the rows it names that are still drafts are published (`publishVocabulary`): the
 * gallery reads published vocabulary only, so the search's historical names (Batavia → Jakarta)
 * need it. Every write's request carries the caller's cache collector, or a batch of its own.
 */
import { invalidationBatch } from '@engine/cache'
import { publishVocabulary, type PublishReport } from '@engine/cms-core/seed/publish'
import { reqOf } from '@engine/cms-core/seed/req'
import type { Payload, PayloadRequest, RequestContext } from 'payload'

import { seedGalleryVocabularyRows, type Tally } from './rows'
import { GALLERY_SETTINGS_DEFAULTS } from './settings'

export type GalleryVocabularyReport = {
  readonly places: Tally
  readonly terms: Tally
  readonly makers: Tally
  readonly siteSettings: 'seeded' | 'present'
  readonly published?: PublishReport
}

/**
 * `site-settings` written once: left alone when it was ever saved (`updatedAt`), else the given
 * defaults in English and, when given, their Indonesian words beside them.
 */
export async function seedSettingsOnce(
  payload: Payload,
  req: PayloadRequest,
  defaults: Record<string, unknown>,
  defaultsId?: Record<string, unknown>,
): Promise<'seeded' | 'present'> {
  const settings = (await payload.findGlobal({ slug: 'site-settings', req } as never)) as {
    updatedAt?: string
  } | null
  if (settings?.updatedAt !== undefined) return 'present'
  await payload.updateGlobal({ slug: 'site-settings', data: defaults, req } as never)
  if (defaultsId !== undefined) {
    await payload.updateGlobal({
      slug: 'site-settings',
      locale: 'id',
      data: defaultsId,
      req: reqOf(payload, 'id', req.context),
    } as never)
  }
  return 'seeded'
}

export async function seedGalleryVocabulary(
  payload: Payload,
  context?: RequestContext,
  options: { publish?: boolean } = {},
): Promise<GalleryVocabularyReport> {
  const req = reqOf(payload, 'en', context ?? invalidationBatch().context())
  const rows = await seedGalleryVocabularyRows(payload, req)
  const siteSettings = await seedSettingsOnce(payload, req, {
    gallery: GALLERY_SETTINGS_DEFAULTS,
  })
  const published = options.publish ? await publishVocabulary(payload, req, rows.ids) : undefined
  return {
    places: rows.places,
    terms: rows.terms,
    makers: rows.makers,
    siteSettings,
    ...(published ? { published } : {}),
  }
}

/** The layer's lines as the owner reads them. */
export function renderGalleryVocabulary(report: GalleryVocabularyReport): string[] {
  const v = report
  const lines = [
    `vocabulary: places ${v.places.created} created / ${v.places.present} present, ` +
      `terms ${v.terms.created} / ${v.terms.present}, makers ${v.makers.created} / ` +
      `${v.makers.present}, site-settings ${v.siteSettings}`,
  ]
  if (v.published) {
    const p = v.published
    lines.push(
      `vocabulary published: places ${p.places}, terms ${p.terms}, makers ${p.makers}, ` +
        `held ${p.held.length}`,
      ...p.held.map((line) => `  held: ${line}`),
    )
  }
  return lines
}
