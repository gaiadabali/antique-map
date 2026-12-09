/**
 * The `activity-log` collection — who did what in the admin, and when (the owner's request,
 * 2026-12-07): every document made, changed, published, unpublished or deleted and every setting
 * changed by a signed-in staff member, and every sign-in, accepted or refused. Each row names the
 * person, the action, the record and the fields changed — names only, never values (`./record`).
 * Written by the server alone (`./plugin`); the owner reads it, nobody edits or deletes a row from
 * the admin or the API.
 */
import type { CollectionConfig } from 'payload'

import { hiddenFromAllButOwner } from '../../access/hidden'
import { isOwner } from '../../access/user-roles'
import { ADMIN_GROUPS } from '../../admin/groups'
import { ACTIVITY_ACTION_LABELS, ACTIVITY_ACTIONS } from './record'
import { ACTIVITY_LOG_SLUG } from './slug'

export const ACTIVITY_LOG_ACCESS = {
  read: isOwner,
  create: () => false,
  update: () => false,
  delete: () => false,
} as const

export const ActivityLog: CollectionConfig = {
  slug: ACTIVITY_LOG_SLUG,
  labels: {
    singular: { en: 'Activity', id: 'Aktivitas' },
    plural: { en: 'Activity log', id: 'Log aktivitas' },
  },
  access: ACTIVITY_LOG_ACCESS,
  timestamps: true,
  admin: {
    group: ADMIN_GROUPS.technical,
    hidden: hiddenFromAllButOwner,
    useAsTitle: 'summary',
    defaultColumns: ['createdAt', 'userEmail', 'action', 'target', 'docTitle', 'fields'],
    listSearchableFields: ['userEmail', 'docTitle', 'target', 'fields'],
    pagination: { defaultLimit: 50 },
    description: {
      en: 'Who did what in the admin, newest first: each change, publish and delete by a staff member, and each sign-in. Field names only — never the values. Read-only.',
      id: 'Siapa melakukan apa di admin, terbaru di atas: setiap perubahan, penerbitan dan penghapusan oleh staf, serta setiap login. Hanya nama kolom — tidak pernah isinya. Hanya bisa dibaca.',
    },
  },
  defaultSort: '-createdAt',
  fields: [
    {
      name: 'summary',
      type: 'text',
      label: { en: 'Summary', id: 'Ringkasan' },
      admin: { readOnly: true },
    },
    {
      name: 'action',
      type: 'select',
      required: true,
      index: true,
      label: { en: 'Action', id: 'Tindakan' },
      options: ACTIVITY_ACTIONS.map((value) => ({ value, label: ACTIVITY_ACTION_LABELS[value] })),
      admin: { readOnly: true },
    },
    {
      name: 'user',
      type: 'relationship',
      relationTo: 'users',
      label: { en: 'Staff member', id: 'Staf' },
      admin: { readOnly: true },
    },
    {
      name: 'userEmail',
      type: 'text',
      index: true,
      label: { en: 'Email', id: 'Email' },
      admin: {
        readOnly: true,
        description: {
          en: 'As it was at the time, so the row stays readable if the account is removed.',
          id: 'Seperti saat itu, agar baris tetap terbaca bila akunnya dihapus.',
        },
      },
    },
    {
      name: 'target',
      type: 'text',
      index: true,
      label: { en: 'Where', id: 'Di mana' },
      admin: { readOnly: true },
    },
    {
      name: 'docId',
      type: 'text',
      label: { en: 'Record id', id: 'Id data' },
      admin: { readOnly: true },
    },
    {
      name: 'docTitle',
      type: 'text',
      label: { en: 'Record', id: 'Data' },
      admin: { readOnly: true },
    },
    {
      name: 'fields',
      type: 'text',
      label: { en: 'Fields changed', id: 'Kolom yang diubah' },
      admin: { readOnly: true },
    },
    {
      name: 'locale',
      type: 'text',
      label: { en: 'Language', id: 'Bahasa' },
      admin: { readOnly: true },
    },
  ],
}
