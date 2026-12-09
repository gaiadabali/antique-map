/**
 * The Mailchimp hand-off (the owner, 2026-12-09): configured only with both keys, one upsert by the
 * address's hash, double opt-in unless switched off, the address and language only, and a failure
 * that never throws.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'

import { mailchimpConfig, memberHash, subscribeToMailchimp } from './mailchimp'

const ENV = { MAILCHIMP_API_KEY: 'abc123-us21', MAILCHIMP_AUDIENCE_ID: 'a1b2c3' }

afterEach(() => vi.restoreAllMocks())

describe('mailchimpConfig', () => {
  it('needs both keys, and reads the data centre from the key', () => {
    expect(mailchimpConfig({})).toBeNull()
    expect(mailchimpConfig({ MAILCHIMP_API_KEY: 'abc123-us21' })).toBeNull()
    expect(mailchimpConfig({ ...ENV, MAILCHIMP_API_KEY: 'no-suffix-here' })).toBeNull()
    expect(mailchimpConfig(ENV)).toEqual({
      apiKey: 'abc123-us21',
      dc: 'us21',
      audienceId: 'a1b2c3',
      doubleOptIn: true,
    })
    expect(mailchimpConfig({ ...ENV, MAILCHIMP_DOUBLE_OPT_IN: 'false' })?.doubleOptIn).toBe(false)
  })
})

describe('subscribeToMailchimp', () => {
  it('upserts the member by the lowercased address, pending, with the address and language only', async () => {
    const fetcher = vi.fn(async () => ({ ok: true, status: 200 }))
    const config = mailchimpConfig(ENV)!
    const outcome = await subscribeToMailchimp(
      config,
      { email: ' Ayu@Example.com ', locale: 'id' },
      fetcher,
    )
    expect(outcome).toBe('pending')
    const [url, init] = fetcher.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe(
      `https://us21.api.mailchimp.com/3.0/lists/a1b2c3/members/${memberHash('ayu@example.com')}`,
    )
    expect(init.method).toBe('PUT')
    expect(JSON.parse(String(init.body))).toEqual({
      email_address: 'Ayu@Example.com',
      status_if_new: 'pending',
      language: 'id',
    })
    expect(String((init.headers as Record<string, string>).authorization)).toMatch(/^Basic /)
  })

  it('subscribes at once when double opt-in is off', async () => {
    const fetcher = vi.fn(async () => ({ ok: true, status: 200 }))
    const config = mailchimpConfig({ ...ENV, MAILCHIMP_DOUBLE_OPT_IN: 'false' })!
    expect(await subscribeToMailchimp(config, { email: 'a@b.co', locale: 'en' }, fetcher)).toBe(
      'subscribed',
    )
  })

  it('reads a refusal or a failed call as failed, and logs no address', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const config = mailchimpConfig(ENV)!
    const refused = vi.fn(async () => ({ ok: false, status: 400 }))
    expect(await subscribeToMailchimp(config, { email: 'a@b.co', locale: 'en' }, refused)).toBe(
      'failed',
    )
    const down = vi.fn(async () => {
      throw new Error('timeout')
    })
    expect(await subscribeToMailchimp(config, { email: 'a@b.co', locale: 'en' }, down)).toBe(
      'failed',
    )
    expect(warn.mock.calls.flat().join(' ')).not.toContain('a@b.co')
  })
})
