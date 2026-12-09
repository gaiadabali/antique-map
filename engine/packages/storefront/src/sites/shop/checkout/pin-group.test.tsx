/**
 * `PinGroup` (6-followup-4 #2; since 2026-12-08 the link choice alone): a refused pin marks the
 * group invalid, with no message (the owner's feedback of 2026-12-09).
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
    expect(render(false)).not.toMatch(/aria-invalid="true"/)
  })

  it('marks the group invalid, without a message, when the pin is refused', () => {
    const html = render(true)
    expect(html).toMatch(/role="group"[^>]*aria-invalid="true"/)
    expect(html).not.toContain('role="alert"')
    expect(html).not.toContain('We need your delivery spot')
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
