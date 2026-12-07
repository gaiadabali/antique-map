/**
 * The shop CMS's registries: its collections and globals checked
 * (`@engine/cms-core/registries/checks`), its admin views (`../admin/registry`), its plugins — the
 * media storage, every upload collection to the shop's own bucket (PLAN-V2 Q3), and the activity log
 * (`@engine/cms-core/collections/activity-log`) — and its jobs:
 * none yet (the payment sweeps and reconcile run from the cron routes, `../shop/payments/http`).
 */
import { checkedCollections, checkedGlobals } from '@engine/cms-core/registries/checks'
import { uniqueEntries, type RegistryEntry } from '@engine/cms-core/registries/entries'
import { listFiltersPlugin } from '@engine/cms-core/admin/list-filters/plugin'
import { activityLogPlugin } from '@engine/cms-core/collections/activity-log'
import { SHOP_LIST_FILTERS } from '../admin/list-filters'
import { mediaStoragePlugin } from '@engine/cms-core/registries/storage'
import type { AdminViewConfig, CollectionConfig, GlobalConfig, Plugin } from 'payload'

import { SHOP_ADMIN_VIEWS } from '../admin/registry'
import { SHOP_COLLECTIONS } from '../collections'
import { SHOP_GLOBALS } from '../globals'

type Env = Readonly<Record<string, string | undefined>>

export const shopCollections = (): CollectionConfig[] => checkedCollections(SHOP_COLLECTIONS)

export const shopGlobals = (): GlobalConfig[] => checkedGlobals(SHOP_GLOBALS)

/** `admin.components.views`, keyed by each entry's name. */
export function shopAdminViews(
  entries: readonly RegistryEntry<AdminViewConfig>[] = SHOP_ADMIN_VIEWS,
): Record<string, AdminViewConfig> {
  const views = uniqueEntries('admin.views', entries)
  return Object.fromEntries(entries.map((entry, i) => [entry.name, views[i]!]))
}

export function shopPlugins(env: Env): Plugin[] {
  return uniqueEntries('plugins', [
    { name: 'media-storage', owner: 'SCH', value: mediaStoragePlugin(env) },
    // After the others, so it hooks every collection and global they leave (the owner's request,
    // 2026-12-07).
    { name: 'activity-log', owner: 'SCH', value: activityLogPlugin() },
    // The quick filters above every list, the log's included, each list with its own (2026-12-07).
    {
      name: 'list-filters',
      owner: 'SCH',
      value: listFiltersPlugin('@engine/cms-shop/admin/views#ListQuickFilters', SHOP_LIST_FILTERS),
    },
  ])
}
