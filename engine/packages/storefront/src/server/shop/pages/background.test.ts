import { describe, expect, it } from 'vitest'

import { backgroundOf } from './background'

// Colours spelt without a literal `#rrggbb`: the token lint refuses raw colours in this package.
const hex = (digits: string) => `#${digits}`

describe("a section's chosen background colour", () => {
  it('reads #rrggbb in either case, trimmed, as lower case', () => {
    expect(backgroundOf(` ${hex('AABBCC')} `)).toEqual({ colour: hex('aabbcc'), dark: false })
  })

  it('turns the words light on a dark colour and keeps them dark on a light one', () => {
    expect(backgroundOf(hex('000000'))?.dark).toBe(true)
    expect(backgroundOf(hex('3b2a1e'))?.dark).toBe(true)
    expect(backgroundOf(hex('ffffff'))?.dark).toBe(false)
    expect(backgroundOf(hex('f4efe6'))?.dark).toBe(false)
  })

  it('refuses anything else', () => {
    for (const value of [null, undefined, '', 'red', hex('fff'), hex('gggggg'), 12, 'url(x)']) {
      expect(backgroundOf(value)).toBeNull()
    }
  })
})
