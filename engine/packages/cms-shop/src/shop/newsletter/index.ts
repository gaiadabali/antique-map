/**
 * The newsletter's Mailchimp settings, read on the server only (the owner, 2026-12-09): the API key
 * the owner saved in the site settings (sealed, `./secret`), the audience and the double opt-in
 * switch. The host's environment wins when it carries a key (`MAILCHIMP_API_KEY`).
 */
import type { Payload } from 'payload'

import { openSetting } from './secret'

export { openSetting, sealSetting } from './secret'

export type MailchimpSettings = {
  readonly apiKey: string
  readonly audienceId: string
  readonly doubleOptIn: boolean
}

type Stored = {
  readonly apiKeySealed?: unknown
  readonly audienceId?: unknown
  readonly doubleOptIn?: unknown
}

/** The saved settings, or `null` when the key or the audience is missing or unreadable. */
export async function mailchimpSettings(payload: Payload): Promise<MailchimpSettings | null> {
  const settings = (await payload.findGlobal({
    slug: 'site-settings',
    // The sealed key is read by the server alone: no user's access reaches it.
    overrideAccess: true,
    showHiddenFields: true,
    select: { shop: { mailchimp: true } },
    depth: 0,
  } as never)) as { shop?: { mailchimp?: Stored } }
  const stored = settings.shop?.mailchimp ?? {}
  const apiKey = openSetting(stored.apiKeySealed)
  const audienceId = typeof stored.audienceId === 'string' ? stored.audienceId.trim() : ''
  if (!apiKey || audienceId === '') return null
  return { apiKey, audienceId, doubleOptIn: stored.doubleOptIn !== false }
}
