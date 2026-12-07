/** The leads' spreadsheet (`./export`): quoted cells, formulas kept as text, the inbox's filter. */
import { describe, expect, it } from 'vitest'

import { csvCell, exportWhere, leadsCsv } from './export'

describe('csvCell', () => {
  it('quotes every cell and doubles a quote inside it', () => {
    expect(csvCell('Made "Bali"')).toBe('"Made ""Bali"""')
    expect(csvCell(null)).toBe('""')
    expect(csvCell(12)).toBe('"12"')
  })

  it('keeps a cell that starts like a formula as text', () => {
    for (const formula of ['=HYPERLINK("x")', '+62 812', '-1', '@SUM(A1)']) {
      expect(csvCell(formula).startsWith(`"'`), formula).toBe(true)
    }
  })
})

describe('leadsCsv', () => {
  const lead = {
    createdAt: '2026-12-07T02:00:00.000Z',
    kind: 'newsletter',
    status: 'new',
    source: 'form',
    site: 'shop',
    payload: { email: 'buyer@example.test', name: 'Ayu', message: 'Line one\nLine two' },
  }

  it('is a heading row, then a row a lead, opening in Excel as UTF-8', () => {
    const csv = leadsCsv([lead], false)
    expect(csv.startsWith('﻿"Received","Kind","Status","Name","Email"')).toBe(true)
    expect(csv).not.toContain('"Site"')
    expect(csv).toContain('"Newsletter sign-up"')
    expect(csv).toContain('"buyer@example.test"')
    expect(csv).toContain('"Line one\nLine two"')
    expect(csv.trimEnd().split('\r\n')).toHaveLength(2)
    expect(leadsCsv([lead], true)).toContain('"Site"')
  })
})

describe('exportWhere', () => {
  it('takes a known kind, status and site, and nothing else', () => {
    expect(exportWhere({ kind: 'newsletter', status: 'new', site: 'shop' })).toEqual({
      and: [
        { site: { equals: 'shop' } },
        { kind: { equals: 'newsletter' } },
        { status: { equals: 'new' } },
      ],
    })
    expect(exportWhere({ kind: 'drop table', status: ['closed'], site: 'other' })).toEqual({
      and: [{ status: { equals: 'closed' } }],
    })
    expect(exportWhere({})).toBeUndefined()
  })
})
