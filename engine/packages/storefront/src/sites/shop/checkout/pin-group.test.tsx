/**
 * `PinGroup` (6-followup-4 #2; since 2026-12-08 the link choice alone): `lat`/`lng` are hidden fields, so `state.fields` naming them alone
 * marks no visible field — the invalid-pin message has to show on the group itself.
 */
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { PinGroup } from './pin-group'

const labels = {
  pasteLink: 'Paste a Google Maps link',
  search: 'Search',
}

const render = (invalid: boolean) =>
  renderToStaticMarkup(
    <PinGroup
      title="Pin your delivery spot on the map"
      invalidMessage="We need your delivery spot in Indonesia — check the address, or paste a Google Maps link."
      invalid={invalid}
      browserKey={null}
      labels={labels}
      pin={null}
      address={null}
      onPin={() => undefined}
    />,
  )

describe('an invalid pin is shown on the pin group', () => {
  it('shows nothing extra when the pin is not refused', () => {
    const html = render(false)
    expect(html).not.toContain('We need your delivery spot')
    expect(html).not.toMatch(/aria-invalid="true"/)
  })

  it('marks the group invalid and shows the lexicon message when the pin is refused', () => {
    const html = render(true)
    expect(html).toContain(
      'We need your delivery spot in Indonesia — check the address, or paste a Google Maps link.',
    )
    expect(html).toMatch(/role="group"[^>]*aria-invalid="true"/)
    expect(html).toContain('role="alert"')
  })
})

describe('without a map key', () => {
  it('offers the pasted link alone: no typed coordinates, no "use my location"', () => {
    const html = render(false)
    expect(html).not.toContain('Search')
    expect(html).toContain('Paste a Google Maps link')
    expect(html).not.toContain('Use my location')
    expect(html).not.toMatch(/Latitude|Longitude/)
  })
})
