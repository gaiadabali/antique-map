/** A shop image's own file under its name (`originalImagePath()`): never a work's, never a non-image. */
import { describe, expect, it } from 'vitest'

import { isOriginalImagePublic, originalImagePath } from '../src/contract'

const ID = '13988dd9c67a4ec2cabe9a02a8131eaf'
const shopImage = {
  kind: 'image',
  subject: 'product',
  mimeType: 'image/webp',
  filename: 'batik-tote-bag.webp',
  assetId: ID,
}

describe('originalImagePath', () => {
  it('names the file, nothing more', () => {
    expect(originalImagePath(shopImage)).toBe('/api/x/image/batik-tote-bag.webp')
  })

  it('serves a store or other image, never a work, a video or an odd name', () => {
    expect(isOriginalImagePublic({ ...shopImage, subject: 'store' })).toBe(true)
    expect(isOriginalImagePublic({ ...shopImage, subject: 'other' })).toBe(true)
    expect(isOriginalImagePublic({ ...shopImage, subject: 'work' })).toBe(false)
    expect(isOriginalImagePublic({ ...shopImage, subject: undefined })).toBe(false)
    expect(isOriginalImagePublic({ ...shopImage, kind: 'video' })).toBe(false)
    expect(isOriginalImagePublic({ ...shopImage, mimeType: 'image/svg+xml' })).toBe(false)
    expect(isOriginalImagePublic({ ...shopImage, filename: '../x.webp' })).toBe(false)
    expect(isOriginalImagePublic({ ...shopImage, filename: 'notes.txt' })).toBe(false)
    expect(isOriginalImagePublic({ ...shopImage, mimeType: 'image/JPEG; q=1' })).toBe(true)
  })
})
