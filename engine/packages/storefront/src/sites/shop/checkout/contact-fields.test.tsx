/**
 * The contact fields (the owner, 2026-12-09): an example in each field, and a WhatsApp number of
 * digits, `+` and spaces only.
 */
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { ContactFields, phoneOnly, type ContactLabels } from './contact-fields'

const labels = new Proxy({} as ContactLabels, { get: (_target, name) => String(name) })

describe('the WhatsApp number', () => {
  it('keeps digits, plus and spaces, and drops the rest', () => {
    expect(phoneOnly('+62 812-3456 abc7890')).toBe('+62 8123456 7890')
    expect(phoneOnly('0812 3456 7890')).toBe('0812 3456 7890')
  })
})

describe('the contact fields', () => {
  it('show an example in each field, and a phone keyboard for the number', () => {
    const html = renderToStaticMarkup(
      <ContactFields labels={labels} bad={() => undefined} submissionId={0} />,
    )
    expect(html).toContain('placeholder="namePlaceholder"')
    expect(html).toContain('placeholder="whatsappPlaceholder"')
    expect(html).toContain('placeholder="emailPlaceholder"')
    expect(html).toContain('inputMode="tel"')
  })
})
