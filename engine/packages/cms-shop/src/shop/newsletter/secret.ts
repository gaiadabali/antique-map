/**
 * A secret the owner saves in the site settings (the newsletter's API key, the owner's choice of
 * 2026-12-09: entered in the CMS, not the host's .env), sealed at rest: AES-256-GCM under a key
 * derived (HKDF-SHA256) from `ORDER_LINK_KEY`, so it is never the order links' own key and a
 * database copy alone opens nothing. Rotating `ORDER_LINK_KEY` makes the saved value unreadable:
 * the owner enters it again.
 */
import { hkdfSync } from 'node:crypto'

import {
  createOrderLinkKey,
  openToken,
  ORDER_LINK_KEY_ENV,
  sealToken,
  type OrderLinkKey,
} from '../orders/link-key'

type Env = Readonly<Record<string, string | undefined>>

const INFO = 'site-settings secret v1'

function settingsKey(env: Env): OrderLinkKey {
  const base = createOrderLinkKey(env[ORDER_LINK_KEY_ENV] ?? '')
  const derived = Buffer.from(hkdfSync('sha256', base.secret, Buffer.alloc(0), INFO, 32))
  return createOrderLinkKey(derived.toString('base64'))
}

/** Seals `value`; throws when `ORDER_LINK_KEY` is missing (the boot check refuses that anyway). */
export const sealSetting = (value: string, env: Env = process.env): string =>
  sealToken(value, settingsKey(env))

/** Opens a sealed value, or `null` for anything it cannot open. Never throws. */
export function openSetting(sealed: unknown, env: Env = process.env): string | null {
  if (typeof sealed !== 'string' || sealed === '') return null
  try {
    return openToken(sealed, settingsKey(env))
  } catch {
    return null
  }
}
