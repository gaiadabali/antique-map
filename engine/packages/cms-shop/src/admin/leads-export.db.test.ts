/**
 * The leads' export (`GET /api/leads/export`, `@engine/cms-core/collections/leads/export`) on a
 * real, pushed Postgres: the owner downloads the leads the filter names as a CSV file; an editor,
 * a store user and a visitor get nothing.
 */
import { getPayload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { server, startStaffStack, type StaffStack } from '../db/staff-stack.test-support'

describe.skipIf(!server)('the leads export, on a real database', () => {
  let stack: StaffStack

  beforeAll(async () => {
    stack = await startStaffStack('cms_leads_export_test', (config, key) =>
      getPayload({ config, key }),
    )
    const make = (data: Record<string, unknown>) =>
      stack.payload.create({ collection: 'leads', data: data as never })
    await make({
      kind: 'newsletter',
      source: 'form',
      status: 'new',
      payload: { email: 'reader@example.test' },
    })
    await make({
      kind: 'ask',
      source: 'form',
      status: 'new',
      payload: { name: 'Asker', email: 'asker@example.test', message: 'Is the map original?' },
    })
  }, 180_000)
  afterAll(() => stack?.stop(), 60_000)

  const download = (path: string, as?: 'owner' | 'editor' | 'store') =>
    stack.raw('GET', path, as ? { as } : {})

  it('gives the owner the newsletter’s sign-ups as a CSV file', async () => {
    const answer = await download('/api/leads/export?kind=newsletter&status=new', 'owner')
    expect(answer.status).toBe(200)
    expect(answer.headers.get('content-type')).toContain('text/csv')
    expect(answer.headers.get('content-disposition')).toMatch(
      /leads-newsletter-\d{4}-\d\d-\d\d\.csv/,
    )
    expect(answer.headers.get('cache-control')).toBe('no-store')
    expect(answer.text).toContain('"reader@example.test"')
    expect(answer.text).not.toContain('asker@example.test')
  })

  it('gives everyone else nothing', async () => {
    for (const as of ['editor', 'store', undefined] as const) {
      const answer = await download('/api/leads/export', as)
      expect(answer.status, String(as)).toBe(403)
      expect(answer.text).not.toContain('@example.test')
    }
  })
})
