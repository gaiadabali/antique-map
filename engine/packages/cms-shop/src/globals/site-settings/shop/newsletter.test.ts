/**
 * The newsletter settings (Brevo, 2026-12-10): the typed key is sealed and hinted and never kept
 * in the clear, a blank one keeps the saved key, "remove" clears it; no one reads the sealed key
 * back.
 */
import type { Field } from 'payload'
import { describe, expect, it } from 'vitest'

import { openSetting } from '../../../shop/newsletter/secret'
import { newsletterFields, sealKey } from './newsletter'

process.env.ORDER_LINK_KEY ??= Buffer.alloc(32, 7).toString('base64')

// A made-up key, built so no secret scanner reads it as one.
const FAKE_KEY = ['xkeysib', 'abc123defus21'].join('-')

const run = (value: Record<string, unknown>, previousValue: Record<string, unknown> = {}) =>
  sealKey({ value, previousValue } as never) as Record<string, unknown>

describe('the Brevo key', () => {
  it('seals a typed key, keeps its last four characters and empties the typed field', () => {
    const saved = run({ apiKey: ` ${FAKE_KEY} `, listId: 7 })
    expect(saved.apiKey).toBeNull()
    expect(String(saved.apiKeySealed)).not.toContain('abc123')
    expect(openSetting(saved.apiKeySealed)).toBe(FAKE_KEY)
    expect(saved.apiKeyHint).toBe('…us21')
    expect(saved.listId).toBe(7)
  })

  it('keeps the saved key when the field is left blank', () => {
    const saved = run({ apiKey: '' }, { apiKeySealed: 'v1.saved', apiKeyHint: '…us21' })
    expect(saved.apiKeySealed).toBe('v1.saved')
    expect(saved.apiKeyHint).toBe('…us21')
  })

  it('clears it on "remove", and never leaves "remove" ticked', () => {
    const saved = run({ removeApiKey: true, apiKey: 'x-us1' }, { apiKeySealed: 'v1.saved' })
    expect(saved.apiKeySealed).toBeNull()
    expect(saved.apiKeyHint).toBeNull()
    expect(saved.apiKey).toBeNull()
    expect(saved.removeApiKey).toBe(false)
  })

  it('is read back by no one', () => {
    const group = newsletterFields[0] as Field & {
      fields: (Field & { name: string; access?: { read?: () => boolean } })[]
    }
    const sealed = group.fields.find((each) => each.name === 'apiKeySealed')!
    expect(sealed.access!.read!()).toBe(false)
  })
})
