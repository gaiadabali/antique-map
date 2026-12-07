/**
 * The quick filters' address and state (`./filters`) and where a filter's field is found
 * (`./specs`): Bali's day, each row's choice read back, the other parameters kept.
 */
import { describe, expect, it } from 'vitest'

import { currentSelection, hrefFor, startOfBaliDay, whereOf, type QuickFilter } from './filters'
import { fieldNamed, optionsOf } from './specs'

const NOW = new Date('2026-12-07T10:00:00.000Z') // 18:00 in Bali

const ORDERS: QuickFilter[] = [
  { type: 'select', field: 'status' },
  { type: 'boolean', field: 'flag' },
  { type: 'time', field: 'createdAt' },
]
const PAGES: QuickFilter[] = [{ type: 'status' }, { type: 'time', field: 'updatedAt' }]

const paramsOf = (href: string) => Object.fromEntries(new URL(href, 'http://a.test').searchParams)

describe('startOfBaliDay', () => {
  it('is Bali’s midnight, eight hours before UTC’s', () => {
    expect(startOfBaliDay(NOW).toISOString()).toBe('2026-12-06T16:00:00.000Z')
    // 07:30 in Bali on the 8th is still the 8th there.
    expect(startOfBaliDay(new Date('2026-12-07T23:30:00.000Z')).toISOString()).toBe(
      '2026-12-07T16:00:00.000Z',
    )
  })
})

describe('the address', () => {
  it('turns a selection on with the list’s own where, keeping the other parameters', () => {
    const href = hrefFor(
      '/admin/collections/pages',
      { search: 'home', limit: '25', page: '3', 'where[or][0][title][like]': 'x' },
      { _status: 'draft', updatedAt: 'today' },
      PAGES,
      NOW,
    )
    const params = paramsOf(href)
    expect(href.startsWith('/admin/collections/pages?')).toBe(true)
    expect(params.search).toBe('home')
    expect(params.limit).toBe('25')
    expect(params.page).toBeUndefined()
    expect(params['where[and][0][_status][equals]']).toBe('draft')
    expect(params['where[and][1][updatedAt][greater_than_equal]']).toBe('2026-12-06T16:00:00.000Z')
    expect(params['where[or][0][title][like]']).toBeUndefined()
    expect(hrefFor('/x', {}, { _status: 'all', updatedAt: 'any' }, PAGES, NOW)).toBe('/x')
  })

  it('reads back each row’s choice, a select, a yes-or-no and a time', () => {
    const href = hrefFor('/x', {}, { status: 'paid', flag: 'true', createdAt: '7d' }, ORDERS, NOW)
    expect(currentSelection(whereOf(paramsOf(href)), ORDERS, NOW)).toEqual({
      status: 'paid',
      flag: 'true',
      createdAt: '7d',
    })
    // A link made yesterday for "today" still reads as today.
    const today = hrefFor('/x', {}, { status: 'all', flag: 'all', createdAt: 'today' }, ORDERS, NOW)
    const later = new Date(NOW.getTime() + 20 * 3_600_000)
    expect(currentSelection(whereOf(paramsOf(today)), ORDERS, later).createdAt).toBe('today')
    expect(currentSelection(whereOf({}), PAGES, NOW)).toEqual({ _status: 'all', updatedAt: 'any' })
  })
})

describe('a filter’s field', () => {
  const fields = [
    { name: 'title', type: 'text' },
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Order',
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'status',
                  type: 'select',
                  options: [{ value: 'paid', label: { en: 'Paid', id: 'Dibayar' } }, 'expired'],
                },
              ],
            },
          ],
        },
        { name: 'delivery', fields: [{ name: 'region', type: 'select', options: [] }] },
      ],
    },
  ]

  it('is found through rows and unnamed tabs, never inside a named one', () => {
    expect(fieldNamed(fields, 'status')?.type).toBe('select')
    expect(fieldNamed(fields, 'region')).toBeNull()
  })

  it('offers its options in the admin’s language', () => {
    expect(optionsOf(fieldNamed(fields, 'status'), 'id')).toEqual([
      { value: 'paid', label: 'Dibayar' },
      { value: 'expired', label: 'expired' },
    ])
  })
})
