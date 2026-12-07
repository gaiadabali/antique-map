/**
 * The plugins registry (PARALLEL-TRACKS.md §1). SCH's own plugin — media storage — is listed
 * here; a lane that needs a Payload plugin exports it from its package's barrel
 * (`@engine/<pkg>/plugins`) and the SCH lead adds the barrel's line.
 *
 * A plugin must not shape the schema by environment: whatever it adds, it adds the same in the
 * build as in a serving process — the storage plugin's `alwaysInsertFields` is the example
 * (`./storage`). `@payloadcms/plugin-ecommerce` is never registered (ARCHITECTURE.md §5).
 */
import type { Plugin } from 'payload'

import { uniqueEntries, type RegistryEntry } from '@engine/cms-core/registries/entries'
import { listFiltersPlugin } from '@engine/cms-core/admin/list-filters/plugin'
import { activityLogPlugin } from '@engine/cms-core/collections/activity-log'
import { SHOP_LIST_FILTERS } from '@engine/cms-shop/admin/list-filters'
import { mediaStoragePlugin } from '@engine/cms-core/registries/storage'

type Env = Readonly<Record<string, string | undefined>>

export function pluginEntries(env: Env): readonly RegistryEntry<Plugin>[] {
  return [
    // SCH — S3-compatible media storage (R2 / MinIO), every upload collection
    { name: 'media-storage', owner: 'SCH', value: mediaStoragePlugin(env) },
    // After the others, so it hooks every collection and global they leave (the owner's request,
    // 2026-12-07).
    { name: 'activity-log', owner: 'SCH', value: activityLogPlugin() },
    // The quick filters above every list, the log's included, each list with its own (2026-12-07).
    {
      name: 'list-filters',
      owner: 'SCH',
      value: listFiltersPlugin('@engine/cms/admin/views#ListQuickFilters', SHOP_LIST_FILTERS),
    },
  ]
}

export function registeredPlugins(
  env: Env,
  entries: readonly RegistryEntry<Plugin>[] = pluginEntries(env),
): Plugin[] {
  return uniqueEntries('plugins', entries)
}
