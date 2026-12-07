/**
 * A Google Maps short link (`https://maps.app.goo.gl/…`, `https://goo.gl/maps/…` — what the Maps
 * app's Share button gives a buyer on a phone) carries no coordinates: it only redirects to the
 * long link that does. This follows those redirects on the server, without reading any page, and
 * hands back the long link for `./geocode`'s parser.
 *
 * Only Google's own hosts are asked or followed (no other address is ever fetched from a buyer's
 * input), at most three hops, each with a timeout and no body read. Anything else — another host,
 * a loop, an error, a timeout — is `null`, and the buyer is asked for the link or coordinates again.
 */
const SHORT_HOSTS = new Set(['maps.app.goo.gl', 'goo.gl'])
const MAX_HOPS = 3
export const SHORT_LINK_TIMEOUT_MS = 5_000

/** A host a redirect may lead to: Google's, or its short-link hosts. */
const googleHost = (host: string) =>
  SHORT_HOSTS.has(host) || host === 'google.com' || host.endsWith('.google.com')

/** The URL, if `text` is a Google Maps short link; else `null`. */
export function shortLinkOf(text: string): URL | null {
  let url: URL
  try {
    url = new URL(text.trim())
  } catch {
    return null
  }
  if (url.protocol !== 'https:') return null
  if (url.hostname === 'maps.app.goo.gl') return url
  if (url.hostname === 'goo.gl' && url.pathname.startsWith('/maps/')) return url
  return null
}

/** One hop: the `Location` the server answers with, never following it itself. */
export type Hop = (url: string) => Promise<string | null>

const realHop: Hop = async (url) => {
  const response = await fetch(url, {
    method: 'GET',
    redirect: 'manual',
    signal: AbortSignal.timeout(SHORT_LINK_TIMEOUT_MS),
    headers: { accept: 'text/html' },
  })
  await response.body?.cancel().catch(() => undefined)
  return response.status >= 300 && response.status < 400 ? response.headers.get('location') : null
}

/** The long link a short link leads to, or `null`. Never throws. */
export async function resolveShortLink(text: string, hop: Hop = realHop): Promise<string | null> {
  const start = shortLinkOf(text)
  if (start === null) return null
  let current = start
  try {
    for (let i = 0; i < MAX_HOPS; i += 1) {
      const location = await hop(current.href)
      if (location === null) return null
      const next = new URL(location, current)
      if (next.protocol !== 'https:' || !googleHost(next.hostname)) return null
      if (!SHORT_HOSTS.has(next.hostname)) return next.href
      current = next
    }
  } catch {
    return null
  }
  return null
}
