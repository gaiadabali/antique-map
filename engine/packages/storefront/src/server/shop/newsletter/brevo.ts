/**
 * The newsletter's Brevo list (the owner, 2026-12-10, in place of Mailchimp). A sign-up is a lead of
 * kind `newsletter` first (the record of the consent, TASKS.md 28.2); once that is saved, the
 * address is added to the Brevo list after the response (`after`, so the visitor never waits on it).
 *
 * - **At once** (the default): `POST /v3/contacts` with `updateEnabled`, an upsert, so the same
 *   address twice is one contact. Brevo keeps an unsubscribed contact blacklisted: this form never
 *   subscribes them again (it never sends `emailBlacklisted`).
 * - **Double opt-in**, when the owner switches it on: `POST /v3/contacts/doubleOptinConfirmation`
 *   with the owner's confirmation template and the page the link leads to; Brevo adds the contact
 *   to the list only once it is confirmed.
 * - Only the address is sent — never a name, the IP or anything else.
 * - The key and the list: the owner's, saved in the CMS (Settings → Newsletter, the key sealed at
 *   rest; `./config`), or the host's `BREVO_API_KEY` and `BREVO_LIST_ID`, which win; with neither
 *   nothing leaves the machine (dev, CI). A failure is logged without the address and never reaches
 *   the visitor: the lead is still kept, and can be exported (Leads → export) and imported into
 *   Brevo by hand.
 */
export type BrevoConfig = {
  readonly apiKey: string
  readonly listId: number
  /** Present when sign-ups confirm by email first. */
  readonly doubleOptIn: { readonly templateId: number; readonly redirectUrl: string } | null
}

export type BrevoOutcome = 'pending' | 'subscribed' | 'failed'

type Fetcher = (url: string, init: RequestInit) => Promise<Pick<Response, 'ok' | 'status'>>

const API = 'https://api.brevo.com/v3'
const TIMEOUT_MS = 5_000

/** A positive whole number from a field or a variable, else `null`. */
export function positiveId(value: unknown): number | null {
  const text = typeof value === 'number' ? String(value) : typeof value === 'string' ? value : ''
  if (!/^\s*\d+\s*$/.test(text)) return null
  const id = Number(text.trim())
  return Number.isSafeInteger(id) && id > 0 ? id : null
}

/** An http(s) address, else `null`. */
export function webAddress(value: unknown): string | null {
  if (typeof value !== 'string' || value.trim() === '') return null
  try {
    const url = new URL(value.trim())
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.toString() : null
  } catch {
    return null
  }
}

/**
 * A configuration from its values, or `null` when the key or the list is not usable — or when
 * double opt-in is on without its template and page (nothing is sent rather than skip the
 * confirmation the owner asked for).
 */
export function brevoConfigOf(values: {
  readonly apiKey: string
  readonly listId: unknown
  readonly doubleOptIn: boolean
  readonly templateId?: unknown
  readonly redirectUrl?: unknown
}): BrevoConfig | null {
  const apiKey = values.apiKey.trim()
  const listId = positiveId(values.listId)
  if (apiKey === '' || /\s/.test(apiKey) || listId === null) return null
  if (!values.doubleOptIn) return { apiKey, listId, doubleOptIn: null }
  const templateId = positiveId(values.templateId)
  const redirectUrl = webAddress(values.redirectUrl)
  if (templateId === null || redirectUrl === null) return null
  return { apiKey, listId, doubleOptIn: { templateId, redirectUrl } }
}

/** The configuration from the host's environment, or `null` when it is not (fully) set. */
export function brevoConfig(
  env: Record<string, string | undefined> = process.env,
): BrevoConfig | null {
  return brevoConfigOf({
    apiKey: env.BREVO_API_KEY ?? '',
    listId: env.BREVO_LIST_ID ?? '',
    doubleOptIn: env.BREVO_DOUBLE_OPT_IN === 'true',
    templateId: env.BREVO_DOI_TEMPLATE_ID,
    redirectUrl: env.BREVO_DOI_REDIRECT_URL,
  })
}

/** Adds the address to the list, or asks it to confirm first. Never throws. */
export async function subscribeToBrevo(
  config: BrevoConfig,
  member: { readonly email: string },
  fetcher: Fetcher = fetch,
): Promise<BrevoOutcome> {
  const email = member.email.trim()
  const doi = config.doubleOptIn
  const [path, body, outcome]: [string, object, BrevoOutcome] = doi
    ? [
        '/contacts/doubleOptinConfirmation',
        {
          email,
          includeListIds: [config.listId],
          templateId: doi.templateId,
          redirectionUrl: doi.redirectUrl,
        },
        'pending',
      ]
    : ['/contacts', { email, listIds: [config.listId], updateEnabled: true }, 'subscribed']
  try {
    const response = await fetcher(`${API}${path}`, {
      method: 'POST',
      headers: {
        'api-key': config.apiKey,
        accept: 'application/json',
        'content-type': 'application/json',
      },
      body: JSON.stringify(body),
      redirect: 'error',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    if (response.ok) return outcome
    console.warn(`[newsletter] Brevo refused a sign-up (HTTP ${response.status})`)
    return 'failed'
  } catch {
    console.warn('[newsletter] Brevo did not answer a sign-up')
    return 'failed'
  }
}
