import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { DRAFTED_ACCESS } from '@engine/cms-core/access'
import type { AdminViewConfig, Plugin, TaskConfig } from 'payload'
import { describe, expect, it } from 'vitest'

import { registeredCollections, registeredGlobals } from './collections'
import {
  DuplicateRegistryEntry,
  uniqueEntries,
  type RegistryEntry,
} from '@engine/cms-core/registries/entries'
import { jobTasks } from './jobs'
import { registeredPlugins } from './plugins'
import { uploadCollectionSlugs } from '@engine/cms-core/registries/storage'
import { ADMIN_VIEWS, adminViews } from './views'

const task = (slug: string) => ({ slug, handler: async () => ({ output: {} }) }) as TaskConfig

describe('registry entries', () => {
  it('refuse a name registered twice, naming both owners', () => {
    const entries: RegistryEntry<number>[] = [
      { name: 'tiles', owner: 'MED', value: 1 },
      { name: 'tiles', owner: 'SIS', value: 2 },
    ]
    expect(() => uniqueEntries('jobs.tasks', entries)).toThrow(DuplicateRegistryEntry)
    expect(() => uniqueEntries('jobs.tasks', entries)).toThrow(/by MED and by SIS/)
  })

  it('keep a job registered under its own slug', () => {
    expect(jobTasks([{ name: 'tiles', owner: 'MED', value: task('tiles') }])).toHaveLength(1)
    expect(() => jobTasks([{ name: 'tiles', owner: 'MED', value: task('derivatives') }])).toThrow(
      /slug "derivatives"/,
    )
  })

  it('key admin views by name, and refuse a second view of one name', () => {
    const view = {
      Component: '@engine/cms/admin/views/desk#Desk',
      path: '/desk',
    } as AdminViewConfig
    expect(adminViews([{ name: 'desk', owner: 'ADM', value: view }])).toEqual({ desk: view })
    expect(() =>
      adminViews([
        { name: 'desk', owner: 'ADM', value: view },
        { name: 'desk', owner: 'SCH', value: view },
      ]),
    ).toThrow(DuplicateRegistryEntry)
    // The default registry (ADMIN_VIEWS, `./views.ts`): the orders panel (TASKS.md 7.2), keyed by name.
    expect(adminViews()).toEqual(
      Object.fromEntries(ADMIN_VIEWS.map((entry) => [entry.name, entry.value])),
    )
  })

  it('list SCH’s media storage, activity-log and list-filters plugins, and refuse a duplicate', () => {
    expect(registeredPlugins({})).toHaveLength(3)
    const plugin = ((config) => config) as Plugin
    expect(() =>
      registeredPlugins({}, [
        { name: 'media-storage', owner: 'SCH', value: plugin },
        { name: 'media-storage', owner: 'MED', value: plugin },
      ]),
    ).toThrow(DuplicateRegistryEntry)
  })
})

/**
 * The collections the config holds after TASKS.md 3.4 (2.4's stubs are gone; 3.4 adds pages,
 * redirects, leads, partners, chat-sessions, events), in the sidebar's group order (3.6.b, D1 of
 * `docs/gates/3.6.md`; reordered by the CMS clarity pass): Gallery, Shop, Stores and stock, Orders,
 * Leads and partners, Photos and tags, Content, Settings, Technical records.
 */
const SLUGS = [
  'works',
  'makers',
  'places',
  'products',
  'categories',
  'themes',
  'discounts',
  'stores',
  'stock-levels',
  'orders',
  'order-notifications',
  'leads',
  'partners',
  'chat-sessions',
  'terms',
  'media',
  'masters',
  'pages',
  'articles',
  'redirects',
  'users',
  'events',
  'payment-events',
]

describe('the registered collections', () => {
  it('are the built collections, in the sidebar order', () => {
    expect(registeredCollections().map((c) => c.slug)).toEqual(SLUGS)
  })

  it('lists the site-settings, shop-header and shop-footer globals', () => {
    expect(registeredGlobals().map((g) => g.slug)).toEqual([
      'site-settings',
      'shop-header',
      'shop-footer',
    ])
  })

  it('give every collection its own collections/<slug>/index.ts, its slug written literally', () => {
    const here = path.dirname(fileURLToPath(import.meta.url))
    // The shop's collections live in `@engine/cms-shop`, the gallery's in `@engine/cms-gallery`
    // (PLAN-V2 §4.1), this CMS's own here.
    const dirs = [
      path.resolve(here, '../collections'),
      path.resolve(here, '../../../cms-shop/src/collections'),
      path.resolve(here, '../../../cms-gallery/src/collections'),
    ]
    for (const slug of SLUGS) {
      const files = dirs.map((dir) => path.join(dir, slug, 'index.ts'))
      const file = files.find((each) => fs.existsSync(each)) ?? files[0]!
      expect(fs.existsSync(file), file).toBe(true)
      expect(fs.readFileSync(file, 'utf8')).toMatch(new RegExp(`slug: '${slug}'`))
    }
  })

  it('refuse a slug listed twice', () => {
    const all = registeredCollections()
    expect(() => registeredCollections([...all, all[0]!])).toThrow(/"works" is listed twice/)
    const global = { slug: 'site-settings', fields: [] }
    expect(() => registeredGlobals([global, global])).toThrow(/listed twice/)
  })

  it('store only upload collections in the bucket — media alone; masters is plain (8.3)', () => {
    expect(uploadCollectionSlugs({ collections: registeredCollections() })).toEqual(['media'])
  })
})

describe('drafts need staff-only draft access (S4)', () => {
  const drafted = { slug: 'works', fields: [], versions: { drafts: true } }

  it('refuses a drafts collection or global without read and readVersions', () => {
    expect(() => registeredCollections([drafted])).toThrow(/access\.read \/ access\.readVersions/)
    const readOnly = { ...drafted, access: { read: DRAFTED_ACCESS.read } }
    expect(() => registeredCollections([readOnly])).toThrow(/readVersions/)
    expect(() =>
      registeredGlobals([{ slug: 'homepage', fields: [], versions: { drafts: true } }]),
    ).toThrow(/global "homepage"/)
  })

  it('accepts DRAFTED_ACCESS', () => {
    const ok = { ...drafted, access: { ...DRAFTED_ACCESS } }
    expect(registeredCollections([ok])[0]).toBe(ok)
  })
})
