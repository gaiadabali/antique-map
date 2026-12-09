/**
 * The share preview's reading of the form (`./share-preview.jsx`): the title, description and
 * picture a link to the record shares, as the storefront's metadata picks them — the record's own
 * search-engine words where set, else its name and first words, else the site's card. Pure, so the
 * choice is tested without a browser.
 */

/** Where in the form each part is read: the record's own, then what stands in for it. */
export type SharePaths = {
  readonly title: string
  readonly description: string
  readonly image: string
  readonly fallbackTitle?: string
  readonly fallbackDescription?: string
  readonly fallbackImage?: string
}

/** A form's state as Payload's `useFormFields` hands it: a value per field path. */
export type FormValues = Readonly<Record<string, { readonly value?: unknown } | undefined>>

export type ShareCard = {
  readonly title: string
  readonly description: string
  /** A media record's id, or `null` for the site's own card. */
  readonly imageId: number | string | null
  /** Which parts come from a stand-in, not the record's own sharing fields. */
  readonly fallback: {
    readonly title: boolean
    readonly description: boolean
    readonly image: boolean
  }
}

const TITLE_MAX = 70
const DESCRIPTION_MAX = 155

const text = (state: FormValues, path: string | undefined): string => {
  if (!path) return ''
  const value = state[path]?.value
  return typeof value === 'string' ? value.trim() : ''
}

const idOf = (value: unknown): number | string | null => {
  if (typeof value === 'number' || (typeof value === 'string' && value !== '')) return value
  if (typeof value === 'object' && value !== null && 'id' in value) {
    return idOf((value as { id: unknown }).id)
  }
  return null
}

/** A page's first words and first picture: its sections' text and image fields, top first. */
const LAYOUT_TEXT = /^layout\.(\d+)\.(?:lede|body)$/
const LAYOUT_IMAGE = /^layout\.(\d+)\.image$/

function firstOf(state: FormValues, pattern: RegExp, pick: (value: unknown) => unknown) {
  const found = Object.keys(state)
    .map((path) => ({ path, match: pattern.exec(path) }))
    .filter(({ match }) => match !== null)
    .sort((a, b) => Number(a.match![1]) - Number(b.match![1]) || a.path.localeCompare(b.path))
    .map(({ path }) => pick(state[path]?.value))
    .find((value) => value !== null && value !== '')
  return found ?? null
}

/** A text field's first paragraph (paragraphs are parted by an empty line), as the site shows it. */
const firstParagraph = (value: unknown): string | null =>
  typeof value === 'string' ? (value.trim().split(/\n\s*\n/)[0] ?? '').trim() : null

/** Text cut at the last space before `max`, an ellipsis marking the cut, as the site trims. */
export function clip(value: string, max: number): string {
  if (value.length <= max) return value
  const cut = value.slice(0, max)
  const space = cut.lastIndexOf(' ')
  return `${(space > 0 ? cut.slice(0, space) : cut).trimEnd()}…`
}

export function shareCardOf(state: FormValues, paths: SharePaths): ShareCard {
  const ownTitle = text(state, paths.title)
  const ownDescription = text(state, paths.description)
  const ownImage = idOf(state[paths.image]?.value)

  const standInDescription = paths.fallbackDescription
    ? text(state, paths.fallbackDescription)
    : String(firstOf(state, LAYOUT_TEXT, firstParagraph) ?? '')
  const standInImage = paths.fallbackImage
    ? idOf(state[paths.fallbackImage]?.value)
    : (firstOf(state, LAYOUT_IMAGE, idOf) as number | string | null)

  return {
    title: clip(ownTitle || text(state, paths.fallbackTitle), TITLE_MAX),
    description: clip(ownDescription || standInDescription, DESCRIPTION_MAX),
    imageId: ownImage ?? standInImage,
    fallback: {
      title: ownTitle === '',
      description: ownDescription === '',
      image: ownImage === null,
    },
  }
}

/** Where the focus keyword is looked for: what the card shares, and the page's address. */
export type KeywordCheck = {
  readonly part: 'title' | 'description' | 'address'
  readonly found: boolean
}

/** Lower case without accents: the combining marks NFKD splits off (U+0300–U+036F) dropped. */
const COMBINING = new RegExp('[\\u0300-\\u036f]', 'g')
const plain = (value: string): string =>
  value.normalize('NFKD').replace(COMBINING, '').toLowerCase()

/** The keyword as an address writes it: "Bali map print" → "bali-map-print". */
const asSlug = (value: string): string =>
  plain(value)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

/**
 * Whether the focus keyword appears in the shared title, the shared description and the address,
 * case and accents aside; none to check (`[]`) without a keyword.
 */
export function keywordChecks(
  state: FormValues,
  card: Pick<ShareCard, 'title' | 'description'>,
  keywordPath: string | undefined,
  slugPath: string | undefined,
): KeywordCheck[] {
  const keyword = text(state, keywordPath)
  if (keyword === '') return []
  const wanted = plain(keyword)
  const slug = asSlug(keyword)
  return [
    { part: 'title', found: plain(card.title).includes(wanted) },
    { part: 'description', found: plain(card.description).includes(wanted) },
    { part: 'address', found: slug !== '' && text(state, slugPath).includes(slug) },
  ]
}
