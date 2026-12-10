/**
 * The export's choices (`./export-filter`): a range of whole days on the owners' clock (UTC+8),
 * any of the kinds, a status, a source; anything unknown is no choice, so it exports more, never
 * something else.
 */
import { describe, expect, it } from 'vitest'

import { exportDay, exportFileName, exportRange, exportWhere } from './export-filter'

describe('exportDay', () => {
  it('takes a real calendar day only', () => {
    expect(exportDay('2026-12-01')).toBe('2026-12-01')
    expect(exportDay(['2026-12-01'])).toBe('2026-12-01')
    expect(exportDay('2026-02-31')).toBeNull()
    expect(exportDay('1 Dec 2026')).toBeNull()
    expect(exportDay('')).toBeNull()
    expect(exportDay(undefined)).toBeNull()
  })
})

describe('exportWhere', () => {
  it('counts "from" from its midnight and "to" through its whole day, Bali time', () => {
    expect(exportWhere({ from: '2026-12-01', to: '2026-12-10' })).toEqual({
      and: [
        { createdAt: { greater_than_equal: '2026-11-30T16:00:00.000Z' } },
        { createdAt: { less_than: '2026-12-10T16:00:00.000Z' } },
      ],
    })
  })

  it('turns a range typed backwards round, and drops a day that is not one', () => {
    expect(exportRange({ from: '2026-12-10', to: '2026-12-01' })).toEqual({
      from: '2026-12-01',
      to: '2026-12-10',
    })
    expect(exportWhere({ from: 'yesterday', to: '2026-12-01' })).toEqual({
      and: [{ createdAt: { less_than: '2026-12-01T16:00:00.000Z' } }],
    })
  })

  it('takes one kind as equals and several as in, known ones only', () => {
    expect(exportWhere({ kind: 'contact' })).toEqual({ and: [{ kind: { equals: 'contact' } }] })
    expect(exportWhere({ kind: ['newsletter', 'drop table', 'contact'] })).toEqual({
      and: [{ kind: { in: ['contact', 'newsletter'] } }],
    })
  })

  it('takes a known status, source and site, and nothing else', () => {
    expect(exportWhere({ status: 'new', source: 'form', site: 'shop' })).toEqual({
      and: [
        { site: { equals: 'shop' } },
        { status: { equals: 'new' } },
        { source: { equals: 'form' } },
      ],
    })
    expect(exportWhere({ status: 'gone', source: '', site: 'other', kind: '' })).toBeUndefined()
    expect(exportWhere({})).toBeUndefined()
  })
})

describe('exportFileName', () => {
  it('names what the file holds and its days', () => {
    expect(exportFileName({}, '2026-12-10')).toBe('leads-all-2026-12-10.csv')
    expect(exportFileName({ kind: 'newsletter', from: '2026-12-01' }, '2026-12-10')).toBe(
      'leads-newsletter-2026-12-01_2026-12-10.csv',
    )
    expect(exportFileName({ kind: ['ask', 'contact'], to: '2026-11-30' }, '2026-12-10')).toBe(
      'leads-selected-start_2026-11-30.csv',
    )
  })
})
