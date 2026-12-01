import { describe, expect, it } from 'vitest'

import { sisterOriginProblem } from '../sites/app-hosts'
import { bootCheck, formatBootReport, type BootReport } from './index'
import { fullEnv } from './testing'

const NOW = new Date('2026-09-29T12:00:00Z')
type Env = Record<string, string | undefined>

/** The gallery app's environment: its own hosts, no two-site list (PLAN-V2 §4.5). */
const galleryApp = (environment: 'local' | 'staging', extra: Env = {}): Env => {
  const {
    GALLERY_HOSTS: _gallery,
    SHOP_HOSTS: _shop,
    ORDER_LINK_KEY: _key,
    ...rest
  } = fullEnv(environment)
  const hosts = environment === 'local' ? 'gallery.localhost' : 'indies-gallery.gaiada.com'
  return { ...rest, SITE_HOSTS: hosts, ...extra }
}
const gallery = (env: Env) => bootCheck({ env, now: NOW, app: 'gallery' })
const warned = (report: BootReport, subject: string) =>
  report.warnings.filter((warning) => warning.subject === subject).map((w) => w.message)

describe('bootCheck() — the sister site’s origin (SHOP_ORIGIN, GALLERY_ORIGIN)', () => {
  it('passes the gallery app with SHOP_ORIGIN set, and never refuses for it', () => {
    const report = gallery(
      galleryApp('staging', { SHOP_ORIGIN: 'https://old-east-indies.gaiada.com' }),
    )
    expect(report.problems, formatBootReport(report)).toEqual([])
    expect(warned(report, 'SHOP_ORIGIN')).toEqual([])
  })

  it('warns, never refuses, when a deployed gallery app has no SHOP_ORIGIN', () => {
    const report = gallery(galleryApp('staging'))
    expect(report.ok, formatBootReport(report)).toBe(true)
    expect(warned(report, 'SHOP_ORIGIN')[0]).toMatch(/is not set: the gallery draws no link/)
  })

  it('is quiet on a workstation with no SHOP_ORIGIN', () => {
    expect(warned(gallery(galleryApp('local')), 'SHOP_ORIGIN')).toEqual([])
  })

  it('warns wherever it runs about a malformed origin, whose link would silently vanish', () => {
    for (const bad of ['http://old-east-indies.gaiada.com', 'https://x.example/path', 'shop']) {
      const report = gallery(galleryApp('local', { SHOP_ORIGIN: bad }))
      expect(report.ok, bad).toBe(true)
      expect(warned(report, 'SHOP_ORIGIN')[0], bad).toMatch(/is not a bare origin/)
    }
  })

  it('checks both origins a process sets when it names no app (today’s app)', () => {
    const report = bootCheck({
      env: { ...fullEnv('local'), GALLERY_ORIGIN: 'ftp://gallery.localhost' },
      now: NOW,
    })
    expect(warned(report, 'GALLERY_ORIGIN')[0]).toMatch(/is not a bare origin/)
    expect(warned(report, 'SHOP_ORIGIN')).toEqual([])
  })
})

describe('sisterOriginProblem()', () => {
  it('answers null when the link would be drawn: a bare origin, or today’s two-site lists', () => {
    expect(sisterOriginProblem('gallery', { SHOP_ORIGIN: 'http://shop.localhost:4881' })).toBe(null)
    expect(
      sisterOriginProblem('shop', {
        GALLERY_HOSTS: 'gallery.localhost',
        SHOP_HOSTS: 'shop.localhost',
      }),
    ).toBe(null)
  })

  it('names the variable, and whether it is absent or malformed', () => {
    expect(sisterOriginProblem('gallery', { SITE_HOSTS: 'gallery.localhost' })).toMatchObject({
      subject: 'SHOP_ORIGIN',
      absent: true,
    })
    expect(sisterOriginProblem('shop', { GALLERY_ORIGIN: 'https://u:p@x.example' })).toMatchObject({
      subject: 'GALLERY_ORIGIN',
      absent: false,
    })
  })
})
