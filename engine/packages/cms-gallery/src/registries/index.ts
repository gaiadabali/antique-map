/**
 * The gallery CMS's registries: its collections and globals checked
 * (`@engine/cms-core/registries/checks`), its plugins — the media storage, every upload collection
 * to the gallery's own bucket (PLAN-V2 Q3) — and its admin views and jobs: none yet (the leads
 * inbox, the catalogue wall and the seed screen move with the gallery's admin later in phase 25).
 */
import { checkedCollections, checkedGlobals } from '@engine/cms-core/registries/checks'
import { uniqueEntries } from '@engine/cms-core/registries/entries'
import { mediaStoragePlugin } from '@engine/cms-core/registries/storage'
import type { CollectionConfig, GlobalConfig, Plugin } from 'payload'

import { GALLERY_COLLECTIONS } from '../collections'
import { GALLERY_GLOBALS } from '../globals'

type Env = Readonly<Record<string, string | undefined>>

export const galleryCollections = (): CollectionConfig[] => checkedCollections(GALLERY_COLLECTIONS)

export const galleryGlobals = (): GlobalConfig[] => checkedGlobals(GALLERY_GLOBALS)

export function galleryPlugins(env: Env): Plugin[] {
  return uniqueEntries('plugins', [
    { name: 'media-storage', owner: 'SCH', value: mediaStoragePlugin(env) },
  ])
}
