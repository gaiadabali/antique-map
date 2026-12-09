/**
 * Which Mailchimp audience a sign-up joins (the owner, 2026-12-09): the host's environment when it
 * carries a full configuration (`MAILCHIMP_API_KEY`, `MAILCHIMP_AUDIENCE_ID`), else what the owner
 * saved in the CMS (Settings → Newsletter; the key sealed at rest, `@engine/cms-shop/newsletter`).
 * Read after the response, never while the visitor waits; any failure reads as "not configured".
 */
import 'server-only'

import { cms } from '@engine/cms/instance'
import { mailchimpSettings } from '@engine/cms-shop/newsletter'

import { mailchimpConfig, mailchimpConfigOf, type MailchimpConfig } from './mailchimp'

export async function resolveMailchimp(): Promise<MailchimpConfig | null> {
  const fromEnv = mailchimpConfig()
  if (fromEnv) return fromEnv
  try {
    const saved = await mailchimpSettings(await cms())
    return saved ? mailchimpConfigOf(saved) : null
  } catch {
    return null
  }
}
