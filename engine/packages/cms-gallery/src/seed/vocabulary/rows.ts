/**
 * The gallery's vocabulary rows (DATA.md §2; moved from today's one CMS, TASKS.md 25.5): the places
 * the gallery's records name (the committed gazetteer, then the publisher-places and world places
 * its place fields name), the condition grades and the subject terms the legacy categories name,
 * and the makers. Found by key or created — never overwritten, so a row a person edited is theirs.
 * Both seeds call it: the gallery's own (`./seed`) and today's one CMS's, which adds the shop's
 * categories beside it.
 */
import type { Payload, PayloadRequest } from 'payload'

import { fold } from '@engine/cms-core/import/vocabulary'
import { fillKey } from '@engine/cms-core/seed/publish'
import { reqOf } from '@engine/cms-core/seed/req'

import { data, read, VOCABULARY_FILES } from './files'
import { sortNameOf } from './sort-name'

export type Tally = { created: number; present: number }

type GazetteerPlace = {
  slug: string
  name: { en: string; id?: string }
  type: string
  parent?: string
  historicalNames?: ReadonlyArray<{ name: string; language: string; period: string }>
  geo?: {
    lat: number
    lng: number
    bbox?: { west: number; south: number; east: number; north: number }
  }
}
type GradeSeed = { label: string; equivalent: string; definition: { en: string; id: string } }
export type SubjectSeed = { label: string; labelId?: string }
type MakerSeed = { name: string; roles?: readonly string[] }

/** Every place the two committed files name, gazetteer first (parents before children). */
export function vocabularyPlaces(): readonly GazetteerPlace[] {
  const gazetteer = (read(VOCABULARY_FILES.gazetteer) as { places: GazetteerPlace[] }).places
  return [...gazetteer, ...(data('places.json') as { places: GazetteerPlace[] }).places]
}

export const gradeSeeds = (): readonly GradeSeed[] =>
  (data('grades.json') as { grades: GradeSeed[] }).grades

export const subjectSeeds = (): readonly SubjectSeed[] =>
  (data('terms.json') as { subjects: SubjectSeed[] }).subjects

export const makerSeeds = (): readonly MakerSeed[] =>
  (data('makers.json') as { makers: MakerSeed[] }).makers

/** What the rows step found or made, and the ids the publish step takes. */
export type GalleryVocabularyRows = {
  readonly places: Tally
  readonly terms: Tally
  readonly makers: Tally
  readonly ids: {
    readonly places: readonly number[]
    readonly terms: readonly number[]
    readonly makers: readonly number[]
    /** A grade's A–D equivalent, filled on publish where the row has none (`publishVocabulary`). */
    readonly fill: ReadonlyMap<string, Readonly<Record<string, string>>>
  }
}

const count = (tally: Tally, created: boolean) => {
  if (created) tally.created += 1
  else tally.present += 1
}

export async function seedGalleryVocabularyRows(
  payload: Payload,
  req: PayloadRequest,
): Promise<GalleryVocabularyRows> {
  const places: Tally = { created: 0, present: 0 }
  const terms: Tally = { created: 0, present: 0 }
  const makers: Tally = { created: 0, present: 0 }

  const slugToId = new Map<string, number>()
  for (const place of vocabularyPlaces()) {
    count(places, await upsertPlace(payload, req, place, slugToId))
  }

  const termIds: number[] = []
  const fill = new Map<string, Record<string, string>>()
  for (const grade of gradeSeeds()) {
    const gradeFields = { definition: grade.definition, equivalent: grade.equivalent }
    const term = await ensureTerm(payload, req, 'grade', grade.label, gradeFields)
    count(terms, term.created)
    termIds.push(term.id)
    fill.set(fillKey('terms', term.id), { equivalent: grade.equivalent })
  }
  for (const seed of subjectSeeds()) {
    const term = await ensureTerm(payload, req, 'subject', seed.label, undefined, seed.labelId)
    count(terms, term.created)
    termIds.push(term.id)
  }

  const makerIds: number[] = []
  for (const maker of makerSeeds()) {
    const existing = await payload.find({
      collection: 'makers',
      req,
      overrideAccess: true,
      depth: 0,
      limit: 1,
      where: { name: { equals: maker.name } },
    } as never)
    const found = existing.docs[0] as { id: number } | undefined
    const id = found
      ? found.id
      : (
          (await payload.create({
            collection: 'makers',
            data: { name: maker.name, sortName: sortNameOf(maker.name) },
            req,
          } as never)) as unknown as { id: number }
        ).id
    count(makers, found === undefined)
    makerIds.push(id)
  }

  return {
    places,
    terms,
    makers,
    ids: { places: [...slugToId.values()], terms: termIds, makers: makerIds, fill },
  }
}

/** Finds a place by slug, or creates it (its Indonesian name beside it); true when created. */
async function upsertPlace(
  payload: Payload,
  req: PayloadRequest,
  place: GazetteerPlace,
  slugToId: Map<string, number>,
): Promise<boolean> {
  const existing = await payload.find({
    collection: 'places',
    req,
    overrideAccess: true,
    depth: 0,
    limit: 1,
    where: { slug: { equals: place.slug } },
  } as never)
  if (existing.docs.length > 0) {
    slugToId.set(place.slug, (existing.docs[0] as { id: number }).id)
    return false
  }
  const created = (await payload.create({
    collection: 'places',
    data: {
      slug: place.slug,
      name: place.name.en,
      ...(place.type ? { type: place.type } : {}),
      ...(place.parent && slugToId.has(place.parent) ? { parent: slugToId.get(place.parent) } : {}),
      ...(place.historicalNames ? { historicalNames: [...place.historicalNames] } : {}),
      ...(place.geo ? { geo: place.geo } : {}),
    },
    req,
  } as never)) as unknown as { id: number }
  slugToId.set(place.slug, created.id)
  if (place.name.id && place.name.id !== place.name.en) {
    await payload.update({
      collection: 'places',
      id: created.id,
      locale: 'id',
      data: { name: place.name.id, slug: place.slug },
      req: reqOf(payload, 'id', req.context),
    } as never)
  }
  return true
}

/** The term of `kind` that folds to `label`, or a new one; its id, and whether it was created. */
async function ensureTerm(
  payload: Payload,
  req: PayloadRequest,
  kind: string,
  label: string,
  extra?: Record<string, unknown>,
  labelId?: string,
): Promise<{ id: number; created: boolean }> {
  const { docs } = await payload.find({
    collection: 'terms',
    req,
    overrideAccess: true,
    depth: 0,
    limit: 1000,
    where: { kind: { equals: kind } },
  } as never)
  const hit = docs.find((doc) => {
    const value = (doc as { label?: unknown }).label
    const text =
      typeof value === 'string' ? value : ((value as { en?: string } | undefined)?.en ?? '')
    return fold(text) === fold(label)
  })
  if (hit) return { id: (hit as { id: number }).id, created: false }
  const created = (await payload.create({
    collection: 'terms',
    data: { kind, label },
    req,
  } as never)) as unknown as { id: number }
  if (extra || labelId) {
    await payload.update({ collection: 'terms', id: created.id, data: extra ?? {}, req } as never)
  }
  if (labelId) {
    await payload.update({
      collection: 'terms',
      id: created.id,
      locale: 'id',
      data: { label: labelId },
      req: reqOf(payload, 'id', req.context),
    } as never)
  }
  return { id: created.id, created: true }
}
