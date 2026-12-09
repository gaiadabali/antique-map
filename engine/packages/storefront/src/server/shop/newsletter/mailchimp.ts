/**
 * The newsletter's Mailchimp audience (the owner, 2026-12-09). A sign-up is a lead of kind
 * `newsletter` first (the record of the consent, TASKS.md 28.2); once that is saved, the address is
 * added to the Mailchimp audience after the response (`after`, so the visitor never waits on it).
 *
 * - One call: `PUT /3.0/lists/{audience}/members/{md5(lowercased email)}` — an upsert, so the same
 *   address twice is one member. `status_if_new` only: an existing member keeps its status, so
 *   someone who unsubscribed is never subscribed again by this form.
 * - **Double opt-in by default** (`pending`: Mailchimp sends its confirmation email);
 *   `MAILCHIMP_DOUBLE_OPT_IN=false` subscribes at once, on the form's own consent box.
 * - Only the address and the language are sent — never a name, the IP or anything else.
 * - The key and the audience: the owner's, saved in the CMS (Settings → Newsletter, the key sealed
 *   at rest; `./config`), or the host's `MAILCHIMP_API_KEY` and `MAILCHIMP_AUDIENCE_ID`, which win;
 *   with neither nothing leaves the machine (dev, CI). A failure is logged without the address and never reaches the visitor: the lead
 *   is still kept, and can be exported (Leads → export) and imported into Mailchimp by hand.
 */
import { createHash } from 'node:crypto'

export type MailchimpConfig = {
  readonly apiKey: string
  /** The data centre, from the key's suffix (`…-us21` → `us21`). */
  readonly dc: string
  readonly audienceId: string
  readonly doubleOptIn: boolean
}

export type MailchimpOutcome = 'pending' | 'subscribed' | 'failed'

type Fetcher = (url: string, init: RequestInit) => Promise<Pick<Response, 'ok' | 'status'>>

const TIMEOUT_MS = 5_000

/** A configuration from its three values, or `null` when the key or the audience is not usable. */
export function mailchimpConfigOf(values: {
  readonly apiKey: string
  readonly audienceId: string
  readonly doubleOptIn: boolean
}): MailchimpConfig | null {
  const apiKey = values.apiKey.trim()
  const audienceId = values.audienceId.trim()
  const dc = /-([a-z]+\d+)$/.exec(apiKey)?.[1]
  if (!dc || !/^[a-z0-9]+$/i.test(audienceId)) return null
  return { apiKey, dc, audienceId, doubleOptIn: values.doubleOptIn }
}

/** The configuration from the host's environment, or `null` when it is not (fully) set. */
export function mailchimpConfig(
  env: Record<string, string | undefined> = process.env,
): MailchimpConfig | null {
  return mailchimpConfigOf({
    apiKey: env.MAILCHIMP_API_KEY ?? '',
    audienceId: env.MAILCHIMP_AUDIENCE_ID ?? '',
    doubleOptIn: env.MAILCHIMP_DOUBLE_OPT_IN !== 'false',
  })
}

/** Mailchimp's member id: the MD5 of the lowercased address. */
export const memberHash = (email: string): string =>
  createHash('md5').update(email.trim().toLowerCase()).digest('hex')

/** Adds (or leaves as it is) the address in the audience. Never throws. */
export async function subscribeToMailchimp(
  config: MailchimpConfig,
  member: { readonly email: string; readonly locale: 'en' | 'id' },
  fetcher: Fetcher = fetch,
): Promise<MailchimpOutcome> {
  const email = member.email.trim()
  const url =
    `https://${config.dc}.api.mailchimp.com/3.0/lists/${config.audienceId}` +
    `/members/${memberHash(email)}`
  const status = config.doubleOptIn ? 'pending' : 'subscribed'
  try {
    const response = await fetcher(url, {
      method: 'PUT',
      headers: {
        authorization: `Basic ${Buffer.from(`newsletter:${config.apiKey}`).toString('base64')}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        email_address: email,
        status_if_new: status,
        language: member.locale,
      }),
      redirect: 'error',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    if (response.ok) return status
    console.warn(`[newsletter] Mailchimp refused a sign-up (HTTP ${response.status})`)
    return 'failed'
  } catch {
    console.warn('[newsletter] Mailchimp did not answer a sign-up')
    return 'failed'
  }
}
