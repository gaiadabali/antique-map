/**
 * The shop's newsletter settings (the owner, 2026-12-09): the Mailchimp audience sign-ups join.
 * The owner alone sees or changes them.
 *
 * The API key is **write-only**. The group's own hook (`sealKey`, run before its fields are saved)
 * seals what was typed into `apiKey` into `apiKeySealed` (`shop/newsletter/secret`) — a field no
 * user can read, hidden in the admin — keeps its last four characters in `apiKeyHint`, and empties
 * `apiKey` itself, so the key in the clear is never stored and never shown again. Left blank, the
 * saved key stays; "Remove the saved key" clears it (and is never left ticked). The host's
 * `MAILCHIMP_API_KEY`, when set, wins over this one.
 */
import { ownerOnlyField } from '@engine/cms-core/access'
import type { Field, FieldHook } from 'payload'

import { sealSetting } from '../../../shop/newsletter/secret'

type Mailchimp = {
  apiKey?: unknown
  removeApiKey?: unknown
  apiKeySealed?: unknown
  apiKeyHint?: unknown
  [field: string]: unknown
}

const asGroup = (value: unknown): Mailchimp =>
  typeof value === 'object' && value !== null ? (value as Mailchimp) : {}

/** The group as saved: the typed key sealed, the saved one kept, or removed — never in the clear. */
export const sealKey: FieldHook = ({ value, previousValue }) => {
  const next = { ...asGroup(value) }
  const before = asGroup(previousValue)
  const typed = typeof next.apiKey === 'string' ? next.apiKey.trim() : ''
  if (next.removeApiKey === true) {
    next.apiKeySealed = null
    next.apiKeyHint = null
  } else if (typed !== '') {
    next.apiKeySealed = sealSetting(typed)
    next.apiKeyHint = `…${typed.slice(-4)}`
  } else {
    next.apiKeySealed = before.apiKeySealed ?? null
    next.apiKeyHint = before.apiKeyHint ?? null
  }
  next.apiKey = null
  next.removeApiKey = false
  return next
}

const noOne = () => false
const owner = { read: ownerOnlyField, create: ownerOnlyField, update: ownerOnlyField }

export const newsletterFields: Field[] = [
  {
    name: 'mailchimp',
    type: 'group',
    label: { en: 'Mailchimp', id: 'Mailchimp' },
    access: owner,
    hooks: { beforeChange: [sealKey] },
    admin: {
      description: {
        en: 'Newsletter sign-ups are kept as leads and also added to this Mailchimp audience. Mailchimp → Profile → Extras → API keys gives the key; Audience → Settings → Audience name and defaults gives the audience ID.',
        id: 'Pendaftar newsletter disimpan sebagai lead dan juga ditambahkan ke audience Mailchimp ini. Kunci API ada di Mailchimp → Profile → Extras → API keys; Audience ID ada di Audience → Settings → Audience name and defaults.',
      },
    },
    fields: [
      {
        name: 'apiKey',
        type: 'text',
        label: { en: 'API key', id: 'Kunci API' },
        access: owner,
        admin: {
          autoComplete: 'off',
          description: {
            en: 'Paste the key to save it. It is stored encrypted and never shown again; leave this blank to keep the saved key.',
            id: 'Tempel kuncinya untuk menyimpan. Kunci disimpan terenkripsi dan tidak pernah ditampilkan lagi; biarkan kosong untuk tetap memakai kunci yang tersimpan.',
          },
        },
      },
      {
        name: 'apiKeyHint',
        type: 'text',
        label: { en: 'Saved key', id: 'Kunci tersimpan' },
        access: owner,
        admin: {
          readOnly: true,
          placeholder: '—',
          description: { en: 'Its last four characters.', id: 'Empat karakter terakhirnya.' },
        },
      },
      {
        name: 'removeApiKey',
        type: 'checkbox',
        label: { en: 'Remove the saved key', id: 'Hapus kunci tersimpan' },
        access: owner,
      },
      {
        name: 'apiKeySealed',
        type: 'text',
        access: { read: noOne, create: ownerOnlyField, update: ownerOnlyField },
        admin: { hidden: true },
      },
      {
        name: 'audienceId',
        type: 'text',
        label: { en: 'Audience ID', id: 'Audience ID' },
        access: owner,
        validate: (value: unknown) =>
          value === null ||
          value === undefined ||
          value === '' ||
          /^[a-z0-9]+$/i.test(String(value))
            ? true
            : 'Letters and digits only, as Mailchimp shows it.',
      },
      {
        name: 'doubleOptIn',
        type: 'checkbox',
        defaultValue: true,
        label: {
          en: 'Ask new subscribers to confirm by email (double opt-in)',
          id: 'Minta pendaftar baru mengonfirmasi lewat email (double opt-in)',
        },
        access: owner,
      },
    ],
  },
]
