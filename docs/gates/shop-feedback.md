# Gate — the owner's storefront feedback (phase 28)

QA seat, run on 2026-12-01 on `plan-v2/shop-app-and-feedback` at `95f8d427` **+ uncommitted working tree**.
Docker's dev stack (Postgres, MinIO, Mailpit) on this Windows laptop. Screens, logs and JSON stayed in the QA
seat's scratch folder, not in the repo.

> **Status: evidence gathered; the orchestrator ticks the Checks.** 28.1.b and 28.2.b hold on production builds of
> both apps, in en and id at 390 and 1280 px, axe clean. One feedback case failed once on today's app under four
> workers and passed alone (§3); it is a race in the spec, not a page fault. Staging and the owner's answers to
> F1–F9 are still open (§5).

## 1. How it was run

- **Builds:** `pnpm --filter @engine/shop build` (BUILD_ID `JlvGyjJmiFER4NmHOBROa`) and `pnpm build` (today's app,
  `iVUPsC1OplTTsYqioCpm7`), each served from its own `.next/standalone` with `.next/static` and `public` copied
  in, sharp's binaries beside it and no workstation `.env.local`.
- **Shop app:** database `indies_shop_e2egate`, seeded as `.github/scripts/shop-e2e-db.sh seed` does (cms-shop's
  migrations, the shop's vocabulary, mock sheets and built-in pages, `shop-e2e-fixtures.ts`). The server ran with
  `shop-serve.yml`'s environment (`SITE_HOSTS=shop.localhost`, `MIDTRANS_MODE=simulate`, Turnstile's test keys,
  Mailpit, the gallery down), media from the seed's folder, no bucket.
- **Today's app:** database `indies_e2egate`, seeded as `.github/scripts/e2e-db.sh seed` does, served with both
  hosts and the same CI settings.
- **Database tests:** `CMS_TEST_POSTGRES_URL=postgres://postgres:postgres@localhost:5432/postgres`.

## 2. The Checks

| Check                                                                                                                            | Evidence                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | Result                  |
| -------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------- |
| **28.1.b** both `test:db` green, with access tests for articles (public reads published only) and newsletter leads (create only) | `pnpm test:db` (today's CMS): **52 files passed, 4 skipped; 236 tests passed, 18 skipped**. `pnpm --filter @engine/cms-shop test:db`: **32 files passed, 1 skipped; 155 tests passed, 1 skipped**. The feedback's own: `engine/packages/cms/src/collections/shop-feedback.db.test.ts` (today's database, 7/7) and `engine/packages/cms-shop/src/collections/articles/articles.db.test.ts` (the shop's, 7/7), both running `feedback-access.test-support.ts`: articles publish only with a cover, a PDF and a date; the public sees published ones alone, drafts in no read; a loader's read is published and projected; a store user sees no article and only the owner and editors write; newsletter leads are created by the server alone and read by the owner alone; the two partnership enquiries are kept apart; themes, best sellers, flagships and regions stored. | **met**                 |
| **28.2.b** the changed pages on a production build at 390 and 1280 in en and id, axe clean, their e2e specs passing              | **Shop app:** `pnpm test:e2e:shop` — **21 passed, 0 failed** (1.7 min), of which `tests/e2e/shop-app/feedback.spec.ts` (`tests/e2e/shop/feedback-suite.ts`) 12/12: the landing page and the shop page with a theme and the stores, each en and id at 390 and 1280; the phone menu's contact; articles and their sandboxed PDFs; the partnership page's two enquiries; the newsletter pop-up. **Today's app:** `playwright test --project shop-e2e --project shop-a11y` (4 workers) — **57 passed, 2 failed, 4 skipped**; the same 12 feedback cases ran there, 11 passed in the run and the twelfth alone (§3).                                                                                                                                                                                                                                                            | **met** (one flaky, §3) |

The phase's **Done when** also asks for `pnpm verify`: **green** on the same tree (format, lint, typecheck,
unit tests 385 files passed and 2 skipped, 3170 tests passed and 7 skipped, file size, `check:generated` with no drift,
tasks lint and check, tokens).

The rest of the shop's journeys passed alongside on both apps: the purchase to tracking in band and past the last
band, the admin roles and store scoping, partner sign-in, host rules and the originals spec with the gallery down
(shop app); checkout delivery, payment, product, product-page locale, tracking, the 27.5 site-navigation cases, the
public pages' and purchase path's axe and keyboard walks (today's app).

## 3. Failures

| Run                    | Case                                                                          | Shortest decisive line                                                                                   | Verdict                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ---------------------- | ----------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| today's app, shop-e2e  | `feedback-suite.ts` "the shop page, a theme and the stores — en at 390 px"    | `locator.click: Test timeout of 300000ms exceeded … waiting for getByRole('link', { name: 'E2E Bali' })` | **Flaky, spec race (pre-existing; the same case failed once and passed on retry in an earlier full run today).** The page had the "Shop by" headings but its theme section still read "Nothing here yet" from the cache; `openFresh` waits for the headings, not for the theme card, and the click then waits on the same page without reloading. Passed alone (3.4 s) and in the other three locale/width cases; passed on the shop app. The spec is under `tests/e2e/shop/`, outside what this seat may edit. |
| today's app, shop-a11y | `a11y/chat.spec.ts` "chat: axe, keyboard walk, Escape and accessibility tree" | `shop chat keyboard at 390 px … "#1 textbox \"Your message\" (textarea): no visible focus indicator"`    | **Flaky, pre-existing, not phase 28** (the 2026-11-16 gate recorded it on the gallery: Turnstile's frames still mounting at 390 px). Passed alone (15.6 s).                                                                                                                                                                                                                                                                                                                                                     |

## 4. Decisions since the task was written

The board's 28.2.a reads as on 2026-11-19; the owner and the design reviews changed what the pages do since, and
the specs follow the later decisions:

- **Partnership became Collaboration**, at `/collaboration`, the old addresses redirecting (`5cb0639d`,
  `ad47f969`). F2's interim name is no longer "Partnerships".
- **Stores:** in the owner's order of 2026-11-25, at the owner's one address (`caab9bdc`); **Nearby** puts the
  stores nearest the visitor first, on request (`12bc134d`); **the home shows the flagships by area**, two to a row
  (`54dbddf4`); **the 30-minute drive sits on a region's "N more stores" link**, not under its title (`fc44e1df`).
- **The newsletter pop-up opens on every reload** until the browser has signed up (`662a7a31`), not once per
  visitor.
- **The shop page has a left panel**, one view at a time at first, then every section with the panel following them
  (`f4357528`, `e4c50ebb`).
- **Copy:** no tags or claims the owner never gave (`3a49fee7`, the GM's review of 2026-11-24); the home and
  collaboration copy restored from the design material (`10bfad5e`).

## 5. Still open

- **Staging.** Nothing here ran on staging; the changed pages want a look there in en and id at both widths once
  this tree is deployed (`pnpm verify` is staging's gate).
- **The owner's answers to F1–F9** of [`old-east-indies-feedback-2026-11-19.md`](../../old-east-indies-feedback-2026-11-19.md):
  the pages run on the defaults (the interim tagline, hand-picked best sellers, sizes as variants, articles the
  owner fills, newsletter sign-ups kept as leads with no mailing service, same-day delivery as a promise only).
