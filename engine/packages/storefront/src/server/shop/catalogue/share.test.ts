/** A product's own sharing words and picture, read from its `seo` (the owner's request, 2026-12-08). */
import { describe, expect, it } from 'vitest'

import { shareOf } from './share'

describe('shareOf', () => {
  it('is empty where the owner set nothing', () => {
    expect(shareOf(undefined)).toEqual({ title: null, description: null, image: null })
    expect(shareOf({ title: '  ', description: '', image: null })).toEqual({
      title: null,
      description: null,
      image: null,
    })
  })

  it('keeps the owner’s words, trimmed', () => {
    const share = shareOf({ title: ' Dancer print ', description: 'Museum-grade.' })
    expect(share.title).toBe('Dancer print')
    expect(share.description).toBe('Museum-grade.')
  })

  it('serves the sharing picture under its own name', () => {
    const share = shareOf({
      image: {
        alt: 'A dancer',
        kind: 'image',
        subject: 'product',
        mimeType: 'image/webp',
        filename: 'dancer-share.webp',
        width: 1200,
        height: 630,
      },
    })
    expect(share.image).toMatchObject({
      url: '/api/x/image/dancer-share.webp',
      alt: 'A dancer',
      width: 1200,
      height: 630,
    })
  })
})
