/**
 * The attributes that paint an element in the owner's colour (2026-12-10): the colour as a custom
 * property its stylesheet reads (`background: var(<property>, <designed>)`), and `data-contrast`,
 * which says whether its words read light (`dark`) or dark (`light`). No colour, no attributes:
 * the element keeps its designed one. `ink`, when given, is set to the light text token on a dark
 * colour — the header's `--header-ink`, which its top row reads and the white panels below never do.
 */
import type { CSSProperties } from 'react'

import type { BlockBackground } from '../../../server/shop/pages/background'

export type ColourProps = {
  readonly style?: CSSProperties
  readonly 'data-contrast'?: 'dark' | 'light'
}

export function colourProps(
  background: BlockBackground | null | undefined,
  property: `--${string}`,
  ink?: `--${string}`,
): ColourProps {
  if (!background) return {}
  const light = ink && background.dark ? { [ink]: 'var(--color-text-on-dark)' } : {}
  return {
    style: { [property]: background.colour, ...light } as CSSProperties,
    'data-contrast': background.dark ? 'dark' : 'light',
  }
}
