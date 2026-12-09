/**
 * The newsletter submit hands a saved sign-up — and only a saved one — to `onSaved` (the Mailchimp
 * hand-off, 2026-12-09).
 */
import { describe, expect, it, vi } from 'vitest'

import type { LeadDeps } from '@engine/site/leads'

import { TURNSTILE_FIELD } from '../partnership/state'
import { handleNewsletterForm } from './submit'

const deps = (pass = true): LeadDeps => ({
  now: () => new Date('2026-12-09T03:00:00.000Z'),
  verifyTurnstile: async () => pass,
  allow: () => true,
  store: { create: async () => ({ id: 1 }) },
  notify: async () => undefined,
  log: () => undefined,
})

const form = (fields: Record<string, string>) => {
  const data = new FormData()
  for (const [name, value] of Object.entries(fields)) data.set(name, value)
  return data
}

const FIELDS = { email: 'ayu@example.com', locale: 'id', consent: 'on', [TURNSTILE_FIELD]: 'token' }

describe('handleNewsletterForm', () => {
  it('hands the saved address and language on', async () => {
    const onSaved = vi.fn()
    const state = await handleNewsletterForm(deps(), form(FIELDS), '203.0.113.9', onSaved)
    expect(state.status).toBe('success')
    expect(onSaved).toHaveBeenCalledWith({ email: 'ayu@example.com', locale: 'id' })
  })

  it('hands nothing on when the sign-up is refused', async () => {
    const onSaved = vi.fn()
    await handleNewsletterForm(deps(false), form(FIELDS), '203.0.113.9', onSaved)
    await handleNewsletterForm(deps(), form({ ...FIELDS, consent: '' }), '203.0.113.9', onSaved)
    expect(onSaved).not.toHaveBeenCalled()
  })
})
