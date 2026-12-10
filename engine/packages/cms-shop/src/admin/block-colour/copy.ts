/**
 * Copy for a page block's background colour picker (`./field.jsx`). Every key is bilingual
 * (AGENTS.md: "Copy lives in keyed lexicon files, never in components").
 */
type Bilingual = { readonly en: string; readonly id: string }

const COPY = {
  pick: { en: 'Pick a colour', id: 'Pilih warna' },
  hex: { en: 'Hex code', id: 'Kode hex' },
  clear: { en: 'Use the usual colour', id: 'Pakai warna biasa' },
  usual: { en: 'Usual colour', id: 'Warna biasa' },
} satisfies Record<string, Bilingual>

export type BlockColourKey = keyof typeof COPY

/** The words for `key` in the admin's language (English when it is not Indonesian). */
export function L(key: BlockColourKey, language: string | undefined): string {
  return COPY[key][language === 'id' ? 'id' : 'en']
}
