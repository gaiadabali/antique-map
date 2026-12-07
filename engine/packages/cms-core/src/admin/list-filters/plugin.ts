/**
 * Puts the quick filters (`./view.jsx`) above every collection's list in a CMS: a plugin added to
 * its plugins, so a collection added later has them too. Payload's own records are left alone.
 * Each collection's rows are the CMS's choice (`byCollection`, keyed by slug) or the default
 * (`./specs`), carried on `custom.quickFilters`. A collection's own `beforeListTable` stays, the
 * filters after it. `component` is the path the CMS's import map knows them by: its own admin
 * barrel re-exports them (an app depends on its CMS, not on this package).
 */
import type { CollectionConfig, Plugin } from 'payload'

import type { QuickFilter } from './filters'
import { DEFAULT_FILTERS } from './specs'

type Slot = NonNullable<NonNullable<CollectionConfig['admin']>['components']>['beforeListTable']

export type ListFilterSpecs = Readonly<Record<string, readonly QuickFilter[]>>

const withFilters =
  (component: string, byCollection: ListFilterSpecs) =>
  (collection: CollectionConfig): CollectionConfig => {
    if (collection.slug.startsWith('payload-')) return collection
    const components = collection.admin?.components ?? {}
    const own = components.beforeListTable
    const slot = [...(Array.isArray(own) ? own : own ? [own] : []), component] as Slot
    return {
      ...collection,
      custom: {
        ...collection.custom,
        quickFilters: byCollection[collection.slug] ?? DEFAULT_FILTERS,
      },
      admin: { ...collection.admin, components: { ...components, beforeListTable: slot } },
    }
  }

export function listFiltersPlugin(component: string, byCollection: ListFilterSpecs = {}): Plugin {
  return (config) => ({
    ...config,
    collections: (config.collections ?? []).map(withFilters(component, byCollection)),
  })
}
