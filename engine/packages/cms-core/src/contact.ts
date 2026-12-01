/**
 * A visitor's contact details as typed, normalised one way wherever they are stored (SECURITY.md
 * V1): the shop's checkout (`@engine/cms-shop/orders`) and both sites' leads (`@engine/site/leads`)
 * read a number through this, so the `leads` collection and an order hold it alike. Moved here from
 * the shop's checkout so the gallery's app never loads the shop's CMS for it (PLAN-V2 §3). Pure.
 */

const E164 = /^\+[1-9]\d{7,14}$/

/**
 * A WhatsApp number as typed → E.164, or `null` if it cannot be one. A foreign number is accepted
 * (buyers are often visitors); a local `08…` becomes `+628…`.
 */
export function normaliseWhatsApp(input: unknown): string | null {
  if (typeof input !== 'string' || input.length > 40) return null
  let digits = input.trim().replace(/[\s\-().]/g, '')
  if (digits.startsWith('00')) digits = `+${digits.slice(2)}`
  else if (digits.startsWith('0')) digits = `+62${digits.slice(1)}`
  else if (digits.startsWith('62')) digits = `+${digits}`
  else if (digits.startsWith('8')) digits = `+62${digits}`
  return E164.test(digits) ? digits : null
}
