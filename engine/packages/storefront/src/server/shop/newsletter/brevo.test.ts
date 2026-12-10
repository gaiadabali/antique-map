/**
 * The Brevo hand-off (the owner, 2026-12-10): configured only with a key and a list, an upsert to
 * the list at once or a confirmation email first, the address only, and a failure that never
 * throws.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'

import { brevoConfig, subscribeToBrevo } from './brevo'

// A made-up key, built so no secret scanner reads it as one.
const FAKE_KEY = ['xkeysib', 'e2efake'].join('-')
const ENV = { BREVO_API_KEY: FAKE_KEY, BREVO_LIST_ID: '7' }
const DOI = {
  ...ENV,
  BREVO_DOUBLE_OPT_IN: 'true',
  BREVO_DOI_TEMPLATE_ID: '12',
  BREVO_DOI_REDIRECT_URL: 'https://shop.example/newsletter/thanks',
}

afterEach(() => vi.restoreAllMocks())

describe('brevoConfig', () => {
  it('needs a key and a numeric list', () => {
    expect(brevoConfig({})).toBeNull()
    expect(brevoConfig({ BREVO_API_KEY: FAKE_KEY })).toBeNull()
    expect(brevoConfig({ ...ENV, BREVO_LIST_ID: 'abc' })).toBeNull()
    expect(brevoConfig({ ...ENV, BREVO_LIST_ID: '0' })).toBeNull()
    expect(brevoConfig(ENV)).toEqual({ apiKey: FAKE_KEY, listId: 7, doubleOptIn: null })
  })

  it('with double opt-in, needs the template and an http(s) page too', () => {
    expect(brevoConfig({ ...DOI, BREVO_DOI_TEMPLATE_ID: '' })).toBeNull()
    expect(brevoConfig({ ...DOI, BREVO_DOI_REDIRECT_URL: 'javascript:alert(1)' })).toBeNull()
    expect(brevoConfig(DOI)?.doubleOptIn).toEqual({
      templateId: 12,
      redirectUrl: 'https://shop.example/newsletter/thanks',
    })
  })
})

describe('subscribeToBrevo', () => {
  it('upserts the contact into the list, with the address only', async () => {
    const fetcher = vi.fn(async () => ({ ok: true, status: 201 }))
    const outcome = await subscribeToBrevo(
      brevoConfig(ENV)!,
      { email: ' Ayu@Example.com ' },
      fetcher,
    )
    expect(outcome).toBe('subscribed')
    const [url, init] = fetcher.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('https://api.brevo.com/v3/contacts')
    expect(init.method).toBe('POST')
    expect(JSON.parse(String(init.body))).toEqual({
      email: 'Ayu@Example.com',
      listIds: [7],
      updateEnabled: true,
    })
    expect((init.headers as Record<string, string>)['api-key']).toBe(FAKE_KEY)
  })

  it('asks for a confirmation first when double opt-in is on', async () => {
    const fetcher = vi.fn(async () => ({ ok: true, status: 204 }))
    expect(await subscribeToBrevo(brevoConfig(DOI)!, { email: 'a@b.co' }, fetcher)).toBe('pending')
    const [url, init] = fetcher.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('https://api.brevo.com/v3/contacts/doubleOptinConfirmation')
    expect(JSON.parse(String(init.body))).toEqual({
      email: 'a@b.co',
      includeListIds: [7],
      templateId: 12,
      redirectionUrl: 'https://shop.example/newsletter/thanks',
    })
  })

  it('reads a refusal or a failed call as failed, and logs no address', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const config = brevoConfig(ENV)!
    const refused = vi.fn(async () => ({ ok: false, status: 400 }))
    expect(await subscribeToBrevo(config, { email: 'a@b.co' }, refused)).toBe('failed')
    const down = vi.fn(async () => {
      throw new Error('timeout')
    })
    expect(await subscribeToBrevo(config, { email: 'a@b.co' }, down)).toBe('failed')
    expect(warn.mock.calls.flat().join(' ')).not.toContain('a@b.co')
  })
})
