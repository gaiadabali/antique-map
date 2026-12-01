/**
 * The collections every CMS has, from `@engine/cms-core`'s factories, as the gallery's CMS takes
 * them (PLAN-V2 §4.1): no `site` on any of them — this database holds the gallery alone.
 *
 * - **users** — the gallery's roles `owner` and `editor`; no store, so no store field.
 * - **media** — the public images, each held to the master it was processed from
 *   (`./media/master`), and the derivative pipeline after an upload; no product intake (the shop's).
 * - **leads** — what a gallery visitor asks or offers: about a work, selling to us, a general
 *   contact, the chat; each about works.
 * - **redirects**, **events**, **chat-sessions** — the gallery's own.
 */
import { ADMIN_GROUPS } from '@engine/cms-core/admin/groups'
import { chatSessionsCollection } from '@engine/cms-core/collections/chat-sessions'
import { eventsCollection } from '@engine/cms-core/collections/events'
import { leadsCollection } from '@engine/cms-core/collections/leads'
import { mediaCollection } from '@engine/cms-core/collections/media'
import { derivativesAfterUpload } from '@engine/cms-core/collections/media/pipeline-hook'
import { redirectsCollection } from '@engine/cms-core/collections/redirects'
import { usersCollection } from '@engine/cms-core/collections/users'

import { masterField, matchItsMaster } from './media/master'

/** The gallery's staff: the owner and the editors (PLAN-V2 §4.1). */
export const GALLERY_ROLES = ['owner', 'editor'] as const

export const Users = usersCollection({
  group: ADMIN_GROUPS.settings,
  roles: GALLERY_ROLES,
  roleNotes: {
    owner: {
      en: 'Owner: everything, including staff, settings, leads and an antique’s asking price.',
      id: 'Pemilik: semuanya, termasuk staf, pengaturan, prospek, dan harga jual barang antik.',
    },
    editor: {
      en: 'Editor: the catalogue and the content.',
      id: 'Editor: katalog dan konten.',
    },
  },
}) satisfies { slug: 'users' }

export const Media = mediaCollection({
  group: ADMIN_GROUPS.content,
  intakeFields: [masterField],
  beforeValidate: [matchItsMaster],
  // After the response: the derivatives and tiles of a new or replaced file.
  afterChange: [derivativesAfterUpload],
}) satisfies { slug: 'media' }

export const Leads = leadsCollection({
  // Beside the works they are about: the gallery has no orders.
  group: ADMIN_GROUPS.gallery,
  kinds: ['ask', 'sell', 'contact', 'chat'],
  items: 'works',
}) satisfies { slug: 'leads' }

export const Redirects = redirectsCollection({
  group: ADMIN_GROUPS.technical,
}) satisfies { slug: 'redirects' }

export const Events = eventsCollection({ group: ADMIN_GROUPS.technical }) satisfies {
  slug: 'events'
}

export const ChatSessions = chatSessionsCollection({
  group: ADMIN_GROUPS.settings,
  items: 'works',
}) satisfies { slug: 'chat-sessions' }
