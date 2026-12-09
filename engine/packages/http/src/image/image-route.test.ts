/**
 * `GET /api/x/image/{filename}`: a shop image as its CMS holds it, from the site's own origin — its
 * stored type with `nosniff`, revalidated by its ETag — and every miss one plain
 * 404. The rule of which file is public is `@engine/cms`'s, faked here.
 */
import { describe, expect, it, vi } from 'vitest'

import type { PublicImageFile } from './payload-image'
import { IMAGE_CACHE_CONTROL, imageRoute, type ImageFileLoader } from './route'

// Were `./route` to import the Payload-backed port statically, this file could not load.
vi.mock('./payload-image', () => {
  throw new Error('an image route test loaded ./payload-image, and with it Payload')
})

const BYTES = new TextEncoder().encode('RIFF....WEBP')
const ASSET = '13988dd9c67a4ec2cabe9a02a8131eaf'

function fileOf(overrides: Partial<PublicImageFile> = {}): PublicImageFile {
  return {
    mimeType: 'image/webp',
    filename: 'batik-tote.webp',
    assetId: ASSET,
    size: BYTES.length,
    read: async ({ start, end }) => ({
      body: new Response(BYTES.slice(start, end + 1)).body!,
      length: end - start + 1,
    }),
    ...overrides,
  }
}

function get(file: PublicImageFile | null, filename = 'batik-tote.webp') {
  const asked: string[] = []
  const load: ImageFileLoader = async () => ({
    publicImageFileFor: async (name) => {
      asked.push(name)
      return file
    },
  })
  const response = imageRoute(load)(new Request(`http://shop.localhost/api/x/image/${filename}`), {
    params: Promise.resolve({ filename }),
  })
  return { response, asked }
}

describe('GET /api/x/image/{filename}', () => {
  it('serves the file whole, with its stored type and nosniff', async () => {
    const { response, asked } = get(fileOf())
    const answer = await response
    expect(answer.status).toBe(200)
    expect(asked).toEqual(['batik-tote.webp'])
    expect(answer.headers.get('content-type')).toBe('image/webp')
    expect(answer.headers.get('x-content-type-options')).toBe('nosniff')
    expect(answer.headers.get('content-length')).toBe(String(BYTES.length))
    expect(new Uint8Array(await answer.arrayBuffer())).toEqual(BYTES)
  })

  it('carries its content address as an ETag, and answers 304 while unchanged', async () => {
    const first = await get(fileOf()).response
    expect(first.headers.get('cache-control')).toBe(IMAGE_CACHE_CONTROL)
    expect(first.headers.get('etag')).toBe(`"${ASSET}"`)
    const again = await imageRoute(async () => ({ publicImageFileFor: async () => fileOf() }))(
      new Request('http://shop.localhost/api/x/image/batik-tote.webp', {
        headers: { 'if-none-match': `W/"${ASSET}"` },
      }),
      { params: Promise.resolve({ filename: 'batik-tote.webp' }) },
    )
    expect(again.status).toBe(304)
    expect(again.headers.get('etag')).toBe(`"${ASSET}"`)
    const changed = await imageRoute(async () => ({ publicImageFileFor: async () => fileOf() }))(
      new Request('http://shop.localhost/api/x/image/batik-tote.webp', {
        headers: { 'if-none-match': '"0123"' },
      }),
      { params: Promise.resolve({ filename: 'batik-tote.webp' }) },
    )
    expect(changed.status).toBe(200)
  })

  it('answers 404 to a name that is no image file, without a lookup', async () => {
    for (const name of ['..%2Fsecret.webp', 'notes.txt', '.hidden.webp', 'a%2Fb.png', '%E0%A4']) {
      const { response, asked } = get(fileOf(), name)
      expect((await response).status).toBe(404)
      expect(asked).toEqual([])
    }
  })

  it('answers 404 when the rule finds no public file, or storage holds none', async () => {
    expect((await get(null).response).status).toBe(404)
    expect((await get(fileOf({ read: async () => null })).response).status).toBe(404)
  })

  it('answers 500 or 502 on a failure, naming no file', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const broken: ImageFileLoader = async () => {
      throw new Error('batik-tote.webp')
    }
    const failed = await imageRoute(broken)(
      new Request('http://shop.localhost/api/x/image/batik-tote.webp'),
      { params: Promise.resolve({ filename: 'batik-tote.webp' }) },
    )
    expect(failed.status).toBe(500)
    const unread = await get(
      fileOf({
        read: async () => {
          throw new Error('down')
        },
      }),
    ).response
    expect(unread.status).toBe(502)
    expect(error.mock.calls.flat().join(' ')).not.toContain('batik-tote')
    error.mockRestore()
  })
})
