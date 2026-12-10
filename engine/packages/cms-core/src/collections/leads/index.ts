/**
 * The `leads` collection factory — people the client should talk to (CONTENT-MODEL.md §6; AI.md
 * §4; SECURITY.md §2.2): the gallery's enquiries and sellers, the shop's partnerships, and chat
 * hand-offs on both (PLAN-V2.md §4.1).
 *
 * Created only by the server's lead service through the Local API; public REST create is refused.
 * Owner-only read/update/delete. Editors and store staff see nothing. Status changes append a
 * history row automatically (`./status-history`). What a CMS adds: the admin's blocks (its own
 * import-map components), what a lead may be about (`items`), its own relations (the shop's
 * partner) and endpoints.
 */
import type { CollectionConfig, CollectionSlug, Endpoint, Field } from 'payload'

import { hiddenFromAllButOwner } from '../../access/hidden'
import { isOwner } from '../../access/user-roles'
import { insertedAt, type SharedCollectionOptions } from '../options'
import { whenSet } from './conditions'
import { CONTACT_GROUP, FOLLOW_UP_FIELDS } from './fields'
import { LEAD_KIND_LABELS, LEAD_KINDS, SOURCE_LABELS, SOURCES, type LeadKind } from './kinds'
import { leadsExportEndpoint } from './export'
import { appendStatusHistory } from './status-history'

export { CONTACT_GROUP, FOLLOW_UP_FIELDS } from './fields'
export {
  LEAD_KIND_LABELS,
  LEAD_KINDS,
  LEAD_STATUS_HISTORY_LABELS,
  LEAD_STATUS_LABELS,
  LEAD_STATUSES,
  SOURCE_LABELS,
  SOURCES,
  type LeadKind,
  type LeadSource,
  type LeadStatus,
  type StatusHistoryRow,
} from './kinds'
export { appendStatusHistory } from './status-history'
export { hasValue, never, notNewsletter, whenSet, whenSiblingSet } from './conditions'
export { leadsExportEndpoint } from './export'

export const LEADS_ACCESS = {
  read: isOwner,
  create: isOwner,
  update: isOwner,
  delete: isOwner,
} as const

export type LeadsOptions = SharedCollectionOptions & {
  /** What a lead on this CMS may be, in the admin's order; every kind by default. */
  readonly kinds?: readonly LeadKind[]
  /** The admin's blocks at the top of the form — `ui` fields naming the CMS's own components. */
  readonly adminBlocks?: readonly Field[]
  /** What the person asked about: the collection(s) `items` relates to. */
  readonly items: CollectionSlug | CollectionSlug[]
  /** The CMS's own relations, after the chat session — the shop's partner. */
  readonly relations?: readonly Field[]
  /** The CMS's own endpoints — the shop's "create partner". */
  readonly endpoints?: Endpoint[]
  /** Where the CMS's import map finds the list's export link; cms-core's own by default. */
  readonly exportLink?: string
  /** The kinds the export form offers; the collection's own kinds by default. */
  readonly exportKinds?: readonly LeadKind[]
}

export function leadsCollection(options: LeadsOptions): CollectionConfig & { slug: 'leads' } {
  // A lead's site stays in the record (today's one CMS keeps both sites' leads), but not in the
  // form or the list: the admin opens its lists filtered to the shop (the owner, 2026-12-09).
  const site =
    options.site &&
    ({
      ...options.site,
      // Hidden, not conditional: a condition would make the required column optional in the schema.
      admin: { ...options.site.admin, hidden: true },
    } as Field)
  const kinds = options.kinds ?? LEAD_KINDS
  // Payload's own list (the owner's call, 2026-12-09: no inbox of its own), newest first; the
  // first column, the date, opens the lead, as every lead has one.
  const columns = [
    'createdAt',
    'kind',
    'payload.name',
    'payload.email',
    'payload.message',
    'status',
    'source',
  ]
  // Above the list, "Export CSV" with its own filter, offering this CMS's kinds; today's one CMS
  // shows (and exports) the shop's.
  const exportLink = {
    path: options.exportLink ?? '@engine/cms-core/admin/leads-export#LeadsExportLink',
    serverProps: {
      kinds: [...(options.exportKinds ?? kinds)],
      ...(options.site ? { site: 'shop' } : {}),
    },
  }
  return {
    slug: 'leads',
    labels: {
      singular: { en: 'Lead', id: 'Calon pembeli' },
      plural: { en: 'Leads', id: 'Calon pembeli' },
    },
    admin: {
      group: options.group,
      hidden: hiddenFromAllButOwner,
      useAsTitle: 'id',
      defaultColumns: columns,
      components: { beforeListTable: [exportLink] },
      description: {
        en: 'People the client should reply to: enquiries, sellers, partners and chat hand-offs.',
        id: 'Orang yang harus dijawab klien: pertanyaan, penjual, mitra, dan percakapan yang diteruskan.',
      },
    },
    defaultSort: '-createdAt',
    access: LEADS_ACCESS,
    // Every CMS's leads export as a spreadsheet (`./export`), with the CMS's own endpoints after.
    endpoints: [leadsExportEndpoint, ...(options.endpoints ?? [])],
    hooks: {
      beforeChange: [appendStatusHistory],
    },
    fields: [
      ...(options.adminBlocks ?? []),
      ...insertedAt<Field>(
        [
          {
            name: 'kind',
            type: 'select',
            required: true,
            options: kinds.map((value) => ({ value, label: LEAD_KIND_LABELS[value] })),
            admin: {
              position: 'sidebar',
              description: { en: 'What the person wants.', id: 'Apa yang diinginkan orang ini.' },
            },
          },
          {
            name: 'source',
            type: 'select',
            required: true,
            options: SOURCES.map((value) => ({ value, label: SOURCE_LABELS[value] })),
            admin: { position: 'sidebar' },
          },
        ],
        1,
        site,
      ),
      CONTACT_GROUP,
      {
        name: 'items',
        type: 'relationship',
        relationTo: options.items,
        hasMany: true,
        label: { en: 'Items', id: 'Barang' },
        admin: {
          condition: whenSet('items'),
          description: {
            en: 'Works or products the person asked about.',
            id: 'Barang yang ditanyakan orang ini.',
          },
        },
      } as Field,
      {
        name: 'chatSession',
        type: 'relationship',
        relationTo: 'chat-sessions',
        label: { en: 'Chat session', id: 'Sesi chat' },
        admin: { position: 'sidebar', condition: whenSet('chatSession') },
      },
      ...(options.relations ?? []),
      ...FOLLOW_UP_FIELDS,
    ],
  }
}
