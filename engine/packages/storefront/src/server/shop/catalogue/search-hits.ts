/**
 * Where a search's words were found in a result (the owner, 2026-12-09): in the name — the card
 * marks them there — or else in the description, as a short excerpt around the first match, or
 * else in the SKU. Pure: the search read (`./search`) hands in the texts it matched, the card
 * (`sites/shop/browse/product-card`) marks the words with `markParts`.
 *
 * The words are matched as one phrase, case-folded, exactly as the SQL matches them; the visitor's
 * words only ever become a literal pattern (escaped), never markup.
 */
import type { SearchMatch } from './search'

/** What a result's card says about its match: an excerpt, or the SKU, or nothing (the name). */
export type SearchHitVM = {
  /** A few words of the description around the match, `…` where it is cut; `null` if the name matched. */
  readonly excerpt: string | null
  /** The SKU, when only it matched. */
  readonly sku: string | null
}

/** The characters an excerpt shows on each side of the match, at most. */
const RADIUS = 60

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** A case-insensitive matcher for the visitor's words as one literal phrase; `null` for none. */
export function matcherOf(query: string): RegExp | null {
  const words = query.trim()
  return words === '' ? null : new RegExp(escape(words), 'giu')
}

/** A text cut into runs, each marked when it is the words. */
export function markParts(
  text: string,
  query: string,
): readonly { readonly text: string; readonly mark: boolean }[] {
  const matcher = matcherOf(query)
  if (matcher === null) return [{ text, mark: false }]
  const parts: { text: string; mark: boolean }[] = []
  let at = 0
  for (const found of text.matchAll(matcher)) {
    const start = found.index
    if (start > at) parts.push({ text: text.slice(at, start), mark: false })
    parts.push({ text: found[0], mark: true })
    at = start + found[0].length
  }
  if (at < text.length) parts.push({ text: text.slice(at), mark: false })
  return parts.length === 0 ? [{ text, mark: false }] : parts
}

/** A few words of `text` around the first match of `query`, cut at word ends; `null` if none. */
export function excerptAround(text: string, query: string, radius = RADIUS): string | null {
  const matcher = matcherOf(query)
  if (matcher === null) return null
  const flat = text.replace(/\s+/g, ' ').trim()
  const found = matcher.exec(flat)
  if (found === null) return null
  let start = Math.max(0, found.index - radius)
  let end = Math.min(flat.length, found.index + found[0].length + radius)
  // Cut at a word's end, never through one (but never past the match itself).
  if (start > 0) {
    const space = flat.indexOf(' ', start)
    if (space !== -1 && space < found.index) start = space + 1
  }
  if (end < flat.length) {
    const space = flat.lastIndexOf(' ', end)
    if (space > found.index + found[0].length) end = space
  }
  return `${start > 0 ? '…' : ''}${flat.slice(start, end)}${end < flat.length ? '…' : ''}`
}

/** Where the words were found: the name (nothing more to say), the description, or the SKU. */
export function searchHit(query: string, match: SearchMatch): SearchHitVM {
  const matcher = matcherOf(query)
  if (matcher === null || matcher.test(match.name)) return { excerpt: null, sku: null }
  const excerpt = excerptAround(match.description, query)
  if (excerpt !== null) return { excerpt, sku: null }
  matcher.lastIndex = 0
  return { excerpt: null, sku: matcher.test(match.sku) ? match.sku : null }
}
