/**
 * A section's chosen background colour (the CMS block's `background`, the owner's request,
 * 2026-12-10): any `#rrggbb`. `dark` says the words on it read better light than dark — whichever
 * of the two gives the higher WCAG contrast — so the renderer turns the section's text light.
 */
export type BlockBackground = { readonly colour: string; readonly dark: boolean }

const HEX = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i

/** The sRGB channel's linear light, as WCAG's relative luminance takes it. */
function linear(channel: string): number {
  const c = Number.parseInt(channel, 16) / 255
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}

/** A stored value → the colour to draw and its text side; anything but `#rrggbb` → none. */
export function backgroundOf(value: unknown): BlockBackground | null {
  if (typeof value !== 'string') return null
  const match = HEX.exec(value.trim())
  if (!match) return null
  const [, r = '', g = '', b = ''] = match
  const luminance = 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b)
  // Light words beat dark ones below this luminance: (1.05) / (L + 0.05) > (L + 0.05) / 0.05.
  return { colour: value.trim().toLowerCase(), dark: luminance < 0.179 }
}
