/**
 * The shop's newsletter settings (the owner, 2026-12-10, Brevo in place of Mailchimp): the Brevo
 * list sign-ups join. The owner alone sees or changes them.
 *
 * The API key is **write-only**. The group's own hook (`sealKey`, run before its fields are saved)
 * seals what was typed into `apiKey` into `apiKeySealed` (`shop/newsletter/secret`) — a field no
 * user can read, hidden in the admin — keeps its last four characters in `apiKeyHint`, and empties
 * `apiKey` itself, so the key in the clear is never stored and never shown again. Left blank, the
 * saved key stays; "Remove the saved key" clears it (and is never left ticked). The host's
 * `BREVO_API_KEY`, when set, wins over this one.
 */
import { ownerOnlyField } from '@engine/cms-core/access'
import type { Field, FieldHook } from 'payload'

import { sealSetting } from '../../../shop/newsletter/secret'

type KeyGroup = {
  apiKey?: unknown
  removeApiKey?: unknown
  apiKeySealed?: unknown
  apiKeyHint?: unknown
  [field: string]: unknown
}

const asGroup = (value: unknown): KeyGroup =>
  typeof value === 'object' && value !== null ? (value as KeyGroup) : {}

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
const withDoubleOptIn = (_: unknown, group: { doubleOptIn?: unknown } | undefined) =>
  group?.doubleOptIn === true

const isBlank = (value: unknown) => value === null || value === undefined || value === ''

/** A whole number above zero, as Brevo numbers its lists and templates. */
const wholeId = (value: unknown) =>
  isBlank(value) || (Number.isSafeInteger(value) && Number(value) > 0)
    ? true
    : 'A whole number, as Brevo shows it.'

export const newsletterFields: Field[] = [
  {
    name: 'brevo',
    type: 'group',
    label: { en: 'Brevo', id: 'Brevo' },
    access: owner,
    hooks: { beforeChange: [sealKey] },
    admin: {
      description: {
        en: 'Newsletter sign-ups are kept as leads and also added to this Brevo list. Brevo → SMTP & API → API Keys gives the key; Contacts → Lists shows each list’s ID.',
        id: 'Pendaftar newsletter disimpan sebagai lead dan juga ditambahkan ke list Brevo ini. Kunci API ada di Brevo → SMTP & API → API Keys; ID tiap list ada di Contacts → Lists.',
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
        name: 'listId',
        type: 'number',
        label: { en: 'List ID', id: 'ID list' },
        access: owner,
        validate: wholeId,
      },
      {
        name: 'doubleOptIn',
        type: 'checkbox',
        defaultValue: false,
        label: {
          en: 'Ask new subscribers to confirm by email (double opt-in)',
          id: 'Minta pendaftar baru mengonfirmasi lewat email (double opt-in)',
        },
        access: owner,
      },
      {
        name: 'templateId',
        type: 'number',
        label: { en: 'Confirmation template ID', id: 'ID template konfirmasi' },
        access: owner,
        validate: wholeId,
        admin: {
          condition: withDoubleOptIn,
          description: {
            en: 'The Brevo template (Double opt-in) that asks a subscriber to confirm. Without it, nothing is sent to Brevo.',
            id: 'Template Brevo (Double opt-in) yang meminta pendaftar mengonfirmasi. Tanpa ini, tidak ada yang dikirim ke Brevo.',
          },
        },
      },
      {
        name: 'redirectUrl',
        type: 'text',
        label: { en: 'Page after confirming', id: 'Halaman setelah konfirmasi' },
        access: owner,
        validate: (value: unknown) =>
          isBlank(value) || /^https?:\/\/\S+$/i.test(String(value))
            ? true
            : 'A full address, starting https://',
        admin: {
          condition: withDoubleOptIn,
          placeholder: 'https://',
          description: {
            en: 'Where the confirmation link leads, e.g. the shop’s home page.',
            id: 'Tujuan link konfirmasi, misalnya halaman utama toko.',
          },
        },
      },
    ],
  },
]
