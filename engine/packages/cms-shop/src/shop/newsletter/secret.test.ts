/**
 * A secret saved in the site settings (the newsletter key, 2026-12-09): sealed under a key derived
 * from `ORDER_LINK_KEY`, opened only under the same one, never the order links' own key.
 */
import { describe, expect, it } from 'vitest'

import { createOrderLinkKey, openToken } from '../orders/link-key'
import { openSetting, sealSetting } from './secret'

const ENV = { ORDER_LINK_KEY: Buffer.alloc(32, 7).toString('base64') }
const OTHER = { ORDER_LINK_KEY: Buffer.alloc(32, 9).toString('base64') }

describe('sealSetting / openSetting', () => {
  it('round-trips, and never stores the value in the clear', () => {
    const sealed = sealSetting('abc123-us21', ENV)
    expect(sealed).not.toContain('abc123')
    expect(openSetting(sealed, ENV)).toBe('abc123-us21')
  })

  it('opens nothing under another key, nor with the order links’ own key', () => {
    const sealed = sealSetting('abc123-us21', ENV)
    expect(openSetting(sealed, OTHER)).toBeNull()
    expect(openToken(sealed, createOrderLinkKey(ENV.ORDER_LINK_KEY))).toBeNull()
  })

  it('reads anything else, or a missing key, as nothing', () => {
    expect(openSetting(null, ENV)).toBeNull()
    expect(openSetting('', ENV)).toBeNull()
    expect(openSetting('v1.bad', ENV)).toBeNull()
    expect(openSetting(sealSetting('x', ENV), {})).toBeNull()
  })
})
