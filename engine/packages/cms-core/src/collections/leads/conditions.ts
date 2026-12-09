/**
 * When a lead's field shows in the admin (the owner's feedback of 2026-12-09: "the details show
 * fields the lead does not use"): a newsletter sign-up is its email and language alone; a field the
 * lead service left empty — WhatsApp on an email-only enquiry, the items, the chat session, the
 * status history before a first change — stays out of the form. Only the admin's view changes: the
 * data, the columns and the access are as before, and a field hidden by its condition keeps its
 * stored value on a save (Payload skips a hidden field's validation and leaves its value alone).
 */
type Data = { readonly kind?: unknown } & Readonly<Record<string, unknown>>

/** Something was stored: not empty text, not an empty list, not nothing. */
export function hasValue(value: unknown): boolean {
  if (value === undefined || value === null || value === '') return false
  return !(Array.isArray(value) && value.length === 0)
}

/** Every kind but a newsletter sign-up, which asks for an email address only. */
export const notNewsletter = (data: unknown): boolean =>
  (data as Data | undefined)?.kind !== 'newsletter'

/** A field of the record shown only when the record holds a value for it. */
export const whenSet =
  (name: string) =>
  (data: unknown): boolean =>
    hasValue((data as Data | undefined)?.[name])

/** A field of the contact group shown only when the group holds a value for it. */
export const whenSiblingSet =
  (name: string) =>
  (_data: unknown, sibling: unknown): boolean =>
    hasValue((sibling as Data | undefined)?.[name])

/** Never drawn: kept in the record and the export, of no use in the form. */
export const never = (): boolean => false
