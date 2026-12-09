/**
 * The shop's tracking snippets (the owner's request, 2026-12-08: Site settings → Tracking), written
 * on the shop's public pages. They arrive already read into parts (`@engine/site/site-settings`,
 * `@engine/cms-core/fields` `readTrackingSnippet`): scripts, inline or `https:` `src`, with only
 * harmless attributes, and `<noscript>` fallbacks rebuilt from `<img>`/`<iframe>` tags.
 *
 * Each script carries the page's CSP nonce (the request's own policy, set by the proxy), so
 * `strict-dynamic` also lets it load what it loads in turn; the policy allows the common tools'
 * hosts for the beacons and pixels they send (`@engine/http/security`'s tracking hosts). After the
 * page is interactive, never before the shop's own scripts, in the order pasted.
 */
import Script from 'next/script'
import { headers } from 'next/headers'

import type { SnippetScript, TrackingSnippet } from '@engine/site/site-settings'

/** The nonce of the request's CSP, which Next also gives its own scripts. */
async function nonceOf(): Promise<string | undefined> {
  const policy = (await headers()).get('content-security-policy') ?? ''
  return policy.match(/'nonce-([^']+)'/)?.[1]
}

/** HTML attribute names as React spells them; `async`/`defer` are moot for an inserted script. */
const REACT_NAMES: Record<string, string | null> = {
  crossorigin: 'crossOrigin',
  referrerpolicy: 'referrerPolicy',
  charset: 'charSet',
  async: null,
  defer: null,
  id: null,
}

function reactAttributes(script: SnippetScript): Record<string, string> {
  const props: Record<string, string> = {}
  for (const [name, value] of Object.entries(script.attributes)) {
    const reactName = name in REACT_NAMES ? REACT_NAMES[name] : name
    if (reactName) props[reactName] = value
  }
  return props
}

export async function TrackingTags({ snippet }: { readonly snippet: TrackingSnippet }) {
  if (snippet.scripts.length === 0 && snippet.noscripts.length === 0) return null
  const nonce = await nonceOf()
  return (
    <>
      {snippet.scripts.map((script, index) => {
        const id = script.attributes.id ?? `tracking-${index}`
        const props = reactAttributes(script)
        return script.src ? (
          <Script
            key={id}
            id={id}
            src={script.src}
            strategy="afterInteractive"
            nonce={nonce}
            {...props}
          />
        ) : (
          <Script key={id} id={id} strategy="afterInteractive" nonce={nonce} {...props}>
            {script.code ?? ''}
          </Script>
        )
      })}
      {snippet.noscripts.map((html, index) => (
        // Rebuilt from checked `<img>`/`<iframe>` attributes, escaped — never the pasted text.
        <noscript key={`tracking-noscript-${index}`} dangerouslySetInnerHTML={{ __html: html }} />
      ))}
    </>
  )
}
