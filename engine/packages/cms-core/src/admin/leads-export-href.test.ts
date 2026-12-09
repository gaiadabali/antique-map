/** The leads list's export address (`./leads-export-href`): the list filter's kind and status. */
import { describe, expect, it } from 'vitest'

import { leadsExportHref } from './leads-export-href'

describe('the leads list’s export address', () => {
  it('exports every lead when the list is unfiltered', () => {
    expect(leadsExportHref({})).toBe('/api/leads/export')
    expect(leadsExportHref(undefined)).toBe('/api/leads/export')
  })

  it('carries the kind and status of a raw list filter', () => {
    expect(
      leadsExportHref({
        'where[or][0][and][0][kind][equals]': 'newsletter',
        'where[or][0][and][1][status][equals]': 'new',
      }),
    ).toBe('/api/leads/export?kind=newsletter&status=new')
  })

  it('carries them from parsed search params too, and the site where one is given', () => {
    expect(leadsExportHref({ where: { status: { equals: 'closed' } }, page: '2' }, 'shop')).toBe(
      '/api/leads/export?site=shop&status=closed',
    )
  })

  it('ignores a search and other operators', () => {
    expect(
      leadsExportHref({ search: 'kind', 'where[kind][not_equals]': 'chat', limit: '10' }),
    ).toBe('/api/leads/export')
  })
})
