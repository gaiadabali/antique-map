/**
 * The gallery's seed on the gallery's own, migrated database (TASKS.md 25.5): the vocabulary and
 * the committed sample load once — 49 works (the sample's one undated row is refused, as today's
 * seed refuses it), published with their vocabulary, their pictures uploaded — and a second run
 * creates no work, no vocabulary row and no mark, and publishes nothing. The database check passes
 * the gallery's database. No masters bucket is configured here, so that step says it is skipped.
 * Without `CMS_TEST_POSTGRES_URL` it skips — a setup state.
 *
 * Pictures: on the bucket (`S3_*`) a second run finds every picture by its name and leaves every
 * work unchanged (TASKS.md 25.5's two runs against `indies_gallery_<suffix>`). On local disk —
 * this test — Payload renames some uploads on their way in (`-1` suffixes), so the second run
 * cannot find those by name and re-links them: the works' `images` are the only change it may
 * make, and this test holds it to that.
 */
import { rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { invalidationBatch } from '@engine/cache'
import { getPayload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { server, startGalleryStack, type GalleryStack } from '../db/migrated-stack.test-support'
import { galleryDatabaseRefusal } from './guard'
import { seedGalleryLayer } from './run'

describe.skipIf(!server)('the gallery seed, on the gallery database', () => {
  let stack: GalleryStack

  beforeAll(async () => {
    // The media folder this process uploads to under vitest (`@engine/cms-core` media): a process
    // id the system reused may find an earlier run's files there, and Payload would then rename
    // this run's uploads (`-1`), which a second seed could not find by name.
    rmSync(join(tmpdir(), 'indies-test-media', String(process.pid)), {
      recursive: true,
      force: true,
    })
    stack = await startGalleryStack('seed', (config, key) => getPayload({ config, key }))
  }, 180_000)
  afterAll(() => stack?.stop(), 60_000)

  it('is the gallery database', async () => {
    expect(await galleryDatabaseRefusal(stack.payload)).toBeNull()
  })

  it('seeds the vocabulary and the sample once, published; a second run changes nothing', async () => {
    const { payload } = stack
    const context = invalidationBatch().context()
    const first = await seedGalleryLayer('gallery-sample', { payload, publish: true, context })
    expect(first.vocabulary?.siteSettings).toBe('seeded')
    expect(first.vocabulary?.places.created).toBeGreaterThan(0)
    expect(first.vocabulary?.published?.held).toEqual([])
    expect(first.imports[0]?.counts).toMatchObject({ new: 49, updated: 0, held: 0 })
    expect(first.masters?.skipped).toMatch(/masters bucket/)

    const second = await seedGalleryLayer('gallery-sample', { payload, publish: true, context })
    expect(second.vocabulary).toMatchObject({
      places: { created: 0 },
      terms: { created: 0 },
      makers: { created: 0 },
      siteSettings: 'present',
      published: { places: 0, terms: 0, makers: 0, held: [] },
    })
    expect(second.imports[0]?.counts).toMatchObject({ new: 0, held: 0 })
    const changed = (second.imports[0]?.rows ?? []).flatMap((row) =>
      (row.changes ?? []).map((change) => change.column),
    )
    expect(new Set(changed)).toEqual(new Set(changed.length > 0 ? ['images'] : []))
    expect(second.marked).toBe(0)

    const published = await payload.count({
      collection: 'works',
      overrideAccess: true,
      where: { _status: { equals: 'published' } },
    })
    expect(published.totalDocs).toBe(49)
    expect((await payload.count({ collection: 'works', overrideAccess: true })).totalDocs).toBe(49)
  }, 600_000)
})
