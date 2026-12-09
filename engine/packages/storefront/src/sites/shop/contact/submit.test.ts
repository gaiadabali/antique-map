/**
 * The shop's contact submit on doubles: what the form posts becomes one `contact` lead for the shop
 * with the consent version, and the owner is notified; a form with a mistake never reaches
 * Turnstile; nothing in the request picks the site, the kind or the status; the rate limit holds.
 */
import { describe, expect, it } from 'vitest'

import type { LeadDeps, NewLeadRecord } from '@engine/site/leads'
import { LEAD_POSTS_PER_HOUR, PostLimiter } from '@engine/site/leads'

import { CONSENT_VERSION, TURNSTILE_FIELD } from './state'
import { handleContactForm } from './submit'

function setup(pass = true) {
  const created: NewLeadRecord[] = []
  const calls = { turnstile: 0, notify: 0 }
  const limiter = new PostLimiter()
  const deps: LeadDeps = {
    now: () => new Date('2026-12-09T03:00:00.000Z'),
    verifyTurnstile: async () => {
      calls.turnstile += 1
      return pass
    },
    allow: (key) => limiter.allow(key),
    store: {
      create: async (lead) => {
        created.push(lead)
        return { id: 7 }
      },
    },
    notify: async () => {
      calls.notify += 1
    },
    log: () => undefined,
  }
  return { deps, created, calls }
}

const form = (fields: Record<string, string>) => {
  const data = new FormData()
  for (const [key, value] of Object.entries(fields)) data.set(key, value)
  return data
}

const GOOD = {
  name: 'Ayu Lestari',
  email: 'ayu@example.test',
  whatsapp: '0812 3456 7890',
  message: 'Is the Bali tote back in stock?',
  locale: 'id',
  [TURNSTILE_FIELD]: 'XXXX.DUMMY.TOKEN.XXXX',
}

describe('handleContactForm', () => {
  it('makes a shop contact lead from the form and notifies the owner', async () => {
    const { deps, created, calls } = setup()
    const state = await handleContactForm(deps, form(GOOD), '203.0.113.9')
    expect(state.status).toBe('success')
    expect(created).toEqual([
      expect.objectContaining({
        kind: 'contact',
        site: 'shop',
        source: 'form',
        locale: 'id',
        name: 'Ayu Lestari',
        email: 'ayu@example.test',
        whatsapp: '+6281234567890',
        message: 'Is the Bali tote back in stock?',
        consentVersion: CONSENT_VERSION,
      }),
    ])
    expect(calls.notify).toBe(1)
  })

  it('takes nothing from the request that the form does not own', async () => {
    const { deps, created } = setup()
    await handleContactForm(
      deps,
      form({ ...GOOD, kind: 'sell', site: 'gallery', source: 'chat', status: 'closed' }),
      null,
    )
    expect(created[0]).toMatchObject({ kind: 'contact', site: 'shop', source: 'form' })
    expect(created[0]).not.toHaveProperty('status')
  })

  it('does not ask Turnstile about a form with a mistake, and keeps the values', async () => {
    const { deps, created, calls } = setup()
    const state = await handleContactForm(
      deps,
      form({ ...GOOD, email: '', whatsapp: '', message: '' }),
      null,
    )
    expect(state.errors).toEqual({ contact: 'lead.error.contact', message: 'lead.error.message' })
    expect(state.values.name).toBe('Ayu Lestari')
    expect(calls.turnstile).toBe(0)
    expect(created).toHaveLength(0)
  })

  it('answers a failed or missing security check with a form-level error', async () => {
    const failed = setup(false)
    const state = await handleContactForm(failed.deps, form(GOOD), null)
    expect(state).toMatchObject({ status: 'error', errors: { form: 'lead.error.challenge' } })
    expect(state.values.message).toBe('Is the Bali tote back in stock?')
    expect(failed.created).toHaveLength(0)

    const missing = setup()
    const { [TURNSTILE_FIELD]: _token, ...without } = GOOD
    expect((await handleContactForm(missing.deps, form(without), null)).errors).toEqual({
      form: 'lead.error.challenge',
    })
    expect(missing.created).toHaveLength(0)
  })

  it('answers the rate limit after LEAD_POSTS_PER_HOUR posts from one address', async () => {
    const { deps } = setup()
    for (let i = 0; i < LEAD_POSTS_PER_HOUR; i += 1) {
      expect((await handleContactForm(deps, form(GOOD), '198.51.100.7')).status).toBe('success')
    }
    const over = await handleContactForm(deps, form(GOOD), '198.51.100.7')
    expect(over.errors).toEqual({ form: 'lead.error.rate' })
  })
})
