/**
 * The shop's tracking snippets (the owner's request, 2026-12-08: "paste the snippet into the head,
 * as I always do", replacing the ID fields). What a vendor hands out — Google Tag Manager, the
 * Google tag, the Meta Pixel — is `<script>` tags and a `<noscript>` fallback; that is all that is
 * taken. A snippet is read into plain parts, checked when it is saved and again before the site
 * writes it (`@engine/storefront` `sites/shop/shell/tracking-tags`):
 *
 * - `<script>`: inline code, or an `https:` `src`, with only the harmless attributes below. The site
 *   gives each script the page's CSP nonce; nothing in the snippet can set it.
 * - `<noscript>`: only `<img>` and `<iframe>` with an `https:` `src` — rebuilt from their
 *   attributes, never written as pasted.
 * - HTML comments are dropped. Anything else — another tag, an `on…` handler, a `javascript:` URL
 *   — refuses the whole snippet, with the reason.
 *
 * A pasted script runs on every visitor's page: this is the owner's to set alone (all of
 * `site-settings` is owner-only), and every save is in the activity log.
 */

export type SnippetScript = {
  /** `https:` URL of an external script, or `null` for inline code. */
  readonly src: string | null
  /** The inline code, or `null` for an external script. */
  readonly code: string | null
  readonly attributes: Readonly<Record<string, string>>
}

export type TrackingSnippet = {
  readonly scripts: readonly SnippetScript[]
  /** Each `<noscript>`'s contents, rebuilt (safe to write as HTML). */
  readonly noscripts: readonly string[]
}

export type SnippetReading =
  | { readonly ok: true; readonly snippet: TrackingSnippet }
  | { readonly ok: false; readonly reason: string }

export const NO_SNIPPET: TrackingSnippet = { scripts: [], noscripts: [] }

/** Longest snippet kept: vendor snippets are a few hundred characters. */
export const SNIPPET_MAX_LENGTH = 20_000

const SCRIPT_ATTRIBUTES = new Set([
  'src',
  'async',
  'defer',
  'type',
  'id',
  'crossorigin',
  'referrerpolicy',
  'integrity',
  'charset',
])
const SCRIPT_TYPES = new Set(['', 'text/javascript', 'application/javascript'])
const FALLBACK_TAGS = new Set(['img', 'iframe'])
const FALLBACK_ATTRIBUTES = new Set([
  'src',
  'width',
  'height',
  'style',
  'alt',
  'title',
  'loading',
  'referrerpolicy',
])

const ENTITIES: Record<string, string> = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>' }

function decode(value: string): string {
  return value.replace(/&(amp|quot|apos|lt|gt|#39|#x27);/gi, (_, name: string) => {
    const key = name.toLowerCase()
    return key === '#39' || key === '#x27' ? "'" : (ENTITIES[key] ?? '')
  })
}

function escape(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function httpsUrl(value: string): boolean {
  try {
    return new URL(value).protocol === 'https:'
  } catch {
    return false
  }
}

const ATTRIBUTE = /([^\s"'=<>/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/gy

/** A tag's attributes, or the reason they are refused. */
function readAttributes(
  source: string,
  allowed: (name: string) => boolean,
  tag: string,
): Record<string, string> | string {
  const attributes: Record<string, string> = {}
  let at = 0
  for (;;) {
    while (at < source.length && /[\s/]/.test(source[at]!)) at++
    if (at >= source.length) return attributes
    ATTRIBUTE.lastIndex = at
    const match = ATTRIBUTE.exec(source)
    if (!match) return `<${tag}> has an attribute that could not be read.`
    at = ATTRIBUTE.lastIndex
    const name = match[1]!.toLowerCase()
    if (name.startsWith('on')) return `<${tag}> may not carry an event handler (${name}).`
    if (!allowed(name)) return `<${tag}> may not carry the attribute "${name}".`
    attributes[name] = decode(match[2] ?? match[3] ?? match[4] ?? '')
  }
}

function readScript(attributeText: string, code: string): SnippetScript | string {
  const attributes = readAttributes(
    attributeText,
    (name) => SCRIPT_ATTRIBUTES.has(name) || /^data-[a-z0-9-]+$/.test(name),
    'script',
  )
  if (typeof attributes === 'string') return attributes
  if (!SCRIPT_TYPES.has((attributes.type ?? '').toLowerCase())) {
    return `<script type="${attributes.type}"> is not a script the site runs.`
  }
  const { src, ...rest } = attributes
  delete rest.type
  if (src !== undefined) {
    if (!httpsUrl(src)) return `<script src> must be an https:// address.`
    if (code.trim() !== '') return `A <script> has either a src or code inside, not both.`
    return { src, code: null, attributes: rest }
  }
  if (code.trim() === '') return `A <script> has neither a src nor code inside.`
  return { src: null, code, attributes: rest }
}

/** A `<noscript>`'s contents rebuilt from its `<img>` and `<iframe>` tags, or the refusal. */
function readFallback(source: string): string | { reason: string } {
  const parts: string[] = []
  let rest = source.replace(/<!--[\s\S]*?-->/g, '')
  for (;;) {
    rest = rest.trimStart()
    if (rest === '') return parts.join('')
    const open = /^<([a-z]+)\b([^>]*)>/i.exec(rest)
    const tag = open?.[1]?.toLowerCase()
    if (!open || !tag || !FALLBACK_TAGS.has(tag)) {
      return { reason: '<noscript> may hold only <img> and <iframe>.' }
    }
    const attributes = readAttributes(open[2]!, (name) => FALLBACK_ATTRIBUTES.has(name), tag)
    if (typeof attributes === 'string') return { reason: attributes }
    if (!attributes.src || !httpsUrl(attributes.src)) {
      return { reason: `<${tag} src> must be an https:// address.` }
    }
    rest = rest.slice(open[0].length)
    if (tag === 'iframe') {
      const close = /^\s*<\/iframe\s*>/i.exec(rest)
      if (!close) return { reason: '<iframe> inside <noscript> must be empty and closed.' }
      rest = rest.slice(close[0].length)
    }
    const text = Object.entries(attributes)
      .map(([name, value]) => `${name}="${escape(value)}"`)
      .join(' ')
    parts.push(tag === 'iframe' ? `<iframe ${text}></iframe>` : `<img ${text}>`)
  }
}

/** A pasted snippet read into its parts; empty or missing is no snippet. */
export function readTrackingSnippet(value: unknown): SnippetReading {
  const text = typeof value === 'string' ? value : ''
  if (text.length > SNIPPET_MAX_LENGTH) {
    return { ok: false, reason: `A snippet may be at most ${SNIPPET_MAX_LENGTH} characters.` }
  }
  const scripts: SnippetScript[] = []
  const noscripts: string[] = []
  let rest = text
  for (;;) {
    rest = rest.trimStart()
    if (rest === '') return { ok: true, snippet: { scripts, noscripts } }
    if (rest.startsWith('<!--')) {
      const end = rest.indexOf('-->')
      if (end < 0) return { ok: false, reason: 'An HTML comment is not closed.' }
      rest = rest.slice(end + 3)
      continue
    }
    const open = /^<(script|noscript)\b([^>]*)>/i.exec(rest)
    if (!open) {
      const found = /^<\/?([a-z][a-z0-9-]*)/i.exec(rest)?.[1]
      return {
        ok: false,
        reason: found
          ? `Only <script> and <noscript> tags can be pasted, not <${found.toLowerCase()}>.`
          : 'Only <script> and <noscript> tags can be pasted; there is text outside them.',
      }
    }
    const tag = open[1]!.toLowerCase()
    const body = rest.slice(open[0].length)
    const close = new RegExp(`</${tag}\\s*>`, 'i').exec(body)
    if (!close) return { ok: false, reason: `A <${tag}> is not closed.` }
    const inner = body.slice(0, close.index)
    rest = body.slice(close.index + close[0].length)
    if (tag === 'script') {
      const script = readScript(open[2]!, inner)
      if (typeof script === 'string') return { ok: false, reason: script }
      scripts.push(script)
    } else {
      if (open[2]!.trim() !== '') return { ok: false, reason: '<noscript> takes no attributes.' }
      const fallback = readFallback(inner)
      if (typeof fallback !== 'string') return { ok: false, reason: fallback.reason }
      if (fallback !== '') noscripts.push(fallback)
    }
  }
}

/** The snippet's parts, or none when it is refused (checked again before it is written). */
export function trackingSnippet(value: unknown): TrackingSnippet {
  const reading = readTrackingSnippet(value)
  return reading.ok ? reading.snippet : NO_SNIPPET
}

/** Two snippets (the head's and the body's) written as one, in order. */
export function joinSnippets(...snippets: readonly TrackingSnippet[]): TrackingSnippet {
  return {
    scripts: snippets.flatMap((snippet) => snippet.scripts),
    noscripts: snippets.flatMap((snippet) => snippet.noscripts),
  }
}
