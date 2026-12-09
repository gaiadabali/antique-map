/**
 * Which of a lead's fields the admin draws (the owner's feedback of 2026-12-09): a newsletter
 * sign-up shows no name or message; empty WhatsApp, items, chat session and status history stay out
 * of the form; the site and the consent version are never drawn; the partner only on a partnership.
 */
import type { Field } from 'payload'
import { describe, expect, it } from 'vitest'

import { ADMIN_GROUPS } from '../../admin/groups'
import { leadsCollection } from './index'

type Condition = (data: unknown, sibling: unknown, context: unknown) => boolean
type Named = { name?: string; fields?: Field[]; admin?: { condition?: Condition } }

const site: Field = { name: 'site', type: 'select', options: ['gallery', 'shop'] }
const leads = leadsCollection({ group: ADMIN_GROUPS.orders, items: 'products', site })

function field(path: string): Named {
  let fields = leads.fields as Named[]
  let found: Named | undefined
  for (const part of path.split('.')) {
    found = fields.find((each) => each.name === part)
    fields = (found?.fields ?? []) as Named[]
  }
  if (!found) throw new Error(`no field ${path}`)
  return found
}

/** Whether the admin draws the field for this record (and, inside a group, these group values). */
function shown(path: string, data: Record<string, unknown>, sibling: unknown = data): boolean {
  const condition = field(path).admin?.condition
  return condition ? condition(data, sibling, {}) : true
}

describe("a lead's fields in the admin", () => {
  it('shows a newsletter sign-up as its email alone', () => {
    const payload = { email: 'a@example.test', name: '', whatsapp: '', message: '' }
    const data = { kind: 'newsletter', payload, items: [], chatSession: null }
    expect(shown('payload.email', data, payload)).toBe(true)
    for (const path of ['payload.name', 'payload.whatsapp', 'payload.message']) {
      expect(shown(path, data, payload), path).toBe(false)
    }
    expect(shown('items', data)).toBe(false)
    expect(shown('chatSession', data)).toBe(false)
  })

  it('shows an enquiry its name, message and the contact it gave', () => {
    const payload = { name: 'Ayu', email: 'a@example.test', whatsapp: '', message: 'Hello' }
    const data = { kind: 'contact', payload }
    expect(shown('payload.name', data, payload)).toBe(true)
    expect(shown('payload.message', data, payload)).toBe(true)
    expect(shown('payload.email', data, payload)).toBe(true)
    expect(shown('payload.whatsapp', data, payload)).toBe(false)
  })

  it('shows items, the chat session and the history only once they hold something', () => {
    expect(shown('items', { kind: 'ask', items: [7] })).toBe(true)
    expect(shown('chatSession', { kind: 'chat', chatSession: 3 })).toBe(true)
    expect(shown('statusHistory', { statusHistory: [] })).toBe(false)
    expect(shown('statusHistory', { statusHistory: [{ status: 'new' }] })).toBe(true)
  })

  it('never draws the site or the consent version, and lists no site column', () => {
    expect((field('site').admin as { hidden?: boolean }).hidden).toBe(true)
    expect(shown('payload.consentVersion', {}, { consentVersion: 'v1' })).toBe(false)
    expect(leads.admin?.defaultColumns).not.toContain('site')
    expect(leads.admin?.defaultColumns).toContain('payload.email')
  })
})
