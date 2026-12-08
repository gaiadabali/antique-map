/**
 * The shop's tracking snippets (the owner's request, 2026-12-08): what Google Tag Manager, the
 * Google tag, the Meta Pixel and the like hand out, pasted as given — the head part and the part
 * that goes after `<body>`. Only `<script>` tags and a `<noscript>` with `<img>` or `<iframe>` are
 * taken (`@engine/cms-core/fields` `readTrackingSnippet`, checked here when saved and again when
 * written); the site writes them on the shop's public pages only, never the admin, each script with
 * the page's CSP nonce (`@engine/storefront` `sites/shop/shell/tracking-tags`). A pasted script runs
 * on every visitor's page: owner only, as all of `site-settings` is. Empty: nothing written.
 */
import { readTrackingSnippet } from '@engine/cms-core/fields'
import type { Field, TextareaField } from 'payload'

type Bilingual = { readonly en: string; readonly id: string }

function snippetField(name: string, label: Bilingual, note: Bilingual): TextareaField {
  return {
    name,
    type: 'textarea',
    label,
    admin: { rows: 8, description: note, className: 'tracking-snippet' },
    validate: (value: unknown) => {
      const reading = readTrackingSnippet(value)
      return reading.ok ? true : reading.reason
    },
  }
}

export const trackingFields: Field[] = [
  {
    name: 'tracking',
    type: 'group',
    label: { en: 'Tracking snippets', id: 'Snippet pelacakan' },
    admin: {
      description: {
        en: 'Paste each tool’s snippet as its maker gives it (Google Tag Manager, Google tag, Meta Pixel…). Only <script> and <noscript> tags are taken. A tool that sends data to a new address also needs that address allowed by the site’s developer. Tell visitors on the privacy page which tools are used.',
        id: 'Tempel snippet tiap alat persis seperti yang diberikan pembuatnya (Google Tag Manager, Google tag, Meta Pixel…). Hanya tag <script> dan <noscript> yang diterima. Alat yang mengirim data ke alamat baru juga perlu alamat itu diizinkan oleh developer situs. Sebutkan di halaman privasi alat apa saja yang dipakai.',
      },
    },
    fields: [
      snippetField(
        'headSnippet',
        { en: 'Head snippet', id: 'Snippet head' },
        {
          en: 'What the tool says to paste into <head>. For Tag Manager: its first part, the <script>.',
          id: 'Yang diminta alat untuk ditempel di <head>. Untuk Tag Manager: bagian pertama, <script>-nya.',
        },
      ),
      snippetField(
        'bodySnippet',
        { en: 'Body snippet', id: 'Snippet body' },
        {
          en: 'What the tool says to paste right after <body>, if anything. For Tag Manager: its second part, the <noscript>.',
          id: 'Yang diminta alat untuk ditempel tepat setelah <body>, bila ada. Untuk Tag Manager: bagian kedua, <noscript>-nya.',
        },
      ),
    ],
  },
]
