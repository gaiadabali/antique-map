/**
 * The newsletter's Brevo settings, read on the server only (the owner, 2026-12-10, in place of
 * Mailchimp): the API key the owner saved in the site settings (sealed, `./secret`), the list, and
 * the double opt-in switch with its template and page. The host's environment wins when it carries
 * a key (`BREVO_API_KEY`).
 */
import type { Payload } from 'payload'

import { openSetting } from './secret'

export { openSetting, sealSetting } from './secret'

export type BrevoSettings = {
  readonly apiKey: string
  readonly listId: unknown
  readonly doubleOptIn: boolean
  readonly templateId: unknown
  readonly redirectUrl: unknown
}

type Stored = {
  readonly apiKeySealed?: unknown
  readonly listId?: unknown
  readonly doubleOptIn?: unknown
  readonly templateId?: unknown
  readonly redirectUrl?: unknown
}

/** The saved settings, or `null` when the key or the list is missing or the key unreadable. */
export async function brevoSettings(payload: Payload): Promise<BrevoSettings | null> {
  const settings = (await payload.findGlobal({
    slug: 'site-settings',
    // The sealed key is read by the server alone: no user's access reaches it.
    overrideAccess: true,
    showHiddenFields: true,
    select: { shop: { brevo: true } },
    depth: 0,
  } as never)) as { shop?: { brevo?: Stored } }
  const stored = settings.shop?.brevo ?? {}
  const apiKey = openSetting(stored.apiKeySealed)
  if (!apiKey || stored.listId === null || stored.listId === undefined) return null
  return {
    apiKey,
    listId: stored.listId,
    doubleOptIn: stored.doubleOptIn === true,
    templateId: stored.templateId,
    redirectUrl: stored.redirectUrl,
  }
}
