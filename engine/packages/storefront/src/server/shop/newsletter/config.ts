/**
 * Which Brevo list a sign-up joins (the owner, 2026-12-10): the host's environment when it carries
 * a full configuration (`BREVO_API_KEY`, `BREVO_LIST_ID`), else what the owner saved in the CMS
 * (Settings → Newsletter; the key sealed at rest, `@engine/cms-shop/newsletter`). Read after the
 * response, never while the visitor waits; any failure reads as "not configured".
 */
import 'server-only'

import { cms } from '@engine/cms/instance'
import { brevoSettings } from '@engine/cms-shop/newsletter'

import { brevoConfig, brevoConfigOf, type BrevoConfig } from './brevo'

export async function resolveBrevo(): Promise<BrevoConfig | null> {
  const fromEnv = brevoConfig()
  if (fromEnv) return fromEnv
  try {
    const saved = await brevoSettings(await cms())
    return saved ? brevoConfigOf(saved) : null
  } catch {
    return null
  }
}
