/**
 * The gallery app's own e2e (TASKS.md 25.7.a; PLAN-V2 phase E): `engine/apps/gallery` on ONE host,
 * `gallery.localhost:<E2E_PORT>`, its routes with no `/gallery/<locale>` prefix (English at the
 * root, Indonesian under `/id`), on a production build started with `SITE_HOSTS=gallery.localhost`
 * and its own database (`indies_gallery_<suffix>`, cms-gallery's migration, `data:seed --app
 * gallery`). Today's app keeps its own config (`playwright.config.ts`); nothing here runs against it.
 *
 *   E2E_PORT=5010 pnpm test:e2e:gallery     (playwright test -c playwright.gallery.config.ts)
 *
 * The server runs with Cloudflare's always-pass Turnstile pair (TURNSTILE_SITE_KEY
 * `1x00000000000000000000AA`, TURNSTILE_SECRET `1x0000000000000000000000000000000AA`), so the lead
 * forms post; `gallery-serve.yml` starts it that way. E2E_MEDIA_ORIGIN, when set, is the origin the
 * pictures must come from (the bucket's, locally `http://localhost:9000`). CI runs with no bucket
 * and leaves it unset, so item.spec's pictures-and-zoom test skips there (the media file route is
 * staff-only and no web sizes exist without storage); run it with the bucket locally.
 *
 * Two projects, 390 and 1280: every spec runs at both widths. One worker, in order: the specs share
 * the owner's session and the one work whose asking price the admin spec sets and puts back.
 * The global setup makes the owner (first-register on an empty database) and the editor.
 */
import { defineConfig, devices } from '@playwright/test'

import { localPort } from './tests/e2e/admin/local.mjs'

const PORT = localPort()
const GALLERY_HOST = process.env.E2E_GALLERY_HOST ?? 'gallery.localhost'
const use = { ...devices['Desktop Chrome'], baseURL: `http://${GALLERY_HOST}:${PORT}` }

export default defineConfig({
  testDir: './tests/e2e/gallery-app',
  globalSetup: './tests/e2e/gallery-app/global-setup.ts',
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  // A production build on a loaded laptop: the admin renders after the server answers.
  timeout: 120_000,
  expect: { timeout: 15_000 },
  reporter: process.env.CI ? [['list'], ['github'], ['html', { open: 'never' }]] : 'list',
  projects: [
    { name: 'gallery-390', use: { ...use, viewport: { width: 390, height: 844 }, hasTouch: true } },
    { name: 'gallery-1280', use: { ...use, viewport: { width: 1280, height: 800 } } },
  ],
})
