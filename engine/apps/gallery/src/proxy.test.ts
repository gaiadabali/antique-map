// The gallery app's proxy as Next runs it (TASKS.md 25.2): its own hosts only — the canonical host
// served, an alias 301 to it, any other host a plain 404 — `/admin` on its admin host alone, each
// page rewritten into `app/[locale]/…`, an old site's address handed to the legacy handler, and the
// security headers and CSP — the deep-zoom viewer's media origin among it — on every answer.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { LIMITS, limiters } from '@engine/http/limits'
import { PROXY_MATCHER } from '@engine/http/manifest'

import { config, proxy } from './proxy'

const ORIGIN = 'http://localhost:4880'
const MEDIA = 'https://media.gallery.example'

function ask(host: string, path: string, init: RequestInit = {}): Response {
  return proxy(new Request(`${ORIGIN}${path}`, { ...init, headers: { host, ...init.headers } }))
}

const rewrite = (response: Response) => response.headers.get('x-middleware-rewrite')
const forwarded = (response: Response, name: string) =>
  response.headers.get(`x-middleware-request-${name}`)

beforeEach(() => {
  vi.stubEnv('SITE_HOSTS', 'gallery.localhost,www.gallery.localhost')
  vi.stubEnv('ADMIN_HOST', '')
  vi.stubEnv('GALLERY_HOSTS', '')
  vi.stubEnv('SHOP_HOSTS', '')
  vi.stubEnv('PORT', '4880')
  vi.stubEnv('MEDIA_PUBLIC_URL', `${MEDIA}/gallery-media`)
})
afterEach(() => vi.unstubAllEnvs())

describe('the gallery app’s proxy — its hosts', () => {
  it('serves the canonical host, rewriting each page into the locale tree with no /gallery prefix', () => {
    const home = ask('gallery.localhost:4880', '/')
    expect(home.status).toBe(200)
    expect(rewrite(home)).toBe(`${ORIGIN}/en`)
    expect(forwarded(home, 'x-locale')).toBe('en')
    expect(forwarded(home, 'x-site')).toBe('gallery')
    expect(rewrite(ask('gallery.localhost', '/id'))).toBe(`${ORIGIN}/id`)
    const item = ask('gallery.localhost', '/id/produk/1706-pulau-bali')
    expect(rewrite(item)).toBe(`${ORIGIN}/id/item/1706-pulau-bali`)
    expect(forwarded(item, 'x-locale')).toBe('id')
    expect(forwarded(item, 'x-public-path')).toBe('/id/produk/1706-pulau-bali')
  })

  it('rewrites every gallery surface to its internal route', () => {
    const at = (path: string) => rewrite(ask('gallery.localhost', path))
    expect(at('/antique-maps/java/batavia')).toBe(
      `${ORIGIN}/en/browse?objectType=map&place=java%2Fbatavia`,
    )
    expect(at('/id/cari?q=celebes')).toBe(`${ORIGIN}/id/search?q=celebes`)
    expect(at('/makers')).toBe(`${ORIGIN}/en/maker`)
    expect(at('/places')).toBe(`${ORIGIN}/en/place`)
    expect(at('/sell-to-us')).toBe(`${ORIGIN}/en/sell-to-us`)
    expect(at('/contact')).toBe(`${ORIGIN}/en/contact`)
    expect(at('/about')).toBe(`${ORIGIN}/en/page/about`)
  })

  it('answers an alias with a permanent redirect to the canonical host, built from the list', () => {
    const response = ask('www.gallery.localhost', '/makers?x=1')
    expect(response.status).toBe(301)
    expect(response.headers.get('location')).toBe('http://gallery.localhost:4880/makers?x=1')
    expect(ask('www.gallery.localhost', '/makers', { method: 'POST' }).status).toBe(308)
  })

  it('answers any other host a plain 404 — the shop’s, a spoofed one, none', () => {
    for (const host of ['shop.localhost', 'evil.example', 'localhost', '']) {
      const response = ask(host, '/')
      expect(response.status).toBe(404)
      expect(rewrite(response)).toBeNull()
      expect(response.headers.get('location')).toBeNull()
    }
    // X-Forwarded-Host is never read.
    const spoofed = ask('evil.example', '/', {
      headers: { 'x-forwarded-host': 'gallery.localhost' },
    })
    expect(spoofed.status).toBe(404)
  })

  it('fails closed on an unusable host list', () => {
    vi.stubEnv('SITE_HOSTS', 'https://gallery.localhost')
    expect(ask('gallery.localhost', '/').status).toBe(404)
  })

  it('rewrites a path that names no page to the tree’s not-found, with 404', () => {
    const response = ask('gallery.localhost', '/id/nothing/here')
    expect(response.status).toBe(404)
    expect(rewrite(response)).toBe(`${ORIGIN}/id/not-found`)
    // The tree's internal address is no public URL.
    expect(rewrite(ask('gallery.localhost', '/en/item/1706-bali'))).toBe(`${ORIGIN}/en/not-found`)
  })

  it('hands an old site’s address to the legacy handler with its query', () => {
    expect(rewrite(ask('gallery.localhost', '/category/7?s=sold'))).toBe(
      `${ORIGIN}/api/x/legacy/category/7?s=sold`,
    )
  })
})

describe('the gallery app’s proxy — the admin', () => {
  it('passes /admin and Payload’s REST on the admin host (the canonical host by default)', () => {
    const admin = ask('gallery.localhost', '/admin/login')
    expect(admin.headers.get('x-middleware-next')).toBe('1')
    expect(forwarded(admin, 'accept-language')).toBe('en')
    expect(ask('gallery.localhost', '/api/users/me').headers.get('x-middleware-next')).toBe('1')
  })

  it('keeps /admin and the REST off every other host', () => {
    vi.stubEnv('ADMIN_HOST', 'admin.gallery.localhost')
    const page = ask('gallery.localhost', '/admin')
    expect(page.status).toBe(404)
    expect(rewrite(page)).toBe(`${ORIGIN}/en/not-found`)
    expect(ask('gallery.localhost', '/api/users/me').status).toBe(404)
    expect(ask('shop.localhost', '/admin').status).toBe(404)
    // The admin's own host: the admin, its REST, the site's files — and no page.
    expect(ask('admin.gallery.localhost', '/admin').headers.get('x-middleware-next')).toBe('1')
    expect(ask('admin.gallery.localhost', '/api/users/me').headers.get('x-middleware-next')).toBe(
      '1',
    )
    expect(
      ask('admin.gallery.localhost', '/gallery/logo.svg').headers.get('x-middleware-next'),
    ).toBe('1')
    expect(ask('admin.gallery.localhost', '/').status).toBe(404)
    expect(ask('admin.gallery.localhost', '/makers').status).toBe(404)
  })

  it('serves the gallery’s own files and the root icons, never the shop’s', () => {
    for (const file of ['/gallery/logo.svg', '/gallery/favicon.ico', '/gallery/og.png']) {
      expect(ask('gallery.localhost', file).headers.get('x-middleware-next')).toBe('1')
    }
    expect(rewrite(ask('gallery.localhost', '/favicon.ico'))).toBe(`${ORIGIN}/gallery/favicon.ico`)
    expect(rewrite(ask('gallery.localhost', '/robots.txt'))).toBe(`${ORIGIN}/api/x/robots`)
    expect(ask('gallery.localhost', '/shop/logo.svg').status).toBe(404)
  })
})

describe('the gallery app’s proxy — headers', () => {
  it('sets the CSP with a fresh nonce on the answer and the request, and the static headers', () => {
    const one = ask('gallery.localhost', '/')
    const two = ask('gallery.localhost', '/')
    const csp = one.headers.get('content-security-policy') ?? ''
    expect(csp).toMatch(/script-src 'self' 'nonce-[^']+' 'strict-dynamic'/)
    // The gallery is never framed: no page preview.
    expect(csp).toContain("frame-ancestors 'none'")
    expect(forwarded(one, 'content-security-policy')).toBe(csp)
    expect(two.headers.get('content-security-policy')).not.toBe(csp)
    expect(one.headers.get('x-content-type-options')).toBe('nosniff')
    expect(one.headers.get('referrer-policy')).toBe('strict-origin-when-cross-origin')
    expect(one.headers.get('cross-origin-opener-policy')).toBe('same-origin')
    expect(one.headers.get('permissions-policy')).toContain('camera=()')
    expect(one.headers.get('strict-transport-security')).toBeNull()
  })

  it('lets the deep-zoom viewer fetch its tiles and info.json from the media origin', () => {
    const csp =
      ask('gallery.localhost', '/product/1706-bali').headers.get('content-security-policy') ?? ''
    expect(csp).toMatch(new RegExp(`img-src [^;]*${MEDIA.replace(/\./g, '\\.')}`))
    expect(csp).toMatch(new RegExp(`connect-src [^;]*${MEDIA.replace(/\./g, '\\.')}`))
    expect(csp).toContain("worker-src 'self'")
  })

  it('gives the admin its own policy: no third party, no frame, blob workers', () => {
    const csp = ask('gallery.localhost', '/admin').headers.get('content-security-policy') ?? ''
    expect(csp).toContain("connect-src 'self';")
    expect(csp).toContain("frame-src 'none'")
    expect(csp).toContain("worker-src 'self' blob:")
  })

  it('answers its own 404s and redirects with the static headers too', () => {
    expect(ask('evil.example', '/').headers.get('x-content-type-options')).toBe('nosniff')
    expect(ask('www.gallery.localhost', '/').headers.get('cross-origin-opener-policy')).toBe(
      'same-origin',
    )
  })

  it('declares the manifest’s matcher, literally', () => {
    expect(config.matcher).toEqual([...PROXY_MATCHER])
  })
})

describe('the gallery app’s proxy — sign-in limits', () => {
  afterEach(() => limiters.signIn.reset())

  it('answers the sign-in past its limit 429 with Retry-After, counted per address', () => {
    const signIn = (address: string) =>
      ask('gallery.localhost', '/api/users/login', {
        method: 'POST',
        headers: { 'x-forwarded-for': `203.0.113.9, ${address}` },
      })
    for (let i = 0; i < LIMITS.signIn.max; i++) expect(signIn('198.51.100.7').status).not.toBe(429)
    const refused = signIn('198.51.100.7')
    expect(refused.status).toBe(429)
    expect(Number(refused.headers.get('retry-after'))).toBeGreaterThan(0)
    expect(signIn('198.51.100.8').status).not.toBe(429)
  })
})
