/**
 * Which quick filters a list shows (`./filters`, `./view.jsx`), and where a filter's field and its
 * options are found. A CMS names each collection's rows (`@engine/cms-shop/admin/list-filters`);
 * any other collection gets the default — its status, when it has drafts, and when it last
 * changed. The rows ride on the collection's `custom.quickFilters` (`./plugin`), so the view reads
 * them with the rest of the collection's config.
 */
import type { QuickFilter } from './filters'

export const DEFAULT_FILTERS: readonly QuickFilter[] = [
  { type: 'status' },
  { type: 'time', field: 'updatedAt' },
]

type FieldLike = Record<string, unknown>

/**
 * A field by name at the top level of a collection — inside rows, collapsibles and unnamed tabs,
 * which do not change its path; never inside a named group or tab, whose fields have another path.
 */
export function fieldNamed(fields: unknown, name: string): FieldLike | null {
  if (!Array.isArray(fields)) return null
  for (const field of fields as FieldLike[]) {
    if (field.name === name) return field
    if (field.name !== undefined) continue
    if (Array.isArray(field.fields)) {
      const inner = fieldNamed(field.fields, name)
      if (inner) return inner
    }
    if (Array.isArray(field.tabs)) {
      for (const tab of field.tabs as FieldLike[]) {
        if (tab.name !== undefined) continue
        const inner = fieldNamed(tab.fields, name)
        if (inner) return inner
      }
    }
  }
  return null
}

type Label = string | { readonly [language: string]: string } | undefined

/** A label in the admin's language: a string, or one of its translations (English as the default). */
export function labelIn(label: unknown, language: 'en' | 'id', fallback: string): string {
  if (typeof label === 'string' && label.trim() !== '') return label
  if (label && typeof label === 'object') {
    const words = label as Exclude<Label, string | undefined>
    return words[language] ?? words.en ?? fallback
  }
  return fallback
}

/** A select field's options, as values and labels in the admin's language. */
export function optionsOf(
  field: FieldLike | null,
  language: 'en' | 'id',
): { readonly value: string; readonly label: string }[] {
  const options = field?.options
  if (!Array.isArray(options)) return []
  return options.map((option: unknown) =>
    typeof option === 'string'
      ? { value: option, label: option }
      : {
          value: String((option as FieldLike).value),
          label: labelIn(
            (option as FieldLike).label,
            language,
            String((option as FieldLike).value),
          ),
        },
  )
}
