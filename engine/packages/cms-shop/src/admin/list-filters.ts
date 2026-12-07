/**
 * The quick filters each of the shop's lists shows (`@engine/cms-core/admin/list-filters`; the
 * owner's request, 2026-12-07: "each list with the filters it needs"). A select's options and a
 * field's words come from the collection itself; a time is when a record changed or was made, in
 * the words that fit it (an order placed, a lead received). A list not named here shows its status,
 * if it has drafts, and when it last changed.
 */
import type { ListFilterSpecs } from '@engine/cms-core/admin/list-filters/plugin'

const changed = { type: 'time', field: 'updatedAt' } as const
const made = (en: string, id: string) =>
  ({ type: 'time', field: 'createdAt', label: { en, id } }) as const

export const SHOP_LIST_FILTERS: ListFilterSpecs = {
  pages: [{ type: 'status' }, changed],
  articles: [{ type: 'status' }, changed],
  products: [
    { type: 'status' },
    { type: 'boolean', field: 'bestSeller', label: { en: 'Best seller', id: 'Terlaris' } },
    changed,
  ],
  categories: [
    { type: 'status' },
    { type: 'boolean', field: 'wallDecor', label: { en: 'Wall decor', id: 'Dekorasi dinding' } },
    changed,
  ],
  themes: [{ type: 'status' }, changed],
  discounts: [
    { type: 'select', field: 'kind' },
    { type: 'boolean', field: 'active', label: { en: 'Active', id: 'Aktif' } },
    changed,
  ],
  orders: [
    { type: 'select', field: 'status' },
    { type: 'select', field: 'channel' },
    made('Placed', 'Dipesan'),
  ],
  leads: [
    { type: 'select', field: 'kind' },
    { type: 'select', field: 'status' },
    made('Received', 'Diterima'),
  ],
  partners: [{ type: 'select', field: 'status' }, { type: 'select', field: 'kind' }, changed],
  stores: [
    { type: 'select', field: 'region', label: { en: 'Region', id: 'Wilayah' } },
    { type: 'boolean', field: 'active' },
    { type: 'boolean', field: 'listed' },
  ],
  users: [
    { type: 'select', field: 'role' },
    { type: 'boolean', field: 'active', label: { en: 'Active', id: 'Aktif' } },
  ],
  'chat-sessions': [{ type: 'select', field: 'outcome' }, made('Started', 'Dimulai')],
  media: [{ type: 'select', field: 'kind' }, made('Uploaded', 'Diunggah')],
  'payment-events': [{ type: 'select', field: 'source' }, made('Received', 'Diterima')],
  'order-notifications': [{ type: 'select', field: 'status' }, made('Sent', 'Dikirim')],
  'activity-log': [{ type: 'select', field: 'action' }, made('When', 'Kapan')],
  redirects: [changed],
}
