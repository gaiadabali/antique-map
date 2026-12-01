/**
 * What the gallery app's own e2e share (TASKS.md 25.7.a): the one host's origin, the staff REST
 * clients (the global setup's sessions), axe, the no-price check, a work to open, and the lead
 * route's per-address key. The gallery app serves the gallery's host alone, its routes with no
 * `/gallery/<locale>` prefix, English at the root and Indonesian under `/id` (PLAN-V2 §4.2).
 *
 * REST calls go to 127.0.0.1 with the gallery's `Host`: Node's resolver — which the `request`
 * fixture uses — may not map `*.localhost` to loopback (CI maps it in `/etc/hosts`). Chromium
 * resolves `*.localhost` itself, so the pages are opened at the real host.
 */
import AxeBuilder from '@axe-core/playwright'
import { expect, request, type APIRequestContext, type Page } from '@playwright/test'

import { ACCOUNTS, PASSWORD, type AccountKey } from '../admin/accounts'
import { localPort } from '../admin/local.mjs'
import { savedToken, saveTokens } from '../support/sessions'

export const PORT = localPort()
export const GALLERY_HOST = process.env.E2E_GALLERY_HOST ?? 'gallery.localhost'
export const GALLERY_ORIGIN = `http://${GALLERY_HOST}:${PORT}`
/** Where the pictures must come from, when the run names it (the bucket's origin, locally). */
export const MEDIA_ORIGIN = process.env.E2E_MEDIA_ORIGIN ?? null

/**
 * A price as a public page could print it: a currency sign or code before a figure. The gallery
 * shows no price at all (AGENTS.md), sold or not.
 */
export const PRICE = /\b(?:Rp|IDR|USD|SGD|S\$|US\$)\s?\d|(?:^|[\s>(])[$€£]\s?\d/

/** Axe on the page as it stands: no violation, each listed by rule and target when there is one. */
export async function axeClean(page: Page, label: string): Promise<void> {
  await page
    .waitForFunction(() => document.getAnimations().every((each) => each.playState !== 'running'))
    .catch(() => undefined)
  const { violations } = await new AxeBuilder({ page }).analyze()
  const found = violations.map(
    ({ id, impact, nodes }) => `${impact ?? 'unknown'} ${id}: ${nodes.map((n) => n.target).join()}`,
  )
  expect(found, label).toEqual([])
}

/** No price text on the page, and no `askingPrice` in what the server sent for it. */
export async function noPrice(page: Page, label: string): Promise<void> {
  const text = await page.locator('body').innerText()
  expect(text.match(PRICE)?.[0] ?? null, `${label}: no price text`).toBeNull()
  expect(await page.content(), `${label}: no askingPrice`).not.toContain('askingPrice')
}

/** The page's own width holds: nothing wider than the viewport (no sideways scroll at 390). */
export async function noOverflow(page: Page, label: string): Promise<void> {
  const wide = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth + 1,
  )
  expect(wide, `${label}: no horizontal scroll`).toBe(false)
}

/** The Indonesian address of the page shown: the language switcher's own link. */
export async function indonesianPath(page: Page): Promise<string> {
  const href = await page.locator('.site-locales a[hreflang="id"]').first().getAttribute('href')
  expect(href, 'the language switcher links the Indonesian page').toBeTruthy()
  return href as string
}

/** The first link under `main` matching `selector` on `path`: a seeded work, maker or place. */
export async function firstLink(page: Page, path: string, selector: string): Promise<string> {
  const res = await page.goto(path)
  expect(res?.status(), path).toBe(200)
  const href = await page.locator(`main ${selector}`).first().getAttribute('href')
  expect(href, `${path} lists ${selector}`).toBeTruthy()
  return href as string
}

/** A REST client on the gallery's host, signed in as `who` (the saved session, else a sign-in). */
export async function staffApi(who: AccountKey): Promise<APIRequestContext> {
  const email = ACCOUNTS[who].email
  const base = { baseURL: `http://127.0.0.1:${PORT}` }
  const host = { Host: `${GALLERY_HOST}:${PORT}` }
  let token = savedToken(email)
  if (!token) {
    const login = await request.newContext({ ...base, extraHTTPHeaders: host })
    const answer = await login.post('/api/users/login', { data: { email, password: PASSWORD } })
    expect(answer.ok(), `${who} signs in`).toBe(true)
    token = ((await answer.json()) as { token: string }).token
    saveTokens({ [email]: token })
    await login.dispose()
  }
  return request.newContext({
    ...base,
    extraHTTPHeaders: { ...host, Authorization: `JWT ${token}` },
  })
}

/** An anonymous client on the gallery's host (the public read API, health). */
export function publicApi(): Promise<APIRequestContext> {
  return request.newContext({
    baseURL: `http://127.0.0.1:${PORT}`,
    extraHTTPHeaders: { Host: `${GALLERY_HOST}:${PORT}` },
  })
}

/**
 * Gives this page's lead posts their own client address. The route allows five posts an hour per
 * address (SECURITY.md §2.10) and reads it from `X-Forwarded-For`'s last entry, as nginx appends
 * it on a host; without one every local post shares the same key, so two runs against one server
 * would trip the limit. Only `/api/x/leads` is touched: the Turnstile requests keep their headers.
 */
export async function ownAddress(page: Page): Promise<void> {
  const address = `10.${rand()}.${rand()}.${rand()}`
  await page.route('**/api/x/leads', (route) =>
    route.continue({ headers: { ...route.request().headers(), 'x-forwarded-for': address } }),
  )
}
const rand = () => Math.floor(Math.random() * 254) + 1

/** The lead the owner reads for `email`: kind, source and the visitor's own fields. */
export type Lead = {
  id: number
  kind: string
  source: string
  payload: { email: string; message: string; locale: string }
}
export async function leadsFor(owner: APIRequestContext, email: string): Promise<Lead[]> {
  const found = await owner.get(
    `/api/leads?where[payload.email][equals]=${encodeURIComponent(email)}&limit=5&depth=0`,
  )
  expect(found.status(), 'the owner reads the leads').toBe(200)
  return ((await found.json()) as { docs: Lead[] }).docs
}
